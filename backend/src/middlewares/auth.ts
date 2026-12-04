import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { createLogger } from '../services/logger'
import { UnauthorizedException } from '../exceptions/unauthorized'
import { ErrorCode } from '../exceptions/root'
import { JWT_SECRET } from '../secrets'
import { prisma } from '..'
import { extractTokenFromRequest, SAFE_USER_SELECT } from '../utils/authHelpers'

const logger = createLogger('auth-middleware')

interface JWTPayload {
  userId: string
  role?: string
  verified?: boolean
  iat: number
  exp: number
}

// Extend Request interface to include user
declare module 'express-serve-static-core' {
  interface Request {
    user?: any
  }
}

// TTL-bounded token blacklist (token -> expiration timestamp in ms)
const tokenBlacklist = new Map<string, number>()

function pruneExpiredBlacklistedTokens(now: number = Date.now()): void {
  if (tokenBlacklist.size < 1000) return
  for (const [token, expiresAt] of tokenBlacklist.entries()) {
    if (expiresAt <= now) {
      tokenBlacklist.delete(token)
    }
  }
}

export function addToBlacklist(token: string): void {
  pruneExpiredBlacklistedTokens()
  const decoded = jwt.decode(token) as { exp?: number } | null
  const expiresAt = decoded?.exp ? decoded.exp * 1000 : Date.now() + 24 * 60 * 60 * 1000
  if (expiresAt > Date.now()) {
    tokenBlacklist.set(token, expiresAt)
  }
}

export function isTokenBlacklisted(token: string): boolean {
  const expiresAt = tokenBlacklist.get(token)
  if (!expiresAt) return false
  if (expiresAt <= Date.now()) {
    tokenBlacklist.delete(token)
    return false
  }
  return true
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const token = extractTokenFromRequest(req)

    if (!token) {
      logger.warn('No token provided', { ip: req.ip, path: req.path })
      return next(
        new UnauthorizedException('Access Denied - Authentication required', ErrorCode.UNAUTHORIZED)
      )
    }

    if (isTokenBlacklisted(token)) {
      logger.warn('Blacklisted token used', { ip: req.ip })
      return next(
        new UnauthorizedException('Token has been invalidated', ErrorCode.UNAUTHORIZED)
      )
    }

    let payload: JWTPayload
    try {
      payload = jwt.verify(token, JWT_SECRET!) as JWTPayload
    } catch (jwtError) {
      if (jwtError instanceof jwt.TokenExpiredError) {
        return next(new UnauthorizedException('Token has expired', ErrorCode.UNAUTHORIZED))
      }
      if (jwtError instanceof jwt.JsonWebTokenError) {
        return next(new UnauthorizedException('Invalid token format', ErrorCode.UNAUTHORIZED))
      }
      throw jwtError
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: SAFE_USER_SELECT,
    })

    if (!user) {
      return next(new UnauthorizedException('User no longer exists', ErrorCode.UNAUTHORIZED))
    }

    if (user.status !== 'active') {
      return next(new UnauthorizedException('Account has been suspended', ErrorCode.UNAUTHORIZED))
    }

    if (!user.verified) {
      return next(new UnauthorizedException('Email verification required', ErrorCode.USER_NOT_VERIFIED))
    }

    req.user = user
    next()
  } catch (error) {
    logger.error('Authentication middleware error', { error, ip: req.ip, path: req.path })
    return next(new UnauthorizedException('Authentication failed', ErrorCode.UNAUTHORIZED))
  }
}

// Optional authentication middleware (doesn't fail if no token)
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = extractTokenFromRequest(req)
  if (!token) {
    req.user = null
    return next()
  }

  await authMiddleware(req, res, (err) => {
    if (err) {
      req.user = null
    }
    next()
  })
}
