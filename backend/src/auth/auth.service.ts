import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';
import { generateOTP, validatePasswordStrength } from '../common/utils/utils';
import {
  EmailVerificationDto,
  ForgotPasswordDto,
  GoogleAuthDto,
  LoginDto,
  ResetPasswordDto,
  SignupDto,
} from './dto/auth.dto';

interface LoginAttempt {
  count: number;
  lastAttempt: Date;
  lockedUntil?: Date;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly loginAttempts = new Map<string, LoginAttempt>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  // ---- account lockout helpers -------------------------------------------------
  private isAccountLocked(email: string): boolean {
    const attempts = this.loginAttempts.get(email);
    if (!attempts) return false;
    if (attempts.lockedUntil && attempts.lockedUntil > new Date()) return true;
    if (attempts.lockedUntil && attempts.lockedUntil <= new Date()) {
      this.loginAttempts.delete(email);
    }
    return false;
  }

  private recordFailedLogin(email: string): void {
    const attempts =
      this.loginAttempts.get(email) ||
      ({ count: 0, lastAttempt: new Date() } as LoginAttempt);
    attempts.count += 1;
    attempts.lastAttempt = new Date();
    if (attempts.count >= this.config.get('app.maxLoginAttempts', { infer: true })!) {
      attempts.lockedUntil = new Date(Date.now() + this.config.get('app.lockoutTimeMs', { infer: true })!);
      this.logger.warn(`Account locked due to multiple failed login attempts: ${email}`);
    }
    this.loginAttempts.set(email, attempts);
  }

  // ---- token / cookie helpers --------------------------------------------------
  signToken(user: Pick<User, 'id' | 'role' | 'verified'>): string {
    return this.jwt.sign({
      userId: user.id,
      role: user.role,
      verified: user.verified,
    });
  }

  cookieOptions() {
    return {
      httpOnly: false,
      maxAge: 24 * 3600 * 1000,
      secure: false,
      sameSite: 'lax' as const,
      path: '/',
    };
  }

  private stripPassword(user: User) {
    const { password: _password, ...safe } = user;
    return safe;
  }

  // ---- auth flows ---------------------------------------------------------------
  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.toLowerCase().trim();

    if (this.isAccountLocked(normalizedEmail)) {
      throw new BadRequestError(
        'Account temporarily locked due to multiple failed login attempts. Please try again later.',
        ErrorCode.ACCOUNT_LOCKED,
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { email: normalizedEmail, role: dto.role },
    });

    if (!user) {
      this.recordFailedLogin(normalizedEmail);
      throw new UnauthorizedError(
        'Invalid credentials!',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }
    if (!user.verified) {
      throw new BadRequestError(
        'Please verify your email address before logging in!',
        ErrorCode.USER_NOT_VERIFIED,
      );
    }
    if (user.status !== 'active') {
      throw new BadRequestError(
        'Your account has been suspended. Please contact support.',
        ErrorCode.ACCOUNT_SUSPENDED,
      );
    }

    const passwordMatch = bcrypt.compareSync(dto.password, user.password);
    if (!passwordMatch) {
      this.recordFailedLogin(normalizedEmail);
      throw new UnauthorizedError(
        'Invalid credentials!',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    this.loginAttempts.delete(normalizedEmail);
    this.logger.log(`Login successful for user ${user.id}`);

    return { user: this.stripPassword(user), token: this.signToken(user) };
  }

  async signup(dto: SignupDto, profileImage?: string) {
    const normalizedEmail = dto.email.toLowerCase().trim();

    const strength = validatePasswordStrength(dto.password);
    if (!strength.isValid) {
      throw new BadRequestError(
        `Password requirements not met: ${strength.errors.join(', ')}`,
        ErrorCode.WEAK_PASSWORD,
      );
    }

    const existing = await this.prisma.user.findFirst({
      where: { email: normalizedEmail, role: dto.role },
    });
    if (existing) {
      throw new BadRequestError(
        'An account with this email already exists!',
        ErrorCode.USER_ALREADY_EXISTS,
      );
    }

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        profileImage,
        email: normalizedEmail,
        password: bcrypt.hashSync(dto.password, 12),
        role: dto.role,
        dob: '1/1/2001',
        gender: 'Not specified',
        status: 'active',
      },
    });

    this.logger.log(`User created: ${user.id}`);

    let emailToken: string | undefined;
    try {
      emailToken = generateOTP();
      await this.prisma.emailVerification.create({
        data: { userId: user.id, token: emailToken },
      });
    } catch (error) {
      this.logger.error(`Failed to create verification token: ${String(error)}`);
    }

