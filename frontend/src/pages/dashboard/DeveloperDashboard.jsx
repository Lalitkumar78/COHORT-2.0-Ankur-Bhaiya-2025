import { useEffect, useState } from 'react';
import { dashboardService } from '../../services';

export default function DeveloperDashboard() {
  const [stats, setStats] = useState(null);
  const [recentReviews, setRecentReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardService.stats(), dashboardService.recentReviews()])
      .then(([statsRes, reviewsRes]) => {
        setStats(statsRes.data.data.stats);
        setRecentReviews(reviewsRes.data.data.reviews);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading dashboard…</p>;

  return (
    <div>
      <h1>Overview</h1>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Average Code Score</div>
          <div className="stat-value">{stats?.averageScore ?? '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Reviews</div>
          <div className="stat-value">{stats?.totalReviews ?? 0}</div>
        </div>
      </div>

      <h2>Recent Reviews</h2>
      {recentReviews.length === 0 ? (
        <p>No reviews yet. Connect a repository to get started.</p>
      ) : (
        <ul>
          {recentReviews.map((r) => (
            <li key={r._id}>
              {r.pullRequestTitle || `PR #${r.pullRequestNumber}`} — {r.status} — score:{' '}
              {r.codeScore ?? 'pending'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
