import Link from 'next/link';

export interface EventCardProps {
  id: string;
  title: string;
  startsAt: string;
  location: string;
  status: string;
  participantCount: number;
  capacity: number;
}

const statusColors: Record<string, string> = {
  PUBLISHED: 'bg-green-100 text-green-800',
  DRAFT: 'bg-yellow-100 text-yellow-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

export default function EventCard({
  id,
  title,
  startsAt,
  location,
  status,
  participantCount,
  capacity,
}: EventCardProps) {
  const date = new Date(startsAt).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <Link href={`/events/${id}`}>
      <div className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow cursor-pointer border border-transparent hover:border-blue-200">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${statusColors[status] ?? 'bg-gray-100 text-gray-700'}`}>
            {status}
          </span>
        </div>
        <p className="text-sm text-gray-500 mt-1">{date}</p>
        <p className="text-sm text-gray-600 mt-1">{location}</p>
        <p className="text-xs text-gray-400 mt-2">
          {participantCount} / {capacity} participants
        </p>
      </div>
    </Link>
  );
}
