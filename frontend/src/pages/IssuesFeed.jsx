import { useEffect, useState } from 'react';
import { FiFilter, FiRefreshCw } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios.js';
import ComplaintCard from '../components/ComplaintCard.jsx';
import { CATEGORIES, STATUS_META, WARDS } from '../constants/civic.js';
import { useAuth } from '../context/authUtils.js';

export default function IssuesFeed() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [votingId, setVotingId] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');

  useEffect(() => {
    let active = true;
    async function loadComplaints() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (categoryFilter) params.category = categoryFilter;
        if (statusFilter) params.status = statusFilter;
        if (wardFilter) params.ward = wardFilter;

        const { data } = await api.get('/complaints', { params });
        if (active) {
          setComplaints(data.complaints || []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load issues feed.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadComplaints();
    return () => {
      active = false;
    };
  }, [categoryFilter, statusFilter, wardFilter]);

  async function handleMeToo(complaint) {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const userId = user?.id;
    const previousComplaints = complaints;
    const alreadyVoted = Boolean(
      userId &&
        Array.isArray(complaint.meTooUsers) &&
        complaint.meTooUsers.some((uid) => String(uid) === String(userId))
    );

    setError('');
    setVotingId(complaint._id);

    setComplaints((prev) =>
      prev.map((item) => {
        if (item._id !== complaint._id) return item;
        const currentUsers = Array.isArray(item.meTooUsers) ? item.meTooUsers : [];
        const nextUsers = alreadyVoted
          ? currentUsers.filter((uid) => String(uid) !== String(userId))
          : [...currentUsers, userId];
        return {
          ...item,
          meTooUsers: nextUsers,
          meTooCount: Math.max(0, (item.meTooCount || 0) + (alreadyVoted ? -1 : 1)),
        };
      })
    );

    try {
      const { data } = await api.post(`/complaints/${complaint._id}/me-too`);
      setComplaints((prev) =>
        prev.map((item) =>
          item._id === complaint._id ? { ...item, meTooCount: data.meTooCount } : item
        )
      );
    } catch (err) {
      setComplaints(previousComplaints);
      setError(getApiErrorMessage(err, 'Could not update Me too vote.'));
    } finally {
      setVotingId(null);
    }
  }

  function clearFilters() {
    setCategoryFilter('');
    setStatusFilter('');
    setWardFilter('');
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-civic-text">Civic Issues Feed</h1>
          <p className="text-sm text-civic-secondary mt-1">
            Browse reported issues across Mumbai wards and support affected locations
          </p>
        </div>

        {(categoryFilter || statusFilter || wardFilter) && (
          <button
            type="button"
            onClick={clearFilters}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-civic-border bg-civic-card text-civic-text hover:bg-slate-100 cursor-pointer"
          >
            <FiRefreshCw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      <section
        aria-label="Filter complaints"
        className="bg-civic-card border border-civic-border rounded-xl p-4 flex flex-wrap items-center gap-3"
      >
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-civic-secondary mr-1">
          <FiFilter className="w-3.5 h-3.5" />
          <span>Filters</span>
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
        >
          <option value="">All Statuses</option>
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by ward"
          value={wardFilter}
          onChange={(e) => setWardFilter(e.target.value)}
          className="text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
        >
          <option value="">All Wards</option>
          {WARDS.map((w) => (
            <option key={w.code} value={w.code}>
              Ward {w.code} — {w.name}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="rounded-lg border border-civic-border bg-civic-card px-4 py-3 text-sm text-civic-text">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-civic-card border border-civic-border rounded-xl p-8 text-center text-sm text-civic-secondary">
          Loading civic issues...
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-civic-card border border-civic-border rounded-xl p-8 text-center text-sm text-civic-secondary">
          No complaints match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {complaints.map((complaint) => (
            <ComplaintCard
              key={complaint._id}
              complaint={complaint}
              currentUserId={user?.id}
              onMeToo={handleMeToo}
              isVoting={votingId === complaint._id}
            />
          ))}
        </div>
      )}
    </main>
  );
}
