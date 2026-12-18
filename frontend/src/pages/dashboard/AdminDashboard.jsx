import { useEffect, useState } from 'react';
import { adminService } from '../../services';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .analytics()
      .then(({ data }) => setAnalytics(data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading analytics…</p>;

  return (
    <div>
      <h1>Admin Overview</h1>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Platform Average Score</div>
          <div className="stat-value">{analytics?.averageScore ?? '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Top Repositories</div>
          <div className="stat-value">{analytics?.topRepositories?.length ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Developers</div>
          <div className="stat-value">{analytics?.topDevelopers?.length ?? 0}</div>
        </div>
      </div>

      {/* Chart.js visualizations (daily review volume, score trends) plug in here
          using analytics.dailyReviews — wired once real data is flowing. */}
    </div>
  );
}
