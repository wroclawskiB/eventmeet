import { NextFunction, Request, Response } from 'express';
import { AppError } from '@/lib/AppError';
import { env } from '@/lib/env';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.code !== undefined && { code: err.code }),
    });
    return;
  }

  // Unknown error — log full details server-side, return generic message
  console.error('[UnhandledError]', err);
  res.status(500).json({
    error:
      env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}
