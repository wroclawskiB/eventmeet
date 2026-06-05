import { EventStatus, Role } from '@prisma/client';

export interface EventResponse {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: number;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  participantCount: number;
  currentUserRole: Role | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
