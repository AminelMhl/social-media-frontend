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
      <div style={{ fontFamily: 'sans-serif', maxWidth: 600, margin: '2rem auto' }}>
        <p style={{ color: 'red' }}>{error}</p>
      </div>
    );
  }

  if (!user) {
    return <p style={{ fontFamily: 'sans-serif' }}>Loading...</p>;
  }

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 600, margin: '2rem auto' }}>
      <h1>{user.displayName}</h1>
      {user.profileImageUrl && (
        <img
          src={user.profileImageUrl}
          alt={user.displayName}
          style={{
            width: 96,
            height: 96,
            borderRadius: '50%',
            objectFit: 'cover',
            marginBottom: '1rem',
          }}
        />
      )}
      <p>{user.bio}</p>
      <p style={{ fontSize: '0.9rem', color: '#555' }}>Email: {user.email}</p>
      <p>
        <a href={`/messages/${user.id}`}>Message</a>
      </p>
      <p>
        <a href="/feed">Back to feed</a>
      </p>
    </div>
  );
}
