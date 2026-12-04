import { Router } from 'express'
import passport from 'passport'
import {
  login,
  signup,
  emailVerification,
  forgotPassword,
  resetPassword,
  googleAuth,
  logout,
  getMe,
} from '../controllers/auth'
import { errorHandler } from '../error-hander'
import upload from '../utils/imageUpload'
import { authMiddleware } from '../middlewares/auth'
import { authLimiter, loginLimiter, signupLimiter } from '../config/rateLimiters'
import { FRONTEND_URL } from '../secrets'
import { signAuthToken } from '../utils/authHelpers'

const authRoutes: Router = Router()

// Public authentication routes with targeted rate limiting
authRoutes.post('/login', loginLimiter, errorHandler(login))
authRoutes.post(
  '/signup',
  signupLimiter,
  upload.single('profileImage'),
  errorHandler(signup)
)
authRoutes.post('/google', authLimiter, errorHandler(googleAuth))
authRoutes.put('/verify', authLimiter, errorHandler(emailVerification))
authRoutes.post('/forgot-password', authLimiter, errorHandler(forgotPassword))
authRoutes.post(
  '/reset-password/:ResetToken/:userId',
  authLimiter,
  errorHandler(resetPassword)
)

// Protected routes
authRoutes.get('/me', authMiddleware, errorHandler(getMe))
authRoutes.post('/logout', authMiddleware, errorHandler(logout))
authRoutes.get('/logout', authMiddleware, errorHandler(logout))

// Google OAuth routes - Passport.js method (alternative)
authRoutes.get(
  '/google/oauth',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
  })
)

authRoutes.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${FRONTEND_URL}/student/signin?error=auth_failed`,
    session: false,
  }),
  (req, res) => {
    try {
      const user = req.user as { id: string; role: string; verified: boolean }
      const token = signAuthToken(
        { userId: user.id, role: user.role, verified: user.verified },
        '7d'
      )
      res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`)
    } catch {
      res.redirect(`${FRONTEND_URL}/student/signin?error=auth_failed`)
    }
  }
)

export default authRoutes
