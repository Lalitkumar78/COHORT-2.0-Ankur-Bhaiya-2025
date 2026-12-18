import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './layout.scss';

const developerLinks = [
  { to: '/dashboard', label: 'Overview', end: true },
  { to: '/dashboard/repositories', label: 'Repositories' },
  { to: '/dashboard/reviews', label: 'Reviews' },
  { to: '/dashboard/notifications', label: 'Notifications' },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/repositories', label: 'Repositories' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/audit-logs', label: 'Audit Logs' },
];

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const links = isAdmin ? adminLinks : developerLinks;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">AI Code Review</div>
        <nav>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="sidebar-link">
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <span className="topbar-role">{isAdmin ? 'Admin' : 'Developer'} Dashboard</span>
          <div className="topbar-user">
            <span>{user?.name}</span>
            <button onClick={logout}>Logout</button>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
