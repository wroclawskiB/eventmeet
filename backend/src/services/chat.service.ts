import { prisma } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { ChatSummary, MessageResponse } from '@/types/chat';

function toMessageResponse(message: {
  id: string;
  body: string;
  createdAt: Date;
  sender: { id: string; name: string; email: string };
}): MessageResponse {
  return {
    id: message.id,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
    sender: message.sender,
  };
}

/**
 * Get or create a chat between two users.
 * userAId is always lexicographically smaller to guarantee the unique constraint.
 */
export async function getOrCreateChat(
  userAId: string,
  userBId: string,
): Promise<{ id: string }> {
  const [uid1, uid2] = [userAId, userBId].sort();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.chat.findUnique({
      where: { userAId_userBId: { userAId: uid1!, userBId: uid2! } },
    });
    if (existing) return existing;

    return tx.chat.create({ data: { userAId: uid1!, userBId: uid2! } });
  });
}

export async function listChats(userId: string): Promise<ChatSummary[]> {
  const chats = await prisma.chat.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    include: {
      userA: { select: { id: true, name: true, email: true } },
      userB: { select: { id: true, name: true, email: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { sender: { select: { id: true, name: true, email: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return chats.map((chat) => {
    const otherUser = chat.userAId === userId ? chat.userB : chat.userA;
    const lastMsg = chat.messages[0];
    return {
      id: chat.id,
      otherUser,
      lastMessage: lastMsg ? toMessageResponse(lastMsg) : null,
      createdAt: chat.createdAt.toISOString(),
    };
  });
}

export async function listMessages(
  chatId: string,
  userId: string,
  page: number,
  limit: number,
): Promise<{ data: MessageResponse[]; total: number; page: number; limit: number }> {
  // Ensure user is a participant
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat || (chat.userAId !== userId && chat.userBId !== userId)) {
    throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  }

  const skip = (page - 1) * limit;
  const [messages, total] = await prisma.$transaction([
    prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { sender: { select: { id: true, name: true, email: true } } },
    }),
    prisma.message.count({ where: { chatId } }),
  ]);

  return {
    data: messages.map(toMessageResponse),
    total,
    page,
    limit,
  };
}

export async function sendMessage(
  senderId: string,
  recipientId: string,
  body: string,
): Promise<MessageResponse & { chatId: string }> {
  const { id: chatId } = await getOrCreateChat(senderId, recipientId);

  const message = await prisma.$transaction(async (tx) => {
    return tx.message.create({
      data: { chatId, senderId, body },
      include: { sender: { select: { id: true, name: true, email: true } } },
    });
  });

  return { ...toMessageResponse(message), chatId };
}
