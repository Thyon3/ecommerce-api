import { UserRole } from '@prisma/client';

export interface UserPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface JwtPayload extends UserPayload {
  iat?: number;
  exp?: number;
}
