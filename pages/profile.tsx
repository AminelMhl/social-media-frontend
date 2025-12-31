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
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  if (!user) {
    return <p style={{ fontFamily: 'sans-serif' }}>Loading...</p>;
  }

  return (
    <div style={{ maxWidth: 600, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Profile</h1>
      <p>Email: {user.email}</p>
      <div>
        <label>Display Name</label>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>
      <div>
        <label>Bio</label>
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} />
      </div>
      <div>
        <label>Profile Image URL</label>
        <input
          type="text"
          value={profileImageUrl}
          onChange={(e) => setProfileImageUrl(e.target.value)}
        />
      </div>
      {profileImageUrl && (
        <div style={{ margin: '0.5rem 0' }}>
          <img
            src={profileImageUrl}
            alt="Profile"
            style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }}
          />
        </div>
      )}
      <button onClick={handleSave}>Save</button>
      <button onClick={handleLogout} style={{ marginLeft: '1rem' }}>
        Logout
      </button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p>
        Back to <a href="/feed">Feed</a>
      </p>
    </div>
  );
}
