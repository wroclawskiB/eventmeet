import { IUser } from '@/types/index';

export type SafeUser = IUser;

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
}

// Augment Express Request to carry authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
