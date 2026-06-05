import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '@/middleware/authenticate';
import * as eventService from '@/services/event.service';
import { AppError } from '@/lib/AppError';
import { EventStatus } from '@prisma/client';

const router = Router();

const createEventSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    location: z.string().min(1),
    capacity: z.number().int().positive(),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  });

const updateEventSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  location: z.string().min(1).optional(),
  capacity: z.number().int().positive().optional(),
  status: z.nativeEnum(EventStatus).optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// POST / — create event
router.post(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError(parsed.error.errors[0]?.message ?? 'Validation error', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const event = await eventService.create(req.user!.sub, parsed.data);
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  },
);

// GET / — list published events
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError('Invalid pagination', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const result = await eventService.findAll(
        req.user?.sub,
        parsed.data.page,
        parsed.data.limit,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

// GET /:id — get event by id
router.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.findById(req.params['id']!, req.user?.sub);
      res.json(event);
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /:id — update event
router.patch(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError(parsed.error.errors[0]?.message ?? 'Validation error', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const event = await eventService.update(req.params['id']!, req.user!.sub, parsed.data);
      res.json(event);
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /:id — delete event
router.delete(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await eventService.remove(req.params['id']!, req.user!.sub);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

// POST /:id/join
router.post(
  '/:id/join',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.join(req.params['id']!, req.user!.sub);
      res.json(event);
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /:id/leave
router.delete(
  '/:id/leave',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await eventService.leave(req.params['id']!, req.user!.sub);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;
