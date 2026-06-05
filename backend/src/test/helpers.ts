import { prisma } from '@/lib/db';
import app from '@/app';
import supertest from 'supertest';

export const request = supertest(app);

export async function resetDb(): Promise<void> {
  // Single CASCADE truncation covers all FK-linked tables
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "User", "Event" CASCADE`,
  );
}

interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

interface AuthResult {
  token: string;
  user: { id: string; email: string; name: string };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const res = await request.post('/api/v1/auth/register').send(input);
  if (res.status !== 201) {
    throw new Error(`Register failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as AuthResult;
}
