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
    <div className="main-content">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="logo">SocialApp</div>
          <div className="nav-links">
            <a href="/feed" className="nav-link">Feed</a>
            {id && typeof id === 'string' && (
              <a href={`/users/${id}`} className="nav-link">View profile</a>
            )}
          </div>
        </div>
      </nav>

      <div className="container">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="card">
          <div className="card-header" style={{ justifyContent: 'space-between' }}>
            <div className="flex items-center gap-2">
              {otherUser?.profileImageUrl && (
                <img
                  src={otherUser.profileImageUrl}
                  alt={otherUser.displayName}
                  className="profile-avatar"
                  style={{ width: 40, height: 40 }}
                />
              )}
              <div>
                <div className="card-title" style={{ marginBottom: 0 }}>
                  {otherUser ? `Conversation with ${otherUser.displayName}` : 'Conversation'}
                </div>
                <div className="text-small text-muted">
                  {id && typeof id === 'string' ? `User ID: ${id}` : ''}
                </div>
              </div>
            </div>
            <a className="btn btn-secondary btn-small" href="/feed">
              Back
            </a>
          </div>

          <div className="message-container">
            <div className="message-header">Messages</div>
            <div className="message-list">
              {loading && (
                <div className="loading">
                  <div className="spinner" /> Loading messages...
                </div>
              )}

              {!loading && messages.length === 0 && (
                <div className="text-muted">No messages yet. Start the conversation!</div>
              )}

              {!loading &&
                messages.map((m) => (
                  <div key={m.id} className="message">
                    <div className="message-author">
                      {m.sender?.displayName || (m.senderId === id ? 'Them' : 'You')}
                    </div>
                    <div className="message-content">{m.content}</div>
                    <div className="message-time">
                      {new Date(m.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
            </div>

            <div className="message-input-container">
              <form onSubmit={handleSend}>
                <div className="form-group">
                  <textarea
                    className="form-textarea"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    required
                    style={{ minHeight: 80 }}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

