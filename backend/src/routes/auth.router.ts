import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as authService from '@/services/auth.service';
import { AppError } from '@/lib/AppError';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/register',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError(parsed.error.errors[0]?.message ?? 'Validation error', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const result = await authService.register(parsed.data);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/login',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError('Validation error', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const result = await authService.login(parsed.data);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
