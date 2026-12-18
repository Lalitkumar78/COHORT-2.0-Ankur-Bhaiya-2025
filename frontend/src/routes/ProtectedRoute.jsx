import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Wraps private routes. If `roles` is provided, restricts access to those
 * roles (e.g. <ProtectedRoute roles={['admin']} />) and redirects everyone
 * else to a 403 page.
 */
export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return null; // could render a spinner/skeleton here

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
}
