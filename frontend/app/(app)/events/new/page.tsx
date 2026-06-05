'use client';

import { useRouter } from 'next/navigation';
import EventForm, { EventFormValues } from '@/components/EventForm';
import { api } from '@/lib/api';

interface EventResponse {
  id: string;
}

export default function NewEventPage() {
  const router = useRouter();

  async function handleSubmit(values: EventFormValues) {
    const event = await api.post<EventResponse>('/api/v1/events', values);
    router.push(`/events/${event.id}`);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Create New Event</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <EventForm onSubmit={handleSubmit} submitLabel="Create Event" />
      </div>
    </div>
  );
}
