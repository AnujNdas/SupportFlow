
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [organizationSlug, setOrganizationSlug] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(organizationSlug.trim(), email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        setError(
          err.response?.data?.error?.message ??
          err.response?.data?.message ??
          'Unable to log in. Check your details and try again.',
        );
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <section className="welcome-card invitation-card">
        <span className="eyebrow">IT SERVICE DESK</span>
        <h1>Welcome back.</h1>
        <p>Sign in to access your SupportFlow workspace.</p>

        <form className="invitation-form" onSubmit={handleSubmit}>
          <label htmlFor="organization">Organization slug</label>
          <input
            id="organization"
            value={organizationSlug}
            onChange={(e) => setOrganizationSlug(e.target.value)}
            placeholder="Your organization slug"
            autoComplete="organization"
            required
          />

          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />

          {error && (
            <div className="form-message error-message" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

     <p>
  New to SupportFlow? <Link to="/register">Create an organization</Link>
</p>
<p><Link to="/">Back to home</Link></p>
      </section>
    </main>
  );
}

export default LoginPage;
