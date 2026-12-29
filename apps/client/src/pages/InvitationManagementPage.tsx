
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  UserPlus,
  Mail,
  ShieldCheck,
  Users,
  RefreshCw,
  Send,
  Copy,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LoaderCircle,
  RotateCw,
  Ban,
  Inbox,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppLayout from '../components/AppLayout';

interface Invitation {
  id: string;
  email: string;
  role: 'employee' | 'agent';
  status: 'pending' | 'accepted' | 'revoked';
  isExpired: boolean;
  expiresAt: string;
  createdAt: string;
}

function InvitationManagementPage() {
  const { session } = useAuth();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'employee' | 'agent'>('agent');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [invitationUrl, setInvitationUrl] = useState('');

  const loadInvitations = useCallback(async () => {
    try {
      const response = await api.get('/invitations');
      setInvitations(response.data.data as Invitation[]);
      setError('');
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.error?.message ?? 'Unable to load invitations.'
          : 'An unexpected error occurred.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  if (session?.user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  async function sendInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    setInvitationUrl('');

    try {
      const response = await api.post('/invitations', { email, role });
      setInvitationUrl(response.data.data.invitationUrl ?? '');
      setMessage(
        response.data.data.resent
          ? 'Invitation resent successfully.'
          : 'Invitation sent successfully.',
      );
      setEmail('');
      await loadInvitations();
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.error?.message ?? 'Unable to send invitation.'
          : 'An unexpected error occurred.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function revokeInvitation(id: string) {
    try {
      await api.delete(`/invitations/${id}`);
      setMessage('Invitation revoked.');
      await loadInvitations();
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.error?.message ?? 'Unable to revoke invitation.'
          : 'An unexpected error occurred.',
      );
    }
  }

  async function resendInvitation(invitation: Invitation) {
    setEmail(invitation.email);
    setRole(invitation.role);
    setMessage('Email and role loaded. Submit the form to resend.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getStatusIcon(invitation: Invitation) {
    if (invitation.isExpired) return <Clock size={15} />;
    if (invitation.status === 'accepted') return <CheckCircle2 size={15} />;
    if (invitation.status === 'revoked') return <XCircle size={15} />;
    return <Mail size={15} />;
  }

  return (
    <AppLayout
      eyebrow="ORGANIZATION"
      title="Invitations"
      subtitle="Manage your organization's team access."
    >
      <section className="dashboard-section">
        <article className="chart-card">
          <h3 className="invitation-card-heading">
            <UserPlus size={19} />
            Invite a team member
          </h3>

          <form onSubmit={sendInvitation} className="invitation-form">
            <label className="invitation-field">
              <span><Mail size={14} /> Email address</span>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label className="invitation-field">
              <span><ShieldCheck size={14} /> Team role</span>
              <select
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as 'employee' | 'agent')
                }
              >
                <option value="agent">Agent</option>
                <option value="employee">Employee</option>
              </select>
            </label>

            <button className="primary-button invitation-submit" disabled={saving}>
              {saving ? (
                <><LoaderCircle size={16} className="spin" /> Sending...</>
              ) : (
                <><Send size={16} /> Send invitation</>
              )}
            </button>
          </form>

          {message && (
            <p className="invitation-feedback">
              <CheckCircle2 size={16} />
              {message}
            </p>
          )}

          {invitationUrl && (
            <div className="invitation-link">
              <p><ExternalLink size={15} /> Local development invitation link:</p>
              <a href={invitationUrl} target="_blank" rel="noreferrer">
                Open invitation <ExternalLink size={13} />
              </a>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(invitationUrl)}
              >
                <Copy size={14} /> Copy link
              </button>
            </div>
          )}

          {error && (
            <p className="form-error invitation-feedback">
              <AlertCircle size={16} />
              {error}
            </p>
          )}
        </article>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2 className="invitation-section-title">
              <Users size={20} />
              Team invitations
            </h2>
            <p>Invitation history and current status.</p>
          </div>

          <button
            onClick={() => void loadInvitations()}
            disabled={loading}
            className="invitation-refresh"
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        </div>

        {loading ? (
          <article className="chart-card invitation-empty">
            <LoaderCircle size={22} className="spin" />
            Loading invitations...
          </article>
        ) : invitations.length === 0 ? (
          <article className="chart-card invitation-empty">
            <Inbox size={32} />
            <strong>No invitations yet</strong>
            <span>Invite your first team member to get started.</span>
          </article>
        ) : (
          <article className="chart-card">
            <div className="invitation-list">
              {invitations.map((invitation) => {
                const status = invitation.isExpired
                  ? 'Expired'
                  : invitation.status;

                return (
                  <div className="invitation-row" key={invitation.id}>
                    <div className="invitation-person">
                      <span className="invitation-person-icon">
                        <Mail size={18} />
                      </span>

                      <div>
                        <strong>{invitation.email}</strong>
                        <p>
                          <span className="invitation-role">
                            {invitation.role}
                          </span>
                          <span className={`invitation-status status-${status.toLowerCase()}`}>
                            {getStatusIcon(invitation)}
                            {status}
                          </span>
                        </p>
                        <small>
                          <Clock size={12} />
                          Expires: {new Date(invitation.expiresAt).toLocaleDateString()}
                        </small>
                      </div>
                    </div>

                    <div className="invitation-actions">
                      {invitation.status === 'pending' ? (
                        <>
                          <button onClick={() => void resendInvitation(invitation)}>
                            <RotateCw size={14} /> Resend
                          </button>
                          <button
                            onClick={() => void revokeInvitation(invitation.id)}
                            className="invitation-revoke"
                          >
                            <Ban size={14} /> Revoke
                          </button>
                        </>
                      ) : (
                        <button onClick={() => void resendInvitation(invitation)}>
                          <UserPlus size={14} /> Invite again
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        )}
      </section>
    </AppLayout>
  );
}

export default InvitationManagementPage;
