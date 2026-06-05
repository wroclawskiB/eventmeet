'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { getSocket } from '@/lib/socket';

interface MessageResponse {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; email: string };
}

interface ChatSummary {
  id: string;
  otherUser: { id: string; name: string; email: string };
  lastMessage: MessageResponse | null;
  createdAt: string;
}

export default function ChatPage() {
  const { user, token } = useAuth();
  const searchParams = useSearchParams();
  const recipientIdParam = searchParams.get('userId');

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(
    recipientIdParam,
  );
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load chat list
  useEffect(() => {
    api
      .get<ChatSummary[]>('/api/v1/chats')
      .then(setChats)
      .catch(console.error);
  }, []);

  // Load messages when recipient changes
  useEffect(() => {
    if (!selectedRecipientId || !user) return;

    // Find the chatId for this recipient
    const chat = chats.find((c) => c.otherUser.id === selectedRecipientId);
    if (!chat) {
      setMessages([]);
      return;
    }

    api
      .get<{ data: MessageResponse[] }>(`/api/v1/chats/${chat.id}/messages?limit=50`)
      .then((res) => setMessages([...res.data].reverse()))
      .catch(console.error);
  }, [selectedRecipientId, chats, user]);

  // Socket.io real-time
  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);

    socket.on('chat:message', (msg: MessageResponse) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socket.off('chat:message');
    };
  }, [token]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || !selectedRecipientId || !token) return;

    setLoading(true);
    try {
      await api.post<MessageResponse>(
        `/api/v1/chats/${selectedRecipientId}/messages`,
        { body: body.trim() },
      );
      setBody('');
      // Refresh chats list to update lastMessage
      const updatedChats = await api.get<ChatSummary[]>('/api/v1/chats');
      setChats(updatedChats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const selectedChat = chats.find((c) => c.otherUser.id === selectedRecipientId);

  return (
    <div className="flex h-[calc(100vh-80px)] bg-white rounded-lg shadow overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 border-r flex flex-col">
        <div className="p-4 border-b font-semibold text-gray-700">Chats</div>
        <div className="flex-1 overflow-y-auto">
          {chats.length === 0 && (
            <p className="p-4 text-sm text-gray-400">No conversations yet.</p>
          )}
          {chats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setSelectedRecipientId(chat.otherUser.id)}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 border-b ${
                selectedRecipientId === chat.otherUser.id ? 'bg-blue-50' : ''
              }`}
            >
              <p className="font-medium text-sm">{chat.otherUser.name}</p>
              {chat.lastMessage && (
                <p className="text-xs text-gray-400 truncate">
                  {chat.lastMessage.body}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 flex flex-col">
        {selectedRecipientId ? (
          <>
            <div className="p-4 border-b font-semibold text-gray-700">
              {selectedChat?.otherUser.name ?? 'Conversation'}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => {
                const isMine = msg.sender.id === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-4 py-2 rounded-lg text-sm ${
                        isMine
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {msg.body}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={sendMessage} className="border-t p-4 flex gap-2">
              <input
                type="text"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={loading || !body.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            Select a conversation to start chatting
          </div>
        )}
      </div>
    </div>
  );
}
