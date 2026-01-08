import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

const USER_SERVICE_URL =
  process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:3001';

interface User {
  id: string;
  email: string;
  displayName: string;
  bio?: string;
  profileImageUrl?: string;
}

export default function PublicProfilePage() {
  const router = useRouter();
  const { id } = router.query;
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    async function load() {
      try {
        const res = await fetch(`${USER_SERVICE_URL}/users/${id}`);
        if (!res.ok) {
          throw new Error('Failed to load profile');
        }
        const data = await res.json();
        setUser(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      }
    }
    load();
  }, [id]);

  if (error) {
    return (
      <div className="main-content">
        <nav className="navbar">
          <div className="navbar-content">
            <div className="logo">SocialApp</div>
            <div className="nav-links">
              <a href="/feed" className="nav-link">Feed</a>
            </div>
          </div>
        </nav>
        <div className="container">
          <div className="alert alert-error">{error}</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="main-content">
        <nav className="navbar">
          <div className="navbar-content">
            <div className="logo">SocialApp</div>
          </div>
        </nav>
        <div className="container">
          <div className="loading">
            <div className="spinner" /> Loading...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="logo">SocialApp</div>
          <div className="nav-links">
            <a href="/feed" className="nav-link">Feed</a>
            <a href={`/messages/${user.id}`} className="nav-link">Message</a>
          </div>
        </div>
      </nav>

      <div className="container">
        <div className="profile-header">
          {user.profileImageUrl ? (
            <img
              src={user.profileImageUrl}
              alt={user.displayName}
              className="profile-avatar"
              style={{ width: 96, height: 96 }}
            />
          ) : (
            <div
              className="profile-avatar"
              style={{
                width: 96,
                height: 96,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--background-color)',
                color: 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 28,
              }}
            >
              {(user.displayName || user.email || 'U')[0]?.toUpperCase()}
            </div>
          )}

          <div className="profile-info">
            <h1>{user.displayName}</h1>
            <div className="profile-meta">{user.email}</div>
            {user.bio && <p className="text-muted" style={{ marginTop: 8 }}>{user.bio}</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Actions</div>
          <div className="flex gap-4">
            <a className="btn btn-primary" href={`/messages/${user.id}`}>
              Send Message
            </a>
            <a className="btn btn-secondary" href="/feed">
              Back to Feed
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
