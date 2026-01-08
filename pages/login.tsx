import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';

const USER_SERVICE_URL =
  process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:3001';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(`${USER_SERVICE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Login failed');
      }
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      router.push('/feed');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    }
  }

  return (
    <div className="main-content">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="logo">SocialApp</div>
          <div className="nav-links">
            <a href="/signup" className="nav-link">Sign up</a>
          </div>
        </div>
      </nav>

      <div className="container">
        <div className="form-container">
          <h1 className="mb-4">Login</h1>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Login
            </button>
          </form>

          <p className="text-center mt-4 text-muted">
            No account yet? <a href="/signup">Sign up</a>
          </p>
        </div>
      </div>
    </div>
  );
}

