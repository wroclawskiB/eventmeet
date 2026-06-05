'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <nav className="bg-blue-600 text-white px-6 py-3 flex items-center justify-between">
      <Link href="/events" className="text-xl font-bold">
        EventMeet
      </Link>
      <div className="flex items-center gap-6">
        <Link href="/events" className="hover:underline">
          Events
        </Link>
        <Link href="/chat" className="hover:underline">
          Chat
        </Link>
        {user && (
          <span className="text-sm opacity-80">{user.name}</span>
        )}
        <button
          onClick={handleLogout}
          className="bg-white text-blue-600 px-3 py-1 rounded text-sm font-medium hover:bg-gray-100"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
