
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  Bell,
  CheckCheck,
  Clock,
  RefreshCw,
  Ticket,
  AlertCircle,
  LoaderCircle,
  Inbox,
} from 'lucide-react';
import { io } from 'socket.io-client';
import AppLayout from '../components/AppLayout';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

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
  const { session } = useAuth();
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
    <AppLayout
      eyebrow="WORKSPACE"
      title="Notifications"
      subtitle={`${unreadCount} unread notifications`}
    >
      <div className="page-toolbar">
        <span className="notification-toolbar-label">
          <Bell size={16} />
          Stay updated on ticket assignments and activity.
        </span>

        <button
          className="notification-refresh-button"
          onClick={() => void loadNotifications()}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="form-error notification-error">
          <AlertCircle size={16} />
          {error}
        </p>
      )}

      <section className="dashboard-section">
        {loading ? (
          <article className="chart-card notification-empty">
            <LoaderCircle size={22} className="spin" />
            <span>Loading notifications...</span>
          </article>
        ) : notifications.length === 0 ? (
          <article className="chart-card notification-empty">
            <Inbox size={34} />
            <strong>You're all caught up</strong>
            <span>No notifications yet.</span>
          </article>
        ) : (
          <article className="chart-card notification-list">
            {notifications.map((notification) => (
              <button
                className={`notification-row ${notification.isRead ? 'read' : 'unread'}`}
                key={notification._id}
                onClick={() => void markAsRead(notification)}
              >
                <span className="notification-icon">
                  {notification.isRead ? (
                    <CheckCheck size={19} />
                  ) : (
                    <Bell size={19} />
                  )}
                </span>

                <span className="notification-content">
                  <strong>{notification.title}</strong>
                  <span>{notification.message}</span>
                  <small>
                    <Clock size={12} />
                    {new Date(notification.createdAt).toLocaleString()}
                  </small>
                </span>

                <span className="notification-row-end">
                  {!notification.isRead && (
                    <span className="notification-unread-label">New</span>
                  )}
                  <Ticket size={17} className="notification-ticket-icon" />
                </span>
              </button>
            ))}
          </article>
        )}
      </section>
    </AppLayout>
  );
}

export default NotificationsPage;
