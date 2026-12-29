
import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  Bell,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AppLayoutProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function AppLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: AppLayoutProps) {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const role = session?.user.role ?? '';

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `sidebar-link${isActive ? ' active' : ''}`;

  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'menu-open' : ''}`}>
        <div className="dashboard-brand">
          <span className="brand-mark">S</span>
          <span>SupportFlow</span>

          <button
            className="mobile-menu-button"
            type="button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-navigation">
          <NavLink to="/dashboard" className={navClass} onClick={() => setMenuOpen(false)}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/tickets" className={navClass} onClick={() => setMenuOpen(false)}>
            <Ticket size={18} />
            <span>Tickets</span>
          </NavLink>

          <NavLink to="/notifications" className={navClass} onClick={() => setMenuOpen(false)}>
            <Bell size={18} />
            <span>Notifications</span>
          </NavLink>

          {role === 'admin' && (
            <NavLink to="/invitations" className={navClass} onClick={() => setMenuOpen(false)}>
              <Users size={18} />
              <span>Invitations</span>
            </NavLink>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">SIGNED IN AS</div>
          <strong>{session?.user.name}</strong>
          <span>{role.charAt(0).toUpperCase() + role.slice(1)}</span>

          <button onClick={logout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-page-heading">
            <span className="eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <div className="app-user-chip">
            <span>{session?.user.name.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{session?.user.name}</strong>
              <small>{role}</small>
            </div>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

export default AppLayout;
