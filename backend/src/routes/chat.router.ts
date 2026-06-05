import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '@/middleware/authenticate';
import * as chatService from '@/services/chat.service';
import { AppError } from '@/lib/AppError';

const router = Router();

router.use(authenticate);

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

// GET / — list chats for current user
router.get(
  '/',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const chats = await chatService.listChats(req.user!.sub);
      res.json(chats);
    } catch (err) {
      next(err);
    }
  },
);

// GET /:chatId/messages — paginated messages
router.get(
  '/:chatId/messages',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError('Invalid pagination', 400, 'VALIDATION_ERROR'));
      return;
    }
    try {
      const result = await chatService.listMessages(
        req.params['chatId']!,
        req.user!.sub,
        parsed.data.page,
        parsed.data.limit,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

// POST /:recipientId/messages — send message to recipient
router.post(
  '/:recipientId/messages',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const bodySchema = z.object({ body: z.string().min(1) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError('Message body is required', 400, 'VALIDATION_ERROR'));
      return;
    }

    const senderId = req.user!.sub;
    const recipientId = req.params['recipientId']!;

    if (senderId === recipientId) {
      next(new AppError('Cannot send message to yourself', 400, 'SELF_MESSAGE'));
      return;
    }

    try {
      const message = await chatService.sendMessage(senderId, recipientId, parsed.data.body);
      res.status(201).json(message);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
