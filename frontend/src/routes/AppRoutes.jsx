import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../components/layout/DashboardLayout';

import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import OAuthCallback from '../pages/auth/OAuthCallback';

import DeveloperDashboard from '../pages/dashboard/DeveloperDashboard';
import AdminDashboard from '../pages/dashboard/AdminDashboard';

import Forbidden from '../pages/Forbidden';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/oauth/callback" element={<OAuthCallback />} />
      <Route path="/forbidden" element={<Forbidden />} />

      {/* Developer */}
      <Route element={<ProtectedRoute roles={['developer', 'admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DeveloperDashboard />} />
          {/* /dashboard/repositories, /dashboard/reviews, /dashboard/notifications
              plug in here as they're built out */}
        </Route>
      </Route>

      {/* Admin only */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          {/* /admin/users, /admin/repositories, /admin/reviews,
              /admin/analytics, /admin/audit-logs plug in here */}
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
