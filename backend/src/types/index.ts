import { EventStatus, Role } from '@prisma/client';

export interface IUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEvent {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  location: string;
  capacity: number;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEventParticipant {
  id: string;
  role: Role;
  joinedAt: Date;
  userId: string;
  eventId: string;
}

export interface IChat {
  id: string;
  createdAt: Date;
  userAId: string;
  userBId: string;
}

export interface IMessage {
  id: string;
  body: string;
  createdAt: Date;
  chatId: string;
  senderId: string;
}

export { EventStatus, Role };
