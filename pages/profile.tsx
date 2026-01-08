import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

const USER_SERVICE_URL =
  process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:3001';

interface User {
  id: string;
  email: string;
  displayName: string;
  bio?: string;
  profileImageUrl?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    async function load() {
      try {
        const res = await fetch(`${USER_SERVICE_URL}/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) {
          throw new Error('Failed to load profile');
        }
        const data = await res.json();
        setUser(data);
        setDisplayName(data.displayName || '');
        setBio(data.bio || '');
        setProfileImageUrl(data.profileImageUrl || '');
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      }
    }
    load();
  }, [router]);

  async function handleSave() {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(`${USER_SERVICE_URL}/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ displayName, bio, profileImageUrl }),
      });
      if (!res.ok) {
        throw new Error('Failed to update profile');
      }
      const data = await res.json();
      setUser(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    router.push('/login');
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
            <div className="spinner" /> Loading profile...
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
            <a href="/profile" className="nav-link active">Profile</a>
            <button className="btn btn-secondary btn-small" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="profile-header">
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt={displayName || 'Profile'}
              className="profile-avatar"
            />
          ) : (
            <div
              className="profile-avatar"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--background-color)',
                color: 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 24,
              }}
            >
              {(displayName || user.email || 'U')[0]?.toUpperCase()}
            </div>
          )}

          <div className="profile-info">
            <h1>{displayName || user.displayName}</h1>
            <div className="profile-meta">{user.email}</div>
            {bio && <p className="text-muted" style={{ marginTop: 8 }}>{bio}</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Edit profile</div>

          <div className="form-group">
            <label className="form-label">Display Name</label>
            <input
              className="form-input"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea
              className="form-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people about you"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Profile Image URL</label>
            <input
              className="form-input"
              type="text"
              value={profileImageUrl}
              onChange={(e) => setProfileImageUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="flex gap-4">
            <button className="btn btn-primary" onClick={handleSave}>
              Save
            </button>
            <a className="btn btn-secondary" href="/feed">
              Back to Feed
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
