import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function NewTicketPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('software');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/tickets', {
        title,
        description,
        category,
        priority,
      });

      navigate('/tickets');
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Unable to create ticket. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SUPPORT MANAGEMENT</p>
          <h1>Create Ticket</h1>
          <p>Describe the issue that needs attention.</p>
        </div>
      </div>

      <form className="ticket-form" onSubmit={handleSubmit}>
        <label>
          Ticket title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={5}
            maxLength={150}
            required
            placeholder="Example: Laptop not connecting to Wi-Fi"
          />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={10}
            maxLength={5000}
            required
            rows={6}
            placeholder="Explain the issue and any steps already attempted..."
          />
        </label>

        <div className="ticket-form-row">
          <label>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="hardware">Hardware</option>
              <option value="software">Software</option>
              <option value="network">Network</option>
              <option value="access">Access</option>
              <option value="email">Email</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label>
            Priority
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
        </div>

        {error && <p className="error-text">{error}</p>}

        <div className="ticket-form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate('/tickets')}
          >
            Cancel
          </button>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Creating...' : 'Create ticket'}
          </button>
        </div>
      </form>
    </main>
  );
}

export default NewTicketPage;