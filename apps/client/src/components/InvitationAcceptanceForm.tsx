
import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useSearchParams } from 'react-router-dom';
import {
  UserRound,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  MailCheck,
  UserPlus,
} from 'lucide-react';
import api from '../services/api';

interface ApiErrorResponse {
  error?: {
    message?: string;
  };
  message?: string;
}

function InvitationAcceptanceForm() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      setError('This invitation link is invalid. Please request a new invitation.');
      return;
    }

    const passwordBytes = new TextEncoder().encode(password).length;

    if (password.length < 8 || passwordBytes > 72) {
      setError(
        'Password must contain at least 8 characters and must not exceed 72 UTF-8 bytes.',
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      await api.post('/invitations/accept', {
        token,
        name: name.trim(),
        password,
      });

      setSuccess(true);
    } catch (err: unknown) {
      if (isAxiosError<ApiErrorResponse>(err)) {
        setError(
          err.response?.data?.error?.message ??
            err.response?.data?.message ??
            'Unable to accept this invitation. Please try again.',
        );
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
    return (
      <section className="welcome-card invitation-result-card">
        <span className="invitation-result-icon error">
          <AlertCircle size={30} />
        </span>
        <span className="eyebrow">INVITATION</span>
        <h1>Invalid link</h1>
        <p>
          This invitation link is missing or invalid. Please contact your
          organization administrator and request a new invitation.
        </p>
      </section>
    );
  }

  if (success) {
    return (
      <section className="welcome-card invitation-result-card">
        <span className="invitation-result-icon success">
          <CheckCircle2 size={32} />
        </span>
        <span className="eyebrow">INVITATION ACCEPTED</span>
        <h1>You're all set.</h1>
        <p>
          Your SupportFlow account has been created successfully.
          You can now log in using your invited email address and password.
        </p>
        <div className="status-pill">
          <CheckCircle2 size={15} />
          Account created successfully
        </div>
      </section>
    );
  }

  return (
    <section className="welcome-card invitation-card">
      <span className="invitation-result-icon">
        <UserPlus size={30} />
      </span>

      <span className="eyebrow">JOIN YOUR ORGANIZATION</span>
      <h1>Accept invitation</h1>
      <p>Complete your details to activate your SupportFlow account.</p>

      <form className="invitation-form" onSubmit={handleSubmit}>
        <label className="invitation-field" htmlFor="invitation-name">
          <span><UserRound size={15} /> Full name</span>
          <input
            id="invitation-name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={100}
            autoComplete="name"
            required
          />
        </label>

        <label className="invitation-field" htmlFor="invitation-password">
          <span><LockKeyhole size={15} /> Password</span>
          <input
            id="invitation-password"
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
        </label>

        <label
          className="invitation-field"
          htmlFor="invitation-confirm-password"
        >
          <span><ShieldCheck size={15} /> Confirm password</span>
          <input
            id="invitation-confirm-password"
            type="password"
            placeholder="Enter your password again"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
        </label>

        {error && (
          <div className="form-message error-message invitation-form-error" role="alert">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <button type="submit" disabled={loading}>
          {loading ? (
            <><LoaderCircle size={17} className="spin" /> Creating account...</>
          ) : (
            <><MailCheck size={17} /> Accept invitation</>
          )}
        </button>
      </form>
    </section>
  );
}

export default InvitationAcceptanceForm;
