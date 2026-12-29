
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import InvitationAcceptanceForm from './components/InvitationAcceptanceForm';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';
import TicketsPage from './pages/TicketsPage';
import DashboardPage from './pages/DashboardPage';
import NewTicketPage from './pages/NewTicketPage';
import InvitationManagementPage from './pages/InvitationManagementPage';
import RegisterPage from './pages/RegisterPage';
import NotificationsPage from './pages/NotificationsPage';
import TicketDetailsPage from './pages/TicketDetailsPage';

function HomePage() {
  const { session } = useAuth();

  return (
    <main className="landing-page">
      <nav className="landing-nav">
        <Link to="/" className="landing-logo">
          <span className="landing-logo-mark">S</span>
          SupportFlow
        </Link>

        <div className="landing-nav-links">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
        </div>

        <div className="landing-nav-actions">
          {session ? (
            <Link to="/dashboard" className="landing-button landing-button-primary">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="landing-login">
                Sign in
              </Link>
              <Link to="/register" className="landing-button landing-button-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-hero-content">
          <span className="landing-eyebrow">
            IT SERVICE DESK MANAGEMENT
          </span>

          <h1>
            IT support that keeps
            <span> work moving.</span>
          </h1>

          <p>
            Manage support requests, coordinate your team, and keep every
            issue moving toward resolution — all from one workspace.
          </p>

          <div className="landing-hero-actions">
            <Link
              to={session ? '/dashboard' : '/register'}
              className="landing-button landing-button-primary"
            >
              {session ? 'Go to Dashboard' : 'Create Your Workspace'}
            </Link>

            <Link
              to={session ? '/tickets' : '/login'}
              className="landing-button landing-button-secondary"
            >
              {session ? 'View Tickets' : 'Sign In'}
            </Link>
          </div>

          <div className="landing-trust-note">
            <span className="landing-status-dot" />
            A centralized workspace for your IT support team
          </div>
        </div>

        <div className="landing-preview">
          <div className="preview-window">
            <div className="preview-topbar">
              <div className="preview-dots">
                <span />
                <span />
                <span />
              </div>
              <span>SupportFlow Workspace</span>
            </div>

            <div className="preview-content">
              <div className="preview-heading">
                <div>
                  <small>WORKSPACE OVERVIEW</small>
                  <h3>Support Dashboard</h3>
                </div>
                <span className="preview-live">Live workspace</span>
              </div>

              <div className="preview-metrics">
                <div>
                  <small>Total Tickets</small>
                  <strong>Tickets</strong>
                  <span>Track requests</span>
                </div>
                <div>
                  <small>Assignments</small>
                  <strong>Team</strong>
                  <span>Coordinate work</span>
                </div>
                <div>
                  <small>Notifications</small>
                  <strong>Updates</strong>
                  <span>Stay informed</span>
                </div>
              </div>

              <div className="preview-ticket">
                <div className="preview-ticket-heading">
                  <strong>Recent support activity</strong>
                  <span>Ticket workflow</span>
                </div>

                <div className="preview-ticket-row">
                  <span className="preview-ticket-icon">01</span>
                  <div>
                    <strong>New support request</strong>
                    <small>Ticket created</small>
                  </div>
                  <span className="preview-tag preview-open">Open</span>
                </div>

                <div className="preview-ticket-row">
                  <span className="preview-ticket-icon">02</span>
                  <div>
                    <strong>Agent working on issue</strong>
                    <small>Ticket assigned</small>
                  </div>
                  <span className="preview-tag preview-progress">In Progress</span>
                </div>

                <div className="preview-ticket-row">
                  <span className="preview-ticket-icon">03</span>
                  <div>
                    <strong>Resolution recorded</strong>
                    <small>Ticket updated</small>
                  </div>
                  <span className="preview-tag preview-resolved">Resolved</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <span className="landing-eyebrow">WHAT YOU CAN DO</span>
          <h2>Everything your support workflow needs.</h2>
          <p>
            Bring requests, people, and updates together in one organized
            support environment.
          </p>
        </div>

        <div className="landing-feature-grid">
          <article className="landing-feature-card">
            <span className="feature-number">01</span>
            <h3>Ticket Management</h3>
            <p>
              Create, prioritize, assign, and track support requests
              throughout their lifecycle.
            </p>
          </article>

          <article className="landing-feature-card">
            <span className="feature-number">02</span>
            <h3>Team Collaboration</h3>
            <p>
              Keep employees, agents, and administrators connected
              through comments and ticket activity.
            </p>
          </article>

          <article className="landing-feature-card">
            <span className="feature-number">03</span>
            <h3>Real-time Notifications</h3>
            <p>
              Stay informed about assignments, comments, and important
              ticket status changes.
            </p>
          </article>

          <article className="landing-feature-card">
            <span className="feature-number">04</span>
            <h3>Organization Control</h3>
            <p>
              Manage organization membership, invitations, and
              role-based access from one place.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-workflow" id="workflow">
        <div className="landing-section-heading">
          <span className="landing-eyebrow">A CLEARER WORKFLOW</span>
          <h2>From request to resolution.</h2>
          <p>A structured process keeps every support request moving.</p>
        </div>

        <div className="landing-workflow-steps">
          <div>
            <span>01</span>
            <h3>Request</h3>
            <p>An employee creates a support ticket.</p>
          </div>
          <div>
            <span>02</span>
            <h3>Assign</h3>
            <p>An administrator assigns the request to an agent.</p>
          </div>
          <div>
            <span>03</span>
            <h3>Resolve</h3>
            <p>The agent works on the issue and updates its status.</p>
          </div>
          <div>
            <span>04</span>
            <h3>Track</h3>
            <p>Comments, activity, and notifications keep everyone informed.</p>
          </div>
        </div>
      </section>

      <section className="landing-cta">
        <span className="landing-eyebrow">GET STARTED</span>
        <h2>Bring your support workflow together.</h2>
        <p>Create an organization workspace and start managing support requests.</p>
        <Link
          to={session ? '/dashboard' : '/register'}
          className="landing-button landing-button-primary"
        >
          {session ? 'Open Your Workspace' : 'Create Your Workspace'}
        </Link>
      </section>

      <footer className="landing-footer">
        <Link to="/" className="landing-logo">
          <span className="landing-logo-mark">S</span>
          SupportFlow
        </Link>
        <span>IT support, organized.</span>
      </footer>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="app-shell">
      <section className="welcome-card">
        <h1>Page not found</h1>
        <p>The page you're looking for doesn't exist.</p>
      </section>
    </main>
  );
}

function App() {
  const { loading, session } = useAuth();

  if (loading) {
    return <main className="app-shell">Loading workspace...</main>;
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
  path="/register"
  element={session ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
/>
      <Route
        path="/accept-invitation"
        element={
          <main className="app-shell">
            <InvitationAcceptanceForm />
          </main>
        }
      />
      <Route
  path="/dashboard"
  element={
    session ? <DashboardPage /> : <Navigate to="/login" replace />
  }
/>
<Route
  path="/invitations"
  element={
    session?.user.role === 'admin' ? (
      <InvitationManagementPage />
    ) : (
      <Navigate to="/dashboard" replace />
    )
  }
/>
<Route
  path="/tickets"
  element={session ? <TicketsPage /> : <Navigate to="/login" replace />}
/>

<Route
  path="/tickets/new"
  element={session ? <NewTicketPage /> : <Navigate to="/login" replace />}
/>
<Route
  path="/tickets/:ticketId"
  element={session ? <TicketDetailsPage /> : <Navigate to="/login" replace />}
/>

<Route
  path="/notifications"
  element={
    session ? <NotificationsPage /> : <Navigate to="/login" replace />
  }
/>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
