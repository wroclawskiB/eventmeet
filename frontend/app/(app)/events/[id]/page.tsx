'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface EventDetail {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: number;
  status: string;
  participantCount: number;
  currentUserRole: string | null;
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    api
      .get<EventDetail>(`/api/v1/events/${id}`)
      .then(setEvent)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load event');
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleJoin() {
    setActionLoading(true);
    try {
      const updated = await api.post<EventDetail>(`/api/v1/events/${id}/join`, {});
      setEvent(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleLeave() {
    setActionLoading(true);
    try {
      await api.delete(`/api/v1/events/${id}/leave`);
      setEvent((e) => e ? { ...e, currentUserRole: null, participantCount: e.participantCount - 1 } : e);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to leave');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this event?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/api/v1/events/${id}`);
      router.push('/events');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setActionLoading(false);
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (!event) return <p className="text-red-500">{error ?? 'Event not found'}</p>;

  const isOrganizer = event.currentUserRole === 'ORGANIZER';
  const isParticipant = event.currentUserRole === 'PARTICIPANT';
  const isFull = event.participantCount >= event.capacity;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between mb-4">
          <h1 className="text-2xl font-bold">{event.title}</h1>
          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
            {event.status}
          </span>
        </div>

        <p className="text-gray-700 mb-4">{event.description}</p>

        <div className="grid grid-cols-2 gap-3 text-sm text-gray-600 mb-6">
          <div>
            <span className="font-medium">Starts:</span>{' '}
            {new Date(event.startsAt).toLocaleString()}
          </div>
          <div>
            <span className="font-medium">Ends:</span>{' '}
            {new Date(event.endsAt).toLocaleString()}
          </div>
          <div>
            <span className="font-medium">Location:</span> {event.location}
          </div>
          <div>
            <span className="font-medium">Participants:</span>{' '}
            {event.participantCount} / {event.capacity}
          </div>
        </div>

        {error && <p className="text-red-500 mb-4">{error}</p>}

        <div className="flex gap-3 flex-wrap">
          {isOrganizer && (
            <>
              <Link
                href={`/events/${id}/edit`}
                className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600"
              >
                Edit
              </Link>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                Delete
              </button>
            </>
          )}
          {!isOrganizer && !isParticipant && event.status === 'PUBLISHED' && (
            <button
              onClick={handleJoin}
              disabled={actionLoading || isFull}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {isFull ? 'Full' : 'Join Event'}
            </button>
          )}
          {isParticipant && (
            <button
              onClick={handleLeave}
              disabled={actionLoading}
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 disabled:opacity-50"
            >
              Leave Event
            </button>
          )}
        </div>

        {user && (
          <div className="mt-4">
            <Link
              href={`/chat?userId=${user.id}`}
              className="text-sm text-blue-600 hover:underline"
            >
              Open Chat
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
