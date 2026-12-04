import { NextFunction, Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { prisma } from '../index'
import {
  emailVerificationSchema,
  forgotPasswordSchema,
  googleAuthSchema,
  logInSchema,
  resetPasswordSchema,
  signUpSchema,
} from '../schema/users'
import { BadRequestException } from '../exceptions/bad-request'
import { NotFoundException } from '../exceptions/not-found'
import { UnauthorizedException } from '../exceptions/unauthorized'
import { ErrorCode } from '../exceptions/root'
import { FRONTEND_URL, LOCKOUT_TIME, MAX_LOGIN_ATTEMPTS } from '../secrets'
import { createLogger } from '../services/logger'
import EmailService from '../services/email'
import { generateOTP } from '../utils/otpGenerator'
import { addToBlacklist } from '../middlewares/auth'
import {
  clearAuthCookies,
  extractTokenFromRequest,
  parseWithSchema,
  SAFE_USER_SELECT,
  sanitizeUser,
  setAuthCookies,
  signAuthToken,
} from '../utils/authHelpers'

const logger = createLogger('auth-controller')

const BCRYPT_ROUNDS = 12
const TOKEN_TTL_MS = 24 * 3600 * 1000
const OTP_EXPIRY_MS = 24 * 60 * 60 * 1000
const RESET_EXPIRY_MS = 60 * 60 * 1000

// Bounded in-memory lockout tracking (keyed by normalized email)
interface LockoutEntry {
  count: number
  lockedUntil?: number
}
const loginAttempts = new Map<string, LockoutEntry>()

function isAccountLocked(email: string): boolean {
  const entry = loginAttempts.get(email)
  if (!entry) return false
  if (entry.lockedUntil) {
    if (entry.lockedUntil > Date.now()) return true
    loginAttempts.delete(email)
  }
  return false
}

function recordFailedLogin(email: string): void {
  if (loginAttempts.size > 5000) {
    const now = Date.now()
    for (const [key, val] of loginAttempts.entries()) {
      if (val.lockedUntil && val.lockedUntil <= now) {
        loginAttempts.delete(key)
      }
    }
  }
  const entry = loginAttempts.get(email) || { count: 0 }
  entry.count += 1
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCKOUT_TIME
    logger.warn('Account locked due to multiple failed login attempts', { email })
  }
  loginAttempts.set(email, entry)
}

function clearFailedLogins(email: string): void {
  loginAttempts.delete(email)
}

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, role } = parseWithSchema(logInSchema, req.body)

    if (isAccountLocked(email)) {
      return next(
        new BadRequestException(
          'Account temporarily locked due to multiple failed login attempts. Please try again later.',
          ErrorCode.ACCOUNT_LOCKED
        )
      )
    }

    const user = await prisma.user.findFirst({
      where: { email, role },
      select: { ...SAFE_USER_SELECT, password: true },
    })

    if (!user || !user.password) {
      recordFailedLogin(email)
      return next(new UnauthorizedException('Invalid credentials!', ErrorCode.INVALID_CREDENTIALS))
    }

    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      recordFailedLogin(email)
      return next(new UnauthorizedException('Invalid credentials!', ErrorCode.INVALID_CREDENTIALS))
    }

    if (!user.verified) {
      return next(
        new BadRequestException(
          'Please verify your email address before logging in!',
          ErrorCode.USER_NOT_VERIFIED
        )
      )
    }

    if (user.status !== 'active') {
      return next(
        new BadRequestException(
          'Your account has been suspended. Please contact support.',
          ErrorCode.ACCOUNT_SUSPENDED
        )
      )
    }

    clearFailedLogins(email)

    const safeUser = sanitizeUser(user)
    const token = signAuthToken(
      { userId: user.id, role: user.role, verified: user.verified },
      '24h'
    )

    logger.info('Login successful', { userId: user.id, role: user.role, ip: req.ip })

    setAuthCookies(res, token, safeUser, TOKEN_TTL_MS).status(200).json({
      success: true,
      message: 'Login successful!',
      user: safeUser,
    })
  } catch (error) {
    next(error)
  }
}

