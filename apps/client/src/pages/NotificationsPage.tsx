import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface Notification {
  _id: string;
  ticketId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

function NotificationsPage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      const response = await api.get('/notifications?page=1&limit=50');
      const data = response.data.data;

      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setError('');
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.error?.message ?? 'Unable to load notifications.'
          : 'An unexpected error occurred.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!session?.token) return;

    const socketUrl = import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
    const socket = io(socketUrl, {
      auth: { token: session.token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', () => {
      void loadNotifications();
    });

    return () => {
      socket.disconnect();
    };
  }, [session?.token, loadNotifications]);

  async function markAsRead(notification: Notification) {
    try {
      if (!notification.isRead) {
        await api.patch(`/notifications/${notification._id}/read`);
      }

      navigate(`/tickets/${notification.ticketId}`);
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.error?.message ?? 'Unable to open notification.'
          : 'An unexpected error occurred.',
      );
    }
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
        {session?.user.role === 'admin' && (
          <a className="sidebar-link" href="/invitations">✉ &nbsp; Invitations</a>
        )}
        <div className="sidebar-link active">♧ &nbsp; Notifications</div>

        <div className="sidebar-bottom">
          <div className="sidebar-label">SIGNED IN AS</div>
          <strong>{session?.user.name}</strong>
          <span>{session?.user.role}</span>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">WORKSPACE</span>
            <h1>Notifications</h1>
            <p>{unreadCount} unread notifications</p>
          </div>
          <button onClick={() => void loadNotifications()}>Refresh</button>
        </header>

        {error && <p className="form-error">{error}</p>}

        <section className="dashboard-section">
          {loading ? (
            <p>Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <article className="chart-card">You're all caught up. No notifications yet.</article>
          ) : (
            <article className="chart-card notification-list">
              {notifications.map((notification) => (
                <button
                  className={`notification-row ${notification.isRead ? 'read' : 'unread'}`}
                  key={notification._id}
                  onClick={() => void markAsRead(notification)}
                >
                  <span className="notification-indicator" />
                  <span className="notification-content">
                    <strong>{notification.title}</strong>
                    <span>{notification.message}</span>
                    <small>
                      {new Date(notification.createdAt).toLocaleString()}
                    </small>
                  </span>
                  {!notification.isRead && (
                    <span className="notification-unread-label">New</span>
                  )}
                </button>
              ))}
            </article>
          )}
        </section>
      </main>
    </div>
  );
}

export default NotificationsPage;