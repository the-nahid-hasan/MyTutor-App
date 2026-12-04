import { CookieOptions, Request, Response } from 'express'
import * as jwt from 'jsonwebtoken'
import { ZodError, ZodSchema } from 'zod'
import { JWT_SECRET, NODE_ENV } from '../secrets'
import { ErrorCode } from '../exceptions/root'
import { UnprocessableEntity } from '../exceptions/validation'

/**
 * Prisma select projection that excludes the password hash and sensitive internal fields.
 */
export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  verified: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  bio: true,
  profileImage: true,
  coverImage: true,
  phone: true,
  dob: true,
  gender: true,
  location: true,
} as const

export interface AuthTokenPayload {
  userId: string
  role: string
  verified: boolean
}

export function sanitizeUser<T extends Record<string, any>>(user: T): Omit<T, 'password'> {
  const { password: _, ...safeUser } = user
  return safeUser
}

export function signAuthToken(
  payload: AuthTokenPayload,
  expiresIn: jwt.SignOptions['expiresIn'] = '24h'
): string {
  return jwt.sign(payload, JWT_SECRET!, { expiresIn })
}

export function getAuthCookieOptions(maxAgeMs: number): CookieOptions {
  const isProd = NODE_ENV === 'production'
  return {
    httpOnly: false, // Readable by existing frontend js-cookie auth context
    maxAge: maxAgeMs,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  }
}

export function setAuthCookies(
  res: Response,
  token: string,
  safeUser: Record<string, any>,
  maxAgeMs: number = 24 * 3600 * 1000
): Response {
  const options = getAuthCookieOptions(maxAgeMs)
  return res
    .cookie('token', token, options)
    .cookie('user', JSON.stringify(safeUser), options)
}

export function clearAuthCookies(res: Response): Response {
  const isProd = NODE_ENV === 'production'
  const options: CookieOptions = {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  }
  return res.clearCookie('token', options).clearCookie('user', options)
}

export function extractTokenFromRequest(req: Request): string | undefined {
  const cookieToken = req.cookies?.['token']
  if (cookieToken && typeof cookieToken === 'string') {
    try {
      const parsed = JSON.parse(cookieToken)
      if (typeof parsed === 'string') return parsed
    } catch {
      return cookieToken
    }
  }

  const authHeader = req.headers.authorization
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }

  return undefined
}

export function parseWithSchema<T>(schema: ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data)
  } catch (error) {
    if (error instanceof ZodError) {
      const errorMessages = error.errors.map(e => e.message).join(', ')
      throw new UnprocessableEntity(
        error.errors,
        `Validation failed: ${errorMessages}`,
        ErrorCode.UNPROCESSABLE_ENTITY
      )
    }
    throw error
  }
}
