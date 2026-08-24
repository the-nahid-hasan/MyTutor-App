import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { UnauthorizedError } from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';
import type { SafeUser } from '../common/decorators/decorators';

interface JwtPayload {
  userId: string;
  role?: string;
  verified?: boolean;
  iat: number;
  exp: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => {
          // Token arrives either in the `token` cookie or an Authorization header
          let token: string | undefined;
          const cookie = req?.cookies?.['token'];
          if (cookie) {
            try {
              token = JSON.parse(cookie);
            } catch {
              token = cookie;
            }
          }
          if (!token) {
            const header: string | undefined = req?.headers?.authorization;
            if (header?.startsWith('Bearer ')) {
              token = header.substring(7);
            }
          }
          return token ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('app.jwtSecret'),
    });
  }

  async validate(payload: JwtPayload): Promise<SafeUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: payload.userId },
      select: {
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
      },
    });

    if (!user) {
      throw new UnauthorizedError(
        'User no longer exists',
        ErrorCode.UNAUTHORIZED,
      );
    }
    if (user.status !== 'active') {
      throw new UnauthorizedError(
        'Account has been suspended',
        ErrorCode.UNAUTHORIZED,
      );
    }
    if (!user.verified) {
      throw new UnauthorizedError(
        'Email verification required',
        ErrorCode.USER_NOT_VERIFIED,
      );
    }

    return user;
  }
}
