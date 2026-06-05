import { EventStatus, Role } from '@prisma/client';
import { prisma } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { EventResponse, PaginatedResponse } from '@/types/event';

interface CreateEventInput {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: number;
}

type UpdateEventInput = Partial<CreateEventInput & { status: EventStatus }>;

function toEventResponse(
  event: {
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
    participants: { role: Role; userId: string }[];
  },
  userId?: string,
): EventResponse {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    location: event.location,
    capacity: event.capacity,
    status: event.status,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    participantCount: event.participants.length,
    currentUserRole:
      userId
        ? (event.participants.find((p) => p.userId === userId)?.role ?? null)
        : null,
  };
}

export async function create(
  userId: string,
  data: CreateEventInput,
): Promise<EventResponse> {
  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.event.create({
      data: {
        title: data.title,
        description: data.description,
        startsAt: new Date(data.startsAt),
        endsAt: new Date(data.endsAt),
        location: data.location,
        capacity: data.capacity,
        status: EventStatus.DRAFT,
      },
    });

    await tx.eventParticipant.create({
      data: { userId, eventId: created.id, role: Role.ORGANIZER },
    });

    return tx.event.findUniqueOrThrow({
      where: { id: created.id },
      include: { participants: { select: { role: true, userId: true } } },
    });
  });

  return toEventResponse(event, userId);
}

export async function findAll(
  userId: string | undefined,
  page: number,
  limit: number,
): Promise<PaginatedResponse<EventResponse>> {
  const skip = (page - 1) * limit;

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where: { status: EventStatus.PUBLISHED },
      skip,
      take: limit,
      orderBy: { startsAt: 'asc' },
      include: { participants: { select: { role: true, userId: true } } },
    }),
    prisma.event.count({ where: { status: EventStatus.PUBLISHED } }),
  ]);

  return {
    data: events.map((e) => toEventResponse(e, userId)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function findById(
  eventId: string,
  userId?: string,
): Promise<EventResponse> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { participants: { select: { role: true, userId: true } } },
  });

  if (!event) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const isOrganizer = event.participants.some(
    (p) => p.userId === userId && p.role === Role.ORGANIZER,
  );

  if (event.status !== EventStatus.PUBLISHED && !isOrganizer) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  return toEventResponse(event, userId);
}

export async function update(
  eventId: string,
  userId: string,
  data: UpdateEventInput,
): Promise<EventResponse> {
  const participant = await prisma.eventParticipant.findUnique({
    where: { userId_eventId: { userId, eventId } },
  });

  if (!participant || participant.role !== Role.ORGANIZER) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  const event = await prisma.event.update({
    where: { id: eventId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.startsAt !== undefined && { startsAt: new Date(data.startsAt) }),
      ...(data.endsAt !== undefined && { endsAt: new Date(data.endsAt) }),
      ...(data.location !== undefined && { location: data.location }),
      ...(data.capacity !== undefined && { capacity: data.capacity }),
      ...(data.status !== undefined && { status: data.status }),
    },
    include: { participants: { select: { role: true, userId: true } } },
  });

  return toEventResponse(event, userId);
}

export async function remove(eventId: string, userId: string): Promise<void> {
  const participant = await prisma.eventParticipant.findUnique({
    where: { userId_eventId: { userId, eventId } },
  });

  if (!participant || participant.role !== Role.ORGANIZER) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  await prisma.event.delete({ where: { id: eventId } });
}

export async function join(eventId: string, userId: string): Promise<EventResponse> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { participants: { select: { role: true, userId: true } } },
  });

  if (!event || event.status !== EventStatus.PUBLISHED) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const alreadyJoined = event.participants.some((p) => p.userId === userId);
  if (alreadyJoined) {
    throw new AppError('Already joined', 409, 'ALREADY_JOINED');
  }

  if (event.participants.length >= event.capacity) {
    throw new AppError('Event is at full capacity', 409, 'EVENT_FULL');
  }

  await prisma.eventParticipant.create({
    data: { userId, eventId, role: Role.PARTICIPANT },
  });

  return findById(eventId, userId);
}

export async function leave(eventId: string, userId: string): Promise<void> {
  const participant = await prisma.eventParticipant.findUnique({
    where: { userId_eventId: { userId, eventId } },
  });

  if (!participant) {
    throw new AppError('Not a participant', 404, 'NOT_PARTICIPANT');
  }

  if (participant.role === Role.ORGANIZER) {
    throw new AppError('Organizer cannot leave the event', 400, 'ORGANIZER_CANNOT_LEAVE');
  }

  await prisma.eventParticipant.delete({
    where: { userId_eventId: { userId, eventId } },
  });
}
