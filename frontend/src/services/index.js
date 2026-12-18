import api from '../api/axiosInstance';

export const authService = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
  githubLoginUrl: () => `${import.meta.env.VITE_API_BASE_URL}/auth/github`,
};

export const repositoryService = {
  list: () => api.get('/repositories'),
  branches: (owner, repo) => api.get(`/repositories/${owner}/${repo}/branches`),
  pullRequests: (owner, repo, state = 'open') =>
    api.get(`/repositories/${owner}/${repo}/pulls`, { params: { state } }),
  pullRequestFiles: (owner, repo, number) =>
    api.get(`/repositories/${owner}/${repo}/pulls/${number}/files`),
  commitHistory: (owner, repo, number) =>
    api.get(`/repositories/${owner}/${repo}/pulls/${number}/commits`),
};

export const reviewService = {
  analyze: (payload) => api.post('/reviews/analyze', payload),
  get: (id) => api.get(`/reviews/${id}`),
  list: (params) => api.get('/reviews', { params }),
};

export const dashboardService = {
  stats: () => api.get('/dashboard/stats'),
  recentReviews: () => api.get('/dashboard/recent-reviews'),
  notifications: (params) => api.get('/dashboard/notifications', { params }),
  markNotificationRead: (id) => api.patch(`/dashboard/notifications/${id}/read`),
};

export const adminService = {
  listUsers: (params) => api.get('/admin/users', { params }),
  updateUserRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  toggleUserActive: (id) => api.patch(`/admin/users/${id}/toggle-active`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  listRepositories: (params) => api.get('/admin/repositories', { params }),
  listReviews: (params) => api.get('/admin/reviews', { params }),
  analytics: () => api.get('/admin/analytics'),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
};
