import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { signToken } from '@/lib/jwt';
import { SafeUser, JwtPayload } from '@/types/auth';

interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthResult {
  user: SafeUser;
  token: string;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new AppError('Email already in use', 409, 'EMAIL_CONFLICT');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { email: input.email, passwordHash, name: input.name },
  });

  const payload: JwtPayload = { sub: user.id, email: user.email, name: user.name };
  const token = signToken(payload);

  const safeUser: SafeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return { user: safeUser, token };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const payload: JwtPayload = { sub: user.id, email: user.email, name: user.name };
  const token = signToken(payload);

  const safeUser: SafeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return { user: safeUser, token };
}
