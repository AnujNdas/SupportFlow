
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Mail,
  LockKeyhole,
  LogIn,
  LoaderCircle,
  AlertCircle,
  Headset,
  Ticket,
  ChartNoAxesCombined,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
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
    <main className="login-page">
      <section className="login-layout">

        <div className="login-visual">
          <Link to="/" className="login-logo">
            <span className="login-logo-icon"><Headset size={22} /></span>
            <span>SupportFlow</span>
          </Link>

          <div className="login-visual-copy">
            <span className="login-eyebrow">IT SERVICE MANAGEMENT</span>
            <h1>Support that<br />keeps work moving.</h1>
            <p>
              One workspace to manage requests, support teams,
              and keep every issue on track.
            </p>
          </div>

          <div className="login-3d-scene" aria-hidden="true">
            <div className="login-orbit login-orbit-one" />
            <div className="login-orbit login-orbit-two" />

            <div className="login-float-card login-ticket-card">
              <div className="login-card-top">
                <span className="login-mini-icon"><Ticket size={17} /></span>
                <span className="login-card-status">IN PROGRESS</span>
              </div>
              <span className="login-card-label">TICKET #SF-00128</span>
              <strong>Network connectivity issue</strong>
              <div className="login-card-progress"><span /></div>
              <div className="login-card-footer">
                <span>Assigned to Agent</span>
                <span>75%</span>
              </div>
            </div>

            <div className="login-float-card login-stats-card">
              <span className="login-mini-icon"><ChartNoAxesCombined size={17} /></span>
              <span className="login-card-label">RESOLUTION RATE</span>
              <strong>94.8%</strong>
              <span className="login-stats-caption">Tickets resolved successfully</span>
            </div>

            <div className="login-float-card login-security-card">
              <span className="login-security-icon"><ShieldCheck size={19} /></span>
              <span>Workspace protected</span>
            </div>

            <div className="login-scene-glow" />
          </div>

          <div className="login-visual-footer">
            <span>Organize. Resolve. Improve.</span>
            <span>IT support, simplified.</span>
          </div>
        </div>

        <div className="login-form-panel">
          <div className="login-form-wrap">
            <div className="login-mobile-brand">
              <span className="login-logo-icon"><Headset size={21} /></span>
              <span>SupportFlow</span>
            </div>

            <span className="login-form-eyebrow">WELCOME BACK</span>
            <h2>Sign in to your workspace</h2>
            <p className="login-form-description">
              Enter your details to continue to SupportFlow.
            </p>

            <form className="login-form" onSubmit={handleSubmit}>
              <label className="login-field" htmlFor="organization">
                <span><Building2 size={16} /> Organization slug</span>
                <input
                  id="organization"
                  value={organizationSlug}
                  onChange={(e) => setOrganizationSlug(e.target.value)}
                  placeholder="Your organization slug"
                  autoComplete="organization"
                  required
                />
              </label>

              <label className="login-field" htmlFor="email">
                <span><Mail size={16} /> Email address</span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label className="login-field" htmlFor="password">
                <span><LockKeyhole size={16} /> Password</span>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </label>

              {error && (
                <div className="login-error" role="alert">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <button className="login-submit" type="submit" disabled={loading}>
                {loading ? (
                  <><LoaderCircle size={17} className="spin" /> Signing in...</>
                ) : (
                  <>Sign in <LogIn size={17} /></>
                )}
              </button>
            </form>

            <p className="login-register">
              New to SupportFlow? <Link to="/register">Create an organization <ArrowUpRight size={14} /></Link>
            </p>

            <Link className="login-home-link" to="/">Back to home</Link>
          </div>

          <span className="login-copyright">© {new Date().getFullYear()} SupportFlow</span>
        </div>

      </section>
    </main>
  );
}

export default LoginPage;
