import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from '@/lib/env';
import { errorHandler } from '@/middleware/errorHandler';
import authRouter from '@/routes/auth.router';
import eventRouter from '@/routes/event.router';
import chatRouter from '@/routes/chat.router';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json());

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/chats', chatRouter);

app.use(errorHandler);

export default app;
