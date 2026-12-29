
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Tag,
  Flag,
  CircleDot,
  UserRound,
  RefreshCw,
  UserPlus,
  MessageSquare,
  Send,
  Activity,
  Clock,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/AppLayout';

type Ticket = {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdBy: string;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
};

type Comment = {
  id: string;
  authorId: string | null;
  author: {
    id: string;
    name: string;
  } | null;
  body: string;
  createdAt: string;
};
type Activity = {
  id: string;
  actorId: string;
  type: string;
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
};

const transitions: Record<string, string[]> = {
  open: ['in_progress'],
  in_progress: ['waiting_for_requester', 'resolved'],
  waiting_for_requester: ['in_progress', 'resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

function TicketDetailsPage() {
  const { ticketId } = useParams();
  const { session } = useAuth();
  const isAdmin = session?.user.role === 'admin';

  const [agents, setAgents] = useState<{ id: string; name: string }[]>([]);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [comment, setComment] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadTicketData = async () => {
    if (!ticketId) return;

    setLoading(true);
    setError('');

    try {
      const [ticketRes, commentsRes, activityRes] = await Promise.all([
        api.get(`/tickets/${ticketId}`),
        api.get(`/tickets/${ticketId}/comments`),
        api.get(`/tickets/${ticketId}/activity`),
      ]);

      setTicket(ticketRes.data.data.ticket);
      setComments(commentsRes.data.data.comments);
      setActivities(activityRes.data.data.activities);
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Unable to load ticket details.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTicketData();
  }, [ticketId]);

  useEffect(() => {
    if (!isAdmin) return;

    api.get('/users/agents')
      .then((res) => setAgents(res.data.data))
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load agents.');
      });
  }, [isAdmin]);

  const handleAssignment = async () => {
    if (!ticketId || !isAdmin) return;

    setAssignmentSaving(true);
    setError('');

    try {
      await api.patch(`/tickets/${ticketId}/assignment`, {
        assignedTo: selectedAgent || null,
      });

      setSelectedAgent('');
      await loadTicketData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to update assignment.');
    } finally {
      setAssignmentSaving(false);
    }
  };

  const handleComment = async (e: FormEvent) => {
    e.preventDefault();

    if (!ticketId || !comment.trim()) return;

    setSaving(true);
    setError('');

    try {
      await api.post(`/tickets/${ticketId}/comments`, {
        body: comment.trim(),
      });

      setComment('');
      await loadTicketData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to add comment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!ticketId || !newStatus) return;

    setSaving(true);
    setError('');

    try {
      await api.patch(`/tickets/${ticketId}/status`, {
        status: newStatus,
      });

      setNewStatus('');
      await loadTicketData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to update status.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        eyebrow="SUPPORT MANAGEMENT"
        title="Ticket details"
        subtitle="Loading ticket information..."
      >
        <div className="detail-state">
          <LoaderCircle size={24} className="loading-icon" />
          <span>Loading ticket...</span>
        </div>
      </AppLayout>
    );
  }

  if (!ticket) {
    return (
      <AppLayout
        eyebrow="SUPPORT MANAGEMENT"
        title="Ticket not found"
        subtitle="The requested ticket could not be loaded."
      >
        <div className="detail-state error-text">
          <AlertCircle size={23} />
          <p>{error || 'Ticket not found.'}</p>
          <Link to="/tickets">Back to tickets</Link>
        </div>
      </AppLayout>
    );
  }

  const availableTransitions = transitions[ticket.status] || [];

  return (
    <AppLayout
      eyebrow={ticket.ticketNumber}
      title={ticket.title}
      subtitle={`Created ${new Date(ticket.createdAt).toLocaleString()}`}
    >
      <div className="detail-back">
        <Link to="/tickets">
          <ArrowLeft size={16} />
          Back to tickets
        </Link>
      </div>

      {error && (
        <p className="error-text detail-error">
          <AlertCircle size={17} />
          {error}
        </p>
      )}

      <div className="ticket-details-grid">
        <section className="detail-card">
          <h3>
            <FileText size={19} />
            Ticket information
          </h3>

          <p className="detail-description">{ticket.description}</p>

          <div className="detail-fields">
            <div>
              <span><Tag size={14} /> Category</span>
              <strong>{ticket.category}</strong>
            </div>

            <div>
              <span><Flag size={14} /> Priority</span>
              <strong className={`priority-label ${ticket.priority}`}>
                {ticket.priority}
              </strong>
            </div>

            <div>
              <span><CircleDot size={14} /> Status</span>
              <strong className={`status-label ${ticket.status}`}>
                {ticket.status.replaceAll('_', ' ')}
              </strong>
            </div>

            <div>
              <span><UserRound size={14} /> Assigned to</span>
              <strong>
                {agents.find((agent) => agent.id === ticket.assignedTo)?.name ||
                  (ticket.assignedTo ? 'Assigned agent' : 'Unassigned')}
              </strong>
            </div>
          </div>

          {availableTransitions.length > 0 && (
            <div className="status-update">
              <h3>
                <RefreshCw size={17} />
                Update status
              </h3>

              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <option value="">Select new status</option>
                {availableTransitions.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>

              <button
                className="primary-button"
                disabled={!newStatus || saving}
                onClick={handleStatusUpdate}
              >
                {saving ? <LoaderCircle size={16} className="loading-icon" /> : <CheckCircle2 size={16} />}
                {saving ? 'Updating...' : 'Update status'}
              </button>
            </div>
          )}

          {isAdmin && (
            <div className="status-update">
              <h3>
                <UserPlus size={17} />
                Assign ticket
              </h3>

              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
              >
                <option value="">Unassign ticket</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>

              <button
                className="primary-button"
                disabled={assignmentSaving}
                onClick={handleAssignment}
              >
                {assignmentSaving ? <LoaderCircle size={16} className="loading-icon" /> : <UserPlus size={16} />}
                {assignmentSaving ? 'Saving...' : 'Save assignment'}
              </button>
            </div>
          )}
        </section>

        <section className="detail-card">
          <h3>
            <MessageSquare size={19} />
            Comments ({comments.length})
          </h3>

          <form className="comment-form" onSubmit={handleComment}>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment..."
              maxLength={5000}
              required
            />

            <button
              className="primary-button"
              type="submit"
              disabled={saving || !comment.trim()}
            >
              {saving ? <LoaderCircle size={16} className="loading-icon" /> : <Send size={16} />}
              {saving ? 'Sending...' : 'Add comment'}
            </button>
          </form>

          <div className="comment-list">
            {comments.length === 0 ? (
              <div className="detail-empty">
                <MessageSquare size={22} />
                <p>No comments yet.</p>
              </div>
            ) : (
              comments.map((item) => (
                <article className="comment-item" key={item.id}>
                  <div>
                    <strong>{item.author?.name ?? 'Unknown user'}</strong>
                    <span>
                      <Clock size={13} />
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p>{item.body}</p>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="detail-card activity-card">
          <h3>
            <Activity size={19} />
            Activity history
          </h3>

          {activities.length === 0 ? (
            <div className="detail-empty">
              <Activity size={22} />
              <p>No activity recorded.</p>
            </div>
          ) : (
            <div className="activity-list">
              {activities.map((item) => (
                <article className="activity-item" key={item.id}>
                  <strong>{item.type.replaceAll('_', ' ')}</strong>
                  {item.previousValue && <p>From: {item.previousValue}</p>}
                  {item.newValue && <p>To: {item.newValue}</p>}
                  <span>
                    <Clock size={13} />
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default TicketDetailsPage;
