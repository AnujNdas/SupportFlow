
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  AlignLeft,
  Tag,
  Flag,
  Plus,
  X,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import api from '../services/api';
import AppLayout from '../components/AppLayout';

function NewTicketPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('software');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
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
        err.response?.data?.message ||
          'Unable to create ticket. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout
      eyebrow="SUPPORT MANAGEMENT"
      title="Create ticket"
      subtitle="Describe the issue that needs attention."
    >
      <form className="ticket-form" onSubmit={handleSubmit}>
        <div className="form-section-heading">
          <FileText size={19} />
          <div>
            <h2>Issue details</h2>
            <p>Provide enough information to help resolve the issue.</p>
          </div>
        </div>

        <label>
          <span className="form-label">
            <FileText size={15} />
            Ticket title
          </span>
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
          <span className="form-label">
            <AlignLeft size={15} />
            Description
          </span>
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
            <span className="form-label">
              <Tag size={15} />
              Category
            </span>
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
            <span className="form-label">
              <Flag size={15} />
              Priority
            </span>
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

        {error && (
          <p className="error-text form-error">
            <AlertCircle size={17} />
            {error}
          </p>
        )}

        <div className="ticket-form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate('/tickets')}
          >
            <X size={16} />
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="loading-icon" />
                Creating...
              </>
            ) : (
              <>
                <Plus size={17} />
                Create ticket
              </>
            )}
          </button>
        </div>
      </form>
    </AppLayout>
  );
}

export default NewTicketPage;
