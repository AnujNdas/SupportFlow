
import { Navigate, Route, Routes } from 'react-router-dom';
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
    <main className="app-shell">
      <section className="welcome-card">
        <span className="eyebrow">IT SERVICE DESK</span>
        <h1>SupportFlow</h1>
        <p>Your centralized workspace for IT support requests.</p>
        <div className="status-pill">
          <span />
          Frontend initialized
        </div>
        <p>
          <a href={session ? '/dashboard' : '/login'}>
            {session ? 'Open dashboard' : 'Sign in'}
          </a>
        </p>
      </section>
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