    if (emailToken) {
      await this.mail.sendEmail(
        user.email,
        'Welcome to MyTutor - Verify your email address',
        `Welcome to MyTutor! Your verification code is: ${emailToken}`,
        this.mail.verificationEmailHtml(emailToken),
      );
    }

    return {
      message: emailToken
        ? 'Account created successfully! Please check your email for verification code.'
        : 'Account created successfully! Please contact support to verify your email.',
      userId: user.id,
    };
  }

  async verifyEmail(dto: EmailVerificationDto) {
    const otpCode = dto.otpCode?.trim() ?? '';
    if (!otpCode || otpCode.length !== 4) {
      throw new BadRequestError(
        'Invalid verification code format.',
        ErrorCode.INVALID_VERIFICATION_TOKEN,
      );
    }

    const verification = await this.prisma.emailVerification.findFirst({
      where: {
        token: otpCode,
        ...(dto.userId ? { userId: dto.userId } : {}),
      },
    });
    if (!verification) {
      throw new BadRequestError(
        'Invalid or expired verification code.',
        ErrorCode.INVALID_VERIFICATION_TOKEN,
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { id: verification.userId },
    });
    if (!existingUser) {
      throw new NotFoundError('User account not found.', ErrorCode.USER_NOT_FOUND);
    }
    if (existingUser.status !== 'active') {
      throw new BadRequestError(
        'Your account has been suspended. Please contact support.',
        ErrorCode.ACCOUNT_SUSPENDED,
      );
    }
    if (existingUser.verified) {
      throw new BadRequestError(
        'Email address is already verified.',
        ErrorCode.USER_ALREADY_EXISTS,
      );
    }

    const user = await this.prisma.user.update({
      where: { id: verification.userId },
      data: { verified: true },
    });
    await this.prisma.emailVerification.delete({
      where: { id: verification.id },
    });

    return { user: this.stripPassword(user), token: this.signToken(user) };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, role: dto.role },
    });
    if (!user) {
      throw new NotFoundError('User not found!', ErrorCode.USER_NOT_FOUND);
    }

    const resetToken = generateOTP(6);
    await this.prisma.restPassword.create({
      data: { userId: user.id, token: resetToken },
    });

    const frontendUrl = this.config.get<string>('app.frontendUrl');
    const link = `${frontendUrl}/forgot-password/${resetToken}/${user.id}`;
    await this.mail.sendEmail(
      user.email,
      'Reset your password',
      `Click on the link to reset your password: ${link}`,
      `<p>Click on the link to reset your password: <a href="${link}">${link}</a></p>`,
    );

    return {
      message:
        'A password reset link has been sent to your email address. Please check your inbox and follow the instructions to reset your password.',
    };
  }

  async resetPassword(resetToken: string, userId: string, dto: ResetPasswordDto) {
    const record = await this.prisma.restPassword.findFirst({
      where: { token: resetToken, userId },
    });
    if (!record) {
      throw new BadRequestError(
        'Invalid reset password token!',
        ErrorCode.INVALID_RESET_PASSWORD_TOKEN,
      );
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: bcrypt.hashSync(dto.password, 12) },
    });
    await this.prisma.restPassword.delete({ where: { id: record.id } });

    return { message: 'Password reset successfully!' };
  }

  async googleAuth(dto: GoogleAuthDto) {
    const response = await fetch(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${dto.token}`,
    );
    if (!response.ok) {
      throw new BadRequestError(
        'Error verifying Google token',
        ErrorCode.INVALID_GOOGLE_TOKEN,
      );
    }

    const userData = (await response.json()) as {
      email: string;
      name: string;
      picture: string;
    };
    const { email, name, picture } = userData;

    let user = await this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), role: dto.role },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name,
          password: '',
          role: dto.role,
          verified: true,
          profileImage: picture,
          dob: '1/1/2001',
          gender: 'Not specified',
        },
      });
      this.logger.log(`New user created via Google auth: ${user.id}`);
    }

    return { user, token: this.signToken(user) };
  }

  // used by admin module for admin login
  validatePassword(plain: string, hashed: string): boolean {
    return bcrypt.compareSync(plain, hashed);
  }

  hashPassword(plain: string): string {
    return bcrypt.hashSync(plain, 12);
  }

  ensureValidRole(role: string): asserts role is Role {
    if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) {
      throw new ValidationError('Invalid role');
    }
  }
}
