import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import {
  ACTIVE_ONLY_KEY,
  ROLES_KEY,
  VERIFIED_ONLY_KEY,
} from '../decorators/decorators';
import { ForbiddenError } from '../exceptions/base.exception';
import { ErrorCode } from '../exceptions/error-codes.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true; // JwtAuthGuard already rejected unauthenticated requests

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (roles && roles.length > 0 && !roles.includes(user.role)) {
      throw new ForbiddenError(
        `Access denied. Required role: ${roles.join(' or ')}`,
        ErrorCode.FORBIDDEN,
      );
    }

    const verifiedOnly = this.reflector.getAllAndOverride<boolean>(
      VERIFIED_ONLY_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (verifiedOnly && !user.verified) {
      throw new ForbiddenError(
        'Email verification required',
        ErrorCode.FORBIDDEN,
      );
    }

    const activeOnly = this.reflector.getAllAndOverride<boolean>(
      ACTIVE_ONLY_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (activeOnly && user.status !== 'active') {
      throw new ForbiddenError(
        'Account is blocked or inactive',
        ErrorCode.FORBIDDEN,
      );
    }

    return true;
  }
}
