
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Ticket,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Inbox,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';

import api from '../services/api';
import AppLayout from '../components/AppLayout';

type Ticket = {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
};

type TicketResponse = {
  tickets: Ticket[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchTickets = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/tickets', {
          params: {
            page,
            limit: 10,
            ...(search.trim() && { search: search.trim() }),
            ...(status && { status }),
            ...(priority && { priority }),
            ...(category && { category }),
          },
        });

        const result = response.data.data as TicketResponse;

        if (active) {
          setTickets(result.tickets);
          setTotalPages(Math.max(result.pagination.totalPages, 1));
        }
      } catch {
        if (active) setError('Unable to load tickets. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTickets();

    return () => {
      active = false;
    };
  }, [page, search, status, priority, category]);

  const updateFilter = (
    setter: (value: string) => void,
    value: string,
  ) => {
    setter(value);
    setPage(1);
  };

  return (
    <AppLayout
      eyebrow="SUPPORT MANAGEMENT"
      title="Tickets"
      subtitle="Track and manage support requests."
    >
      <div className="page-toolbar">
        <span>Browse, search, and manage your tickets.</span>

        <Link className="primary-button" to="/tickets/new">
          <Plus size={17} />
          Create ticket
        </Link>
      </div>

      <section className="ticket-filters">
        <div className="ticket-search-wrapper">
          <Search size={17} />
          <input
            placeholder="Search ticket number or title..."
            value={search}
            onChange={(e) => updateFilter(setSearch, e.target.value)}
          />
        </div>

        <div className="filter-section-label">
          <SlidersHorizontal size={16} />
          <span>Filters</span>
        </div>

        <select value={status} onChange={(e) => updateFilter(setStatus, e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="waiting_for_requester">Waiting for Requester</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select value={priority} onChange={(e) => updateFilter(setPriority, e.target.value)}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select value={category} onChange={(e) => updateFilter(setCategory, e.target.value)}>
          <option value="">All categories</option>
          <option value="hardware">Hardware</option>
          <option value="software">Software</option>
          <option value="network">Network</option>
          <option value="access">Access</option>
          <option value="email">Email</option>
          <option value="other">Other</option>
        </select>
      </section>

      <section className="ticket-table-container">
        {loading ? (
          <p className="ticket-message icon-message">
            <LoaderCircle size={21} className="loading-icon" />
            Loading tickets...
          </p>
        ) : error ? (
          <p className="ticket-message error-text icon-message">
            <AlertCircle size={20} />
            {error}
          </p>
        ) : tickets.length === 0 ? (
          <p className="ticket-message icon-message">
            <Inbox size={24} />
            No tickets found.
          </p>
        ) : (
          <div className="ticket-table-scroll">
            <table className="ticket-table">
              <thead>
  <tr>
    <th>Ticket</th>
    <th>Title</th>
    <th>Category</th>
    <th>Priority</th>
    <th>Status</th>
    <th>Created</th>
  </tr>
</thead>

              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <Link to={`/tickets/${ticket.id}`} className="ticket-link">
                        {ticket.ticketNumber}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/tickets/${ticket.id}`} className="ticket-link">
                        {ticket.title}
                      </Link>
                    </td>
                    <td>{ticket.category}</td>
                    <td>
                      <span className={`priority-label ${ticket.priority}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`status-label ${ticket.status}`}>
                        {ticket.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td>{new Date(ticket.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="ticket-pagination">
        <span>Page {page} of {totalPages}</span>

        <div>
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <button
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </AppLayout>
  );
}

export default TicketsPage;