export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role } = parseWithSchema(signUpSchema, req.body)

    const existingUser = await prisma.user.findFirst({
      where: { email, role },
      select: { id: true },
    })

    if (existingUser) {
      return next(
        new BadRequestException(
          'An account with this email already exists!',
          ErrorCode.USER_ALREADY_EXISTS
        )
      )
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS)

    const user = await prisma.user.create({
      data: {
        name,
        profileImage: req.file?.filename,
        email,
        password: hashedPassword,
        role,
        dob: '1/1/2001',
        gender: 'Not specified',
        status: 'active',
      },
      select: { id: true, email: true },
    })

    let emailToken: string | undefined
    try {
      emailToken = generateOTP(4)
      await prisma.emailVerification.create({
        data: { userId: user.id, token: emailToken },
      })

      await EmailService.sendEmail(
        user.email,
        'Welcome to MyTutor - Verify your email address',
        `Welcome to MyTutor! Your verification code is: ${emailToken}`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Welcome to MyTutor!</h2>
            <p>Thank you for joining our tutoring platform. To complete your registration, please verify your email address.</p>
            <div style="background-color: #f0f0f0; padding: 20px; text-align: center; margin: 20px 0;">
              <h3>Your verification code is:</h3>
              <div style="font-size: 24px; font-weight: bold; color: #007bff; letter-spacing: 3px;">${emailToken}</div>
            </div>
            <p>This code will expire in 24 hours. If you didn't create an account with MyTutor, please ignore this email.</p>
            <p>Best regards,<br>The MyTutor Team</p>
          </div>
        `
      )
    } catch (emailErr) {
      logger.error('Verification token/email failed during signup', { error: emailErr, userId: user.id })
    }

    res.status(201).json({
      success: true,
      message: emailToken
        ? 'Account created successfully! Please check your email for verification code.'
        : 'Account created successfully! Please contact support to verify your email.',
      userId: user.id,
    })
  } catch (error) {
    next(error)
  }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = extractTokenFromRequest(req)
    if (token) {
      addToBlacklist(token)
    }

    clearAuthCookies(res)

    if (req.session) {
      req.session.destroy((err) => {
        if (err) logger.warn('Session destruction error', { error: err })
      })
    }

    logger.info('Logout successful', { userId: req.user?.id })
    res.status(200).json({
      success: true,
      message: 'Logout successful!',
    })
  } catch (error) {
    next(error)
  }
}

export const getMe = async (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    user: req.user,
  })
}

export const emailVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { otpCode, userId } = parseWithSchema(emailVerificationSchema, req.body)

    const verificationRecord = await prisma.emailVerification.findFirst({
      where: userId ? { token: otpCode, userId } : { token: otpCode },
    })

    if (!verificationRecord) {
      return next(
        new BadRequestException(
          'Invalid or expired verification code.',
          ErrorCode.INVALID_VERIFICATION_TOKEN
        )
      )
    }

    if (Date.now() - verificationRecord.createdAt.getTime() > OTP_EXPIRY_MS) {
      await prisma.emailVerification.delete({ where: { id: verificationRecord.id } })
      return next(
        new BadRequestException(
          'Verification code has expired. Please request a new one.',
          ErrorCode.INVALID_VERIFICATION_TOKEN
        )
      )
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: verificationRecord.userId },
      select: { id: true, verified: true, status: true },
    })

    if (!existingUser) {
      return next(new NotFoundException('User account not found.', ErrorCode.USER_NOT_FOUND))
    }

    if (existingUser.status !== 'active') {
      return next(
        new BadRequestException(
          'Your account has been suspended. Please contact support.',
          ErrorCode.ACCOUNT_SUSPENDED
        )
      )
    }

    if (existingUser.verified) {
      return next(
        new BadRequestException('Email address is already verified.', ErrorCode.USER_ALREADY_EXISTS)
      )
    }

    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: verificationRecord.userId },
        data: { verified: true },
        select: SAFE_USER_SELECT,
      }),
      prisma.emailVerification.delete({
        where: { id: verificationRecord.id },
      }),
    ])

    const jwtToken = signAuthToken(
      { userId: updatedUser.id, role: updatedUser.role, verified: updatedUser.verified },
      '24h'
    )

    setAuthCookies(res, jwtToken, updatedUser, TOKEN_TTL_MS).status(200).json({
      success: true,
      message: 'Email verified successfully! You are now logged in.',
      user: updatedUser,
    })
  } catch (error) {
    next(error)
  }
}

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, role } = parseWithSchema(forgotPasswordSchema, req.body)

    const user = await prisma.user.findFirst({
      where: { email, role },
      select: { id: true, email: true },
    })

    if (!user) {
      return next(new NotFoundException('User not found!', ErrorCode.USER_NOT_FOUND))
    }

    const resetToken = generateOTP(6)
    await prisma.restPassword.create({
      data: { userId: user.id, token: resetToken },
    })

    const link = `${FRONTEND_URL}/forgot-password/${resetToken}/${user.id}`

    await EmailService.sendEmail(
      user.email,
      'Reset your password',
      `Click on the link to reset your password: ${link}`,
      `<p>Click on the link to reset your password: <a href="${link}">${link}</a></p>`
    )

    logger.info('Password reset email sent', { userId: user.id })

    res.status(200).json({
      success: true,
      message:
        'A password reset link has been sent to your email address. Please check your inbox and follow the instructions to reset your password.',
    })
  } catch (error) {
    next(error)
  }
}

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ResetToken, userId } = req.params
    const { password } = parseWithSchema(resetPasswordSchema, req.body)

    const resetRecord = await prisma.restPassword.findFirst({
      where: { token: ResetToken, userId },
    })

    if (!resetRecord) {
      return next(
        new BadRequestException(
          'Invalid reset password token!',
          ErrorCode.INVALID_RESET_PASSWORD_TOKEN
        )
      )
    }

    if (Date.now() - resetRecord.createdAt.getTime() > RESET_EXPIRY_MS) {
      await prisma.restPassword.delete({ where: { id: resetRecord.id } })
      return next(
        new BadRequestException(
          'Reset password token has expired!',
          ErrorCode.INVALID_RESET_PASSWORD_TOKEN
        )
      )
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS)

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      }),
      prisma.restPassword.delete({
        where: { id: resetRecord.id },
      }),
    ])

    logger.info('Password reset successfully', { userId })

    res.status(200).json({
      success: true,
      message: 'Password reset successfully!',
    })
  } catch (error) {
    next(error)
  }
}

export const googleAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, role } = parseWithSchema(googleAuthSchema, req.body)

    const response = await fetch(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${encodeURIComponent(token)}`
    )

    if (!response.ok) {
      return next(
        new BadRequestException('Error verifying Google token', ErrorCode.INVALID_GOOGLE_TOKEN)
      )
    }

    const userData = (await response.json()) as {
      email?: string
      name?: string
      picture?: string
    }

    const normalizedEmail = userData.email?.toLowerCase().trim()
    if (!normalizedEmail) {
      return next(
        new BadRequestException('Google account email is missing', ErrorCode.INVALID_GOOGLE_TOKEN)
      )
    }

    let user = await prisma.user.findFirst({
      where: { email: normalizedEmail, role },
      select: SAFE_USER_SELECT,
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: userData.name || 'Google User',
          password: '',
          role,
          verified: true,
          status: 'active',
          profileImage: userData.picture,
          dob: '1/1/2001',
          gender: 'Not specified',
        },
        select: SAFE_USER_SELECT,
      })
      logger.info('New user created via Google auth', { userId: user.id })
    } else if (user.status !== 'active') {
      return next(
        new BadRequestException(
          'Your account has been suspended. Please contact support.',
          ErrorCode.ACCOUNT_SUSPENDED
        )
      )
    }

    const jwtToken = signAuthToken(
      { userId: user.id, role: user.role, verified: user.verified },
      '24h'
    )

    setAuthCookies(res, jwtToken, user, TOKEN_TTL_MS).status(200).json({
      success: true,
      message: 'Google authentication successful!',
      user,
    })
  } catch (error) {
    next(error)
  }
}
