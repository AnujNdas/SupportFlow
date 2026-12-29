
import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import {
  Ticket,
  CircleAlert,
  CalendarDays,
  ChartColumn,
  Clock3,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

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
  const { session } = useAuth();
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
    return (
      <main className="dashboard-loading">
        <LoaderCircle size={24} className="loading-icon" />
        <p>Loading dashboard...</p>
      </main>
    );
  }

  if (error || !summary) {
    return (
      <main className="dashboard-loading">
        <AlertCircle size={28} />
        <p>{error || 'Dashboard data unavailable.'}</p>
        <button onClick={() => window.location.reload()}>
          <RefreshCw size={16} />
          Retry
        </button>
      </main>
    );
  }

  const charts = [
    {
      title: 'Tickets by status',
      data: summary.byStatus,
      icon: Clock3,
    },
    {
      title: 'Tickets by priority',
      data: summary.byPriority,
      icon: AlertCircle,
    },
    {
      title: 'Tickets by category',
      data: summary.byCategory,
      icon: ChartColumn,
    },
  ];

  const metrics = [
    {
      title: 'Total tickets',
      value: summary.totals.total,
      description: 'Tickets visible to your account',
      icon: Ticket,
      className: 'metric-icon-blue',
    },
    {
      title: 'Unassigned tickets',
      value: summary.totals.unassigned,
      description: 'Currently without an assignee',
      icon: CircleAlert,
      className: 'metric-icon-orange',
    },
    {
      title: 'Created in last 7 days',
      value: summary.totals.createdLast7Days,
      description: 'Recent ticket activity',
      icon: CalendarDays,
      className: 'metric-icon-cyan',
    },
  ];

  return (
    <AppLayout
      eyebrow="OVERVIEW"
      title="Dashboard"
      subtitle={session?.organization.name}
    >
      <section className="metric-grid">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <article className="metric-card" key={metric.title}>
              <div className="metric-card-top">
                <span>{metric.title}</span>
                <div className={`metric-icon ${metric.className}`}>
                  <Icon size={21} strokeWidth={1.8} />
                </div>
              </div>

              <strong>{metric.value}</strong>
              <small>{metric.description}</small>
            </article>
          );
        })}
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>
              <ChartColumn size={21} />
              Ticket analytics
            </h2>
            <p>Breakdown of tickets in your workspace</p>
          </div>

          <span className="live-indicator">
            <span className="live-dot" />
            Live data
          </span>
        </div>

        <div className="chart-grid">
          {charts.map((chart) => {
            const Icon = chart.icon;

            return (
              <article className="chart-card" key={chart.title}>
                <h3>
                  <Icon size={18} />
                  {chart.title}
                </h3>

                {chart.data.length === 0 ? (
                  <div className="chart-empty">
                    <CheckCircle2 size={24} />
                    <span>No ticket data available</span>
                  </div>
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
            );
          })}
        </div>
      </section>
    </AppLayout>
  );
}

export default DashboardPage;
