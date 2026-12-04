import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { prisma } from '../index'
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '../secrets'

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: '/api/auth/google/callback',
        passReqToCallback: true,
      },
      async (_req, _accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase().trim()
          if (!email) {
            return done(new Error('Google profile did not include an email'), undefined)
          }

          let user = await prisma.user.findFirst({ where: { email } })

          if (!user) {
            user = await prisma.user.create({
              data: {
                name: profile.displayName || 'Google User',
                email,
                password: '',
                profileImage: profile.photos?.[0]?.value,
                verified: true,
                role: 'STUDENT',
                status: 'active',
                gender: 'Not specified',
                dob: '1/1/2001',
              },
            })
          }

          return done(null, user)
        } catch (error) {
          return done(error as Error, undefined)
        }
      }
    )
  )
}

passport.serializeUser((user: any, done) => {
  done(null, user.id)
})

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { id } })
    done(null, user)
  } catch (error) {
    done(error, null)
  }
})

export default passport
