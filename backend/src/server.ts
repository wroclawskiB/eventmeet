import http from 'http';
import app from '@/app';
import { env } from '@/lib/env';
import { prisma } from '@/lib/db';
import { initSocket } from '@/lib/socket';

async function main(): Promise<void> {
  await prisma.$connect();
  console.log('Database connected');

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT} [${env.NODE_ENV}]`);
  });
}

main().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
