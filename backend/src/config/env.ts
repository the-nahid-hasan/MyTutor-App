import { registerAs } from '@nestjs/config';

export const env = registerAs('app', () => {
  const required = ['JWT_SECRET', 'DATABASE_URL'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    // eslint-disable-next-line no-console
    console.error(
      '❌ Missing required environment variables:',
      missing.join(', '),
    );
    // eslint-disable-next-line no-console
    console.log(
      '💡 Please copy .env.example to .env and fill in the required values',
    );
    process.exit(1);
  }

  const nodeEnv = process.env.NODE_ENV || 'development';

  return {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv,
    isProduction: nodeEnv === 'production',

    jwtSecret: process.env.JWT_SECRET!,
    sessionSecret: process.env.SESSION_SECRET || 'fallback-session-secret',
    jwtExpiresIn: '24h',

    clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    apiBaseUrl:
      process.env.API_BASE_URL || `http://localhost:${process.env.PORT || '3001'}`,

    email: process.env.EMAIL,
    emailPassword: process.env.EMAIL_PASSWORD,

    storeId: process.env.STORE_ID,
    storePassword: process.env.STORE_PASSWORD,

    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10),
    lockoutTimeMs: parseInt(process.env.LOCKOUT_TIME || '3600000', 10),
    passwordMinLength: parseInt(process.env.PASSWORD_MIN_LENGTH || '8', 10),

    corsOrigins:
      nodeEnv === 'production'
        ? [
            process.env.CLIENT_URL,
            process.env.FRONTEND_URL,
            'https://mytutor-mx8r.onrender.com',
            'https://mytutor-frontend.onrender.com',
          ].filter((url): url is string => Boolean(url))
        : [
            'http://localhost:3000',
            'http://localhost:3001',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:3001',
          ],

    logLevel: process.env.LOG_LEVEL || 'info',
  };
});

export type AppEnv = ReturnType<typeof env>;
