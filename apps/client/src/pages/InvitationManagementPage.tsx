import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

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
  const { session, logout } = useAuth();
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

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <span className="brand-mark">S</span>
          <span>SupportFlow</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <a className="sidebar-link" href="/dashboard">▦ &nbsp; Dashboard</a>
        <a className="sidebar-link" href="/tickets">▤ &nbsp; Tickets</a>
        <div className="sidebar-link active">✉ &nbsp; Invitations</div>

        <div className="sidebar-bottom">
          <div className="sidebar-label">SIGNED IN AS</div>
          <strong>{session.user.name}</strong>
          <span>Admin</span>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">ORGANIZATION</span>
            <h1>Invitations</h1>
            <p>Manage your organization's team access.</p>
          </div>
        </header>

        <section className="dashboard-section">
          <article className="chart-card">
            <h3>Invite a team member</h3>
            <form onSubmit={sendInvitation} className="invitation-form">
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <select
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as 'employee' | 'agent')
                }
              >
                <option value="agent">Agent</option>
                <option value="employee">Employee</option>
              </select>
              <button className="primary-button" disabled={saving}>
                {saving ? 'Sending...' : 'Send invitation'}
              </button>
            </form>
{message && <p>{message}</p>}

{invitationUrl && (
  <div className="invitation-link">
    <p>Local development invitation link:</p>
    <a href={invitationUrl} target="_blank" rel="noreferrer">
      Open invitation
    </a>
    <button
      type="button"
      onClick={() => void navigator.clipboard.writeText(invitationUrl)}
    >
      Copy link
    </button>
  </div>
)}

{error && <p className="form-error">{error}</p>}
          </article>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Team invitations</h2>
              <p>Invitation history and current status.</p>
            </div>
            <button onClick={() => void loadInvitations()}>Refresh</button>
          </div>

          {loading ? (
            <p>Loading invitations...</p>
          ) : invitations.length === 0 ? (
            <article className="chart-card">No invitations yet.</article>
          ) : (
            <article className="chart-card">
              <div className="invitation-list">
                {invitations.map((invitation) => {
                  const status = invitation.isExpired
                    ? 'Expired'
                    : invitation.status;

                  return (
                    <div className="invitation-row" key={invitation.id}>
                      <div>
                        <strong>{invitation.email}</strong>
                        <p>
                          {invitation.role} · {status}
                        </p>
                        <small>
                          Expires: {new Date(invitation.expiresAt).toLocaleDateString()}
                        </small>
                      </div>

                      <div className="invitation-actions">
                        {(invitation.status === 'pending') && (
                          <>
                            <button onClick={() => void resendInvitation(invitation)}>
                              Resend
                            </button>
                            <button onClick={() => void revokeInvitation(invitation.id)}>
                              Revoke
                            </button>
                          </>
                        )}
                        {invitation.status !== 'pending' && (
                          <button onClick={() => void resendInvitation(invitation)}>
                            Invite again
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
      </main>
    </div>
  );
}

export default InvitationManagementPage;