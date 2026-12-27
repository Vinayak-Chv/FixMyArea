import { FiMapPin, FiThumbsUp } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { STATUS_META } from '../constants/civic.js';

export default function ComplaintCard({ complaint, currentUserId, onMeToo, isVoting }) {
  const statusInfo = STATUS_META[complaint.status] || STATUS_META.open;
  const ticketShort = complaint._id ? complaint._id.slice(-6).toUpperCase() : '';
  const hasVoted = Boolean(
    currentUserId &&
      Array.isArray(complaint.meTooUsers) &&
      complaint.meTooUsers.some((uid) => String(uid) === String(currentUserId))
  );

  return (
    <article className="bg-civic-card border border-civic-border rounded-xl overflow-hidden shadow-xs flex flex-col">
      {complaint.photoUrl && (
        <img
          src={complaint.photoUrl}
          alt={complaint.category}
          className="w-full h-44 object-cover border-b border-civic-border"
        />
      )}

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {ticketShort && (
              <span className="text-[11px] font-mono text-civic-secondary">
                #{ticketShort}
              </span>
            )}
            <h2 className="text-base font-semibold text-civic-text leading-snug">
              {complaint.category}
            </h2>
          </div>

          <span
            style={{ backgroundColor: statusInfo.color }}
            className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.textClass}`}
          >
            {statusInfo.label}
          </span>
        </div>

        <p className="mt-1 text-xs font-medium text-civic-secondary">
          Ward {complaint.wardCode} — {complaint.wardName}
        </p>

        {complaint.description && (
          <p className="mt-2.5 text-sm text-civic-text line-clamp-3 flex-1">
            {complaint.description}
          </p>
        )}

        <div className="mt-4 pt-3 border-t border-civic-border flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isVoting}
            onClick={() => onMeToo(complaint)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer transition-colors disabled:opacity-60 ${
              hasVoted
                ? 'bg-civic-primary text-white border-civic-primary'
                : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
            }`}
          >
            <FiThumbsUp className="w-3.5 h-3.5" />
            <span>Me too ({complaint.meTooCount || 0})</span>
          </button>

          <Link
            to={`/?complaintId=${complaint._id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-civic-primary hover:underline"
          >
            <FiMapPin className="w-3.5 h-3.5" />
            <span>View on map</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
