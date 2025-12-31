import { useRouter } from 'next/router';
import { FormEvent, useEffect, useState } from 'react';

const MESSAGE_SERVICE_URL =
  process.env.NEXT_PUBLIC_MESSAGE_SERVICE_URL || 'http://localhost:3004';
const USER_SERVICE_URL =
  process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:3001';

interface User {
  id: string;
  displayName: string;
  profileImageUrl?: string;
}

interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  createdAt: string;
  sender?: User;
  recipient?: User;
}

export default function ConversationPage() {
  const router = useRouter();
  const { id } = router.query;
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    loadConversation(id);
    loadOtherUser(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadOtherUser(userId: string) {
    try {
      const res = await fetch(`${USER_SERVICE_URL}/users/${userId}`);
      if (!res.ok) {
        throw new Error('Failed to load user');
      }
      const data = await res.json();
      setOtherUser(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load user');
    }
  }

  async function loadConversation(userId: string) {
    const token = localStorage.getItem('token');
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${MESSAGE_SERVICE_URL}/messages/conversation/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (!res.ok) {
        throw new Error('Failed to load messages');
      }
      const data = await res.json();
      setMessages(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!id || typeof id !== 'string') return;
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const res = await fetch(`${MESSAGE_SERVICE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientId: id,
          content: newMessage,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to send message');
      }
      setNewMessage('');
      await loadConversation(id);
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
    }
  }

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 600, margin: '2rem auto' }}>
      <h1>
        Conversation with {otherUser ? otherUser.displayName : '...'}
      </h1>
      {otherUser?.profileImageUrl && (
        <img
          src={otherUser.profileImageUrl}
          alt={otherUser.displayName}
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            objectFit: 'cover',
            marginBottom: '1rem',
          }}
        />
      )}
      <p>
        <a href={`/users/${id}`}>View profile</a> | <a href="/feed">Back to feed</a>
      </p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <div
        style={{
          border: '1px solid #ccc',
          padding: '1rem',
          height: 300,
          overflowY: 'auto',
          marginBottom: '1rem',
          background: '#fafafa',
        }}
      >
        {loading && <p>Loading messages...</p>}
        {!loading &&
          messages.map((m) => (
            <div key={m.id} style={{ marginBottom: '0.5rem' }}>
              <strong>{m.sender?.displayName || 'User'}:</strong>{' '}
              {m.content}
              <div style={{ fontSize: '0.8rem', color: '#555' }}>
                {new Date(m.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        {!loading && messages.length === 0 && (
          <p>No messages yet. Start the conversation!</p>
        )}
      </div>
      <form onSubmit={handleSend}>
        <textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
          required
          style={{ width: '100%', height: 80 }}
        />
        <button type="submit" style={{ marginTop: '0.5rem' }}>
          Send
        </button>
      </form>
    </div>
  );
}

