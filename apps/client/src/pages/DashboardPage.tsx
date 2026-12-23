
import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Link } from 'react-router-dom';
interface DashboardSummary {
  totals: {
    total: number;
    unassigned: number;
    createdLast7Days: number;
  };
  byStatus: { _id: string; count: number }[];
  byPriority: { _id: string; count: number }[];
  byCategory: { _id: string; count: number }[];
}

function formatLabel(value: string) {
  return value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function DashboardPage() {
  const { session, logout } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const response = await api.get('/dashboard/summary');

        if (active) {
          setSummary(response.data.data as DashboardSummary);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            isAxiosError(err)
              ? err.response?.data?.error?.message ??
                err.response?.data?.message ??
                'Unable to load dashboard.'
              : 'An unexpected error occurred.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <main className="dashboard-loading">Loading dashboard...</main>;
  }

  if (error || !summary) {
    return (
      <main className="dashboard-loading">
        <p>{error || 'Dashboard data unavailable.'}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </main>
    );
  }

  const charts = [
    { title: 'Tickets by status', data: summary.byStatus },
    { title: 'Tickets by priority', data: summary.byPriority },
    { title: 'Tickets by category', data: summary.byCategory },
  ];

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <span className="brand-mark">S</span>
          <span>SupportFlow</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
<Link className="sidebar-link active" to="/dashboard">
  ▦ &nbsp; Dashboard
</Link>
<Link className="sidebar-link" to="/tickets">
  ▤ &nbsp; Tickets
</Link>
<Link className="sidebar-link" to="/notifications">
  ♧ &nbsp; Notifications
</Link>
{session?.user.role === 'admin' && (
  <Link className="sidebar-link" to="/invitations">
    ✉ &nbsp; Invitations
  </Link>
)}

        <div className="sidebar-bottom">
          <div className="sidebar-label">SIGNED IN AS</div>
          <strong>{session?.user.name}</strong>
          <span>{formatLabel(session?.user.role ?? '')}</span>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">OVERVIEW</span>
            <h1>Dashboard</h1>
            <p>{session?.organization.name}</p>
          </div>
          <div className="user-chip">
            <span>{session?.user.name.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{session?.user.name}</strong>
              <small>{formatLabel(session?.user.role ?? '')}</small>
            </div>
          </div>
        </header>

        <section className="metric-grid">
          <article className="metric-card">
            <span>Total tickets</span>
            <strong>{summary.totals.total}</strong>
            <small>Tickets visible to your account</small>
          </article>

          <article className="metric-card">
            <span>Unassigned tickets</span>
            <strong>{summary.totals.unassigned}</strong>
            <small>Currently without an assignee</small>
          </article>

          <article className="metric-card">
            <span>Created in last 7 days</span>
            <strong>{summary.totals.createdLast7Days}</strong>
            <small>Recent ticket activity</small>
          </article>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Ticket analytics</h2>
              <p>Breakdown of tickets in your workspace</p>
            </div>
            <span className="live-indicator">Live data</span>
          </div>

          <div className="chart-grid">
            {charts.map((chart) => (
              <article className="chart-card" key={chart.title}>
                <h3>{chart.title}</h3>

                {chart.data.length === 0 ? (
                  <div className="chart-empty">No ticket data available</div>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart
                      data={chart.data.map((item) => ({
                        name: formatLabel(item._id),
                        count: item.count,
                      }))}
                      margin={{ top: 12, right: 8, left: -18, bottom: 8 }}
                    >
                      <CartesianGrid
                        stroke="#2b3b52"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: '#aab8cc', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#aab8cc', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          background: '#182539',
                          border: '1px solid #3b4d68',
                          borderRadius: 8,
                          color: '#e8edf7',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="#5792f5"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default DashboardPage;
