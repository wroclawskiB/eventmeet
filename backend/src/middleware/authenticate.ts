import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '@/lib/jwt';
import { AppError } from '@/lib/AppError';

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Unauthorized', 401, 'MISSING_TOKEN'));
    return;
  }

  const token = authHeader.slice(7);
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    next(err);
  }
}
