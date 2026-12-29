
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  UserRound,
  Mail,
  LockKeyhole,
  UserPlus,
  LoaderCircle,
  AlertCircle,
  Headset,
  Users,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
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
    <main className="register-page">
      <section className="register-layout">

        <div className="register-visual">
          <Link to="/" className="register-logo">
            <span className="register-logo-icon"><Headset size={22} /></span>
            <span>SupportFlow</span>
          </Link>

          <div className="register-visual-copy">
            <span className="register-eyebrow">GET STARTED WITH SUPPORTFLOW</span>
            <h1>Build a better<br />support experience.</h1>
            <p>
              Bring your team together, organize requests,
              and create a support workspace that grows with you.
            </p>
          </div>

          <div className="register-3d-scene" aria-hidden="true">
            <div className="register-orbit register-orbit-one" />
            <div className="register-orbit register-orbit-two" />

            <div className="register-float-card register-workspace-card">
              <div className="register-card-top">
                <span className="register-mini-icon"><Building2 size={17} /></span>
                <span className="register-card-status">WORKSPACE READY</span>
              </div>
              <span className="register-card-label">YOUR ORGANIZATION</span>
              <strong>Support workspace</strong>
              <div className="register-team-row">
                <span className="register-avatar">A</span>
                <span className="register-avatar">T</span>
                <span className="register-avatar">S</span>
                <span className="register-team-count">+ Team</span>
              </div>
              <div className="register-card-footer">
                <span>One place for every request</span>
              </div>
            </div>

            <div className="register-float-card register-team-card">
              <span className="register-mini-icon"><Users size={17} /></span>
              <span className="register-card-label">YOUR TEAM</span>
              <strong>Connected</strong>
              <span className="register-team-caption">Employees and Agents</span>
            </div>

            <div className="register-float-card register-admin-card">
              <span className="register-admin-icon"><ShieldCheck size={19} /></span>
              <span>You're the first Admin</span>
            </div>

            <div className="register-scene-glow" />
          </div>

          <div className="register-visual-footer">
            <span>Create. Collaborate. Resolve.</span>
            <span>IT support, simplified.</span>
          </div>
        </div>

        <div className="register-form-panel">
          <div className="register-form-wrap">
            <div className="register-mobile-brand">
              <span className="register-logo-icon"><Headset size={21} /></span>
              <span>SupportFlow</span>
            </div>

            <span className="register-form-eyebrow">CREATE YOUR WORKSPACE</span>
            <h2>Get started with SupportFlow</h2>
            <p className="register-form-description">
              Set up your organization and create your Admin account.
            </p>

            <form className="register-form" onSubmit={handleSubmit}>
              <label className="register-field" htmlFor="organizationName">
                <span><Building2 size={16} /> Organization name</span>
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
              </label>

              <label className="register-field" htmlFor="name">
                <span><UserRound size={16} /> Your name</span>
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
              </label>

              <label className="register-field" htmlFor="registerEmail">
                <span><Mail size={16} /> Email address</span>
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
              </label>

              <label className="register-field" htmlFor="registerPassword">
                <span><LockKeyhole size={16} /> Password</span>
                <input
                  id="registerPassword"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  autoComplete="new-password"
                  required
                />
              </label>

              <div className="register-admin-note">
                <ShieldCheck size={16} />
                <span>Your account will be created with organization Admin access.</span>
              </div>

              {error && (
                <div className="register-error" role="alert">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <button className="register-submit" type="submit" disabled={loading}>
                {loading ? (
                  <><LoaderCircle size={17} className="spin" /> Creating workspace...</>
                ) : (
                  <>Create organization <UserPlus size={17} /></>
                )}
              </button>
            </form>

            <p className="register-login">
              Already have an account? <Link to="/login">Sign in <ArrowUpRight size={14} /></Link>
            </p>
          </div>

          <span className="register-copyright">
            © {new Date().getFullYear()} SupportFlow
          </span>
        </div>

      </section>
    </main>
  );
}

export default RegisterPage;
