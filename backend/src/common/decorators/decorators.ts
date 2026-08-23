import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '@prisma/client';

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  verified: boolean;
  status: string | null;
  createdAt: Date;
  updatedAt: Date;
  bio?: string | null;
  profileImage?: string | null;
  coverImage?: string | null;
  phone?: string | null;
  dob?: string | null;
  gender?: string | null;
  location?: string | null;
};

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const VERIFIED_ONLY_KEY = 'verifiedOnly';
export const VerifiedOnly = () => SetMetadata(VERIFIED_ONLY_KEY, true);

export const ACTIVE_ONLY_KEY = 'activeOnly';
export const ActiveOnly = () => SetMetadata(ACTIVE_ONLY_KEY, true);

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): SafeUser | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
