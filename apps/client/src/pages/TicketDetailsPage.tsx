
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
  CalendarDays,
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

function formatStatus(value: string) {
  return value.replaceAll('_', ' ');
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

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

  const assignedAgent =
    agents.find((agent) => agent.id === ticket.assignedTo)?.name ||
    (ticket.assignedTo ? 'Assigned agent' : 'Unassigned');

  return (
    <AppLayout
      eyebrow="SUPPORT MANAGEMENT"
      title="Ticket details"
      subtitle="Review ticket information and manage the conversation."
    >
      <div className="ticket-detail-page">

        <Link to="/tickets" className="ticket-detail-back">
          <ArrowLeft size={16} />
          Back to tickets
        </Link>

        {error && (
          <div className="ticket-detail-error">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        <section className="ticket-detail-header">
          <div className="ticket-detail-heading">
            <div className="ticket-detail-number">
              <span>{ticket.ticketNumber}</span>
              <span className={`priority-label ${ticket.priority}`}>
                {ticket.priority}
              </span>
            </div>

            <h2>{ticket.title}</h2>

            <div className="ticket-detail-meta">
              <span className={`status-label ${ticket.status}`}>
                {formatStatus(ticket.status)}
              </span>
              <span className="ticket-meta-item">
                <Tag size={14} />
                {ticket.category}
              </span>
              <span className="ticket-meta-item">
                <CalendarDays size={14} />
                {formatDate(ticket.createdAt)}
              </span>
            </div>
          </div>
        </section>

        <div className="ticket-detail-layout">

          <main className="ticket-detail-main">

            <section className="ticket-detail-panel description-panel">
              <div className="ticket-panel-heading">
                <FileText size={19} />
                <h3>Ticket description</h3>
              </div>

              <p className="ticket-description-text">
                {ticket.description}
              </p>
            </section>

            <section className="ticket-detail-panel conversation-panel">
              <div className="ticket-panel-heading conversation-heading">
                <div>
                  <MessageSquare size={19} />
                  <h3>Conversation</h3>
                </div>
                <span>{comments.length} comments</span>
              </div>

              <form className="ticket-comment-composer" onSubmit={handleComment}>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write a comment or share an update..."
                  maxLength={5000}
                  required
                />

                <div className="comment-composer-footer">
                  <span>Maximum 5,000 characters</span>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={saving || !comment.trim()}
                  >
                    {saving
                      ? <LoaderCircle size={16} className="loading-icon" />
                      : <Send size={16} />}
                    {saving ? 'Sending...' : 'Send comment'}
                  </button>
                </div>
              </form>

              <div className="ticket-conversation-list">
                {comments.length === 0 ? (
                  <div className="detail-empty">
                    <MessageSquare size={23} />
                    <p>No comments yet. Start the conversation.</p>
                  </div>
                ) : (
                  comments.map((item) => (
                    <article className="ticket-conversation-item" key={item.id}>
                      <div className="conversation-avatar">
                        {(item.author?.name ?? 'U').charAt(0).toUpperCase()}
                      </div>

                      <div className="conversation-message">
                        <div className="conversation-message-header">
                          <strong>
                            {item.author?.name ?? 'Unknown user'}
                          </strong>
                          <span>
                            <Clock size={13} />
                            {formatDate(item.createdAt)}
                          </span>
                        </div>

                        <p>{item.body}</p>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>

            <section className="ticket-detail-panel ticket-activity-panel">
              <div className="ticket-panel-heading">
                <Activity size={19} />
                <h3>Activity history</h3>
              </div>

              {activities.length === 0 ? (
                <div className="detail-empty">
                  <Activity size={23} />
                  <p>No activity recorded.</p>
                </div>
              ) : (
                <div className="ticket-timeline">
                  {activities.map((item) => (
                    <article className="ticket-timeline-item" key={item.id}>
                      <div className="timeline-marker" />

                      <div className="timeline-content">
                        <strong>{formatStatus(item.type)}</strong>

                        {item.previousValue && (
                          <p>From: {formatStatus(item.previousValue)}</p>
                        )}

                        {item.newValue && (
                          <p>To: {formatStatus(item.newValue)}</p>
                        )}

                        <span>
                          <Clock size={13} />
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </main>

          <aside className="ticket-detail-sidebar">

            <section className="ticket-detail-panel ticket-properties-panel">
              <div className="ticket-panel-heading">
                <CircleDot size={19} />
                <h3>Ticket properties</h3>
              </div>

              <div className="ticket-property">
                <span><Flag size={15} /> Priority</span>
                <strong className={`priority-label ${ticket.priority}`}>
                  {ticket.priority}
                </strong>
              </div>

              <div className="ticket-property">
                <span><CircleDot size={15} /> Status</span>
                <strong className={`status-label ${ticket.status}`}>
                  {formatStatus(ticket.status)}
                </strong>
              </div>

              <div className="ticket-property">
                <span><UserRound size={15} /> Assigned to</span>
                <strong>{assignedAgent}</strong>
              </div>

              <div className="ticket-property">
                <span><CalendarDays size={15} /> Last updated</span>
                <strong>{formatDate(ticket.updatedAt)}</strong>
              </div>
            </section>

            {availableTransitions.length > 0 && (
              <section className="ticket-detail-panel ticket-action-panel">
                <div className="ticket-panel-heading">
                  <RefreshCw size={19} />
                  <h3>Update status</h3>
                </div>

                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  <option value="">Select new status</option>
                  {availableTransitions.map((status) => (
                    <option key={status} value={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>

                <button
                  className="primary-button"
                  disabled={!newStatus || saving}
                  onClick={handleStatusUpdate}
                >
                  {saving
                    ? <LoaderCircle size={16} className="loading-icon" />
                    : <CheckCircle2 size={16} />}
                  {saving ? 'Updating...' : 'Update status'}
                </button>
              </section>
            )}

            {isAdmin && (
              <section className="ticket-detail-panel ticket-action-panel">
                <div className="ticket-panel-heading">
                  <UserPlus size={19} />
                  <h3>Assignment</h3>
                </div>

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
                  {assignmentSaving
                    ? <LoaderCircle size={16} className="loading-icon" />
                    : <UserPlus size={16} />}
                  {assignmentSaving ? 'Saving...' : 'Save assignment'}
                </button>
              </section>
            )}
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}

export default TicketDetailsPage;
