
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [organizationName, setOrganizationName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/register', {
        organizationName: organizationName.trim(),
        name: name.trim(),
        email: email.trim(),
        password,
      });

      const organizationSlug = response.data.data.organization.slug;

      await login(organizationSlug, email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        setError(
          err.response?.data?.error?.message ??
          err.response?.data?.message ??
          'Unable to create your account. Please try again.',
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
        <h1>Create your workspace.</h1>
        <p>Register your organization and become its first Admin.</p>

        <form className="invitation-form" onSubmit={handleSubmit}>
          <label htmlFor="organizationName">Organization name</label>
          <input
            id="organizationName"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Your company name"
            autoComplete="organization"
            minLength={2}
            maxLength={120}
            required
          />

          <label htmlFor="name">Your name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
          />

          <label htmlFor="registerEmail">Email address</label>
          <input
            id="registerEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
            required
          />

          <label htmlFor="registerPassword">Password</label>
          <input
            id="registerPassword"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a secure password"
            autoComplete="new-password"
            required
          />

          {error && (
            <div className="form-message error-message" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Creating workspace...' : 'Create organization'}
          </button>
        </form>

        <p>Already have an account? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}

export default RegisterPage;
