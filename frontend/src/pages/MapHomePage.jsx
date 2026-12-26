import { useEffect, useMemo, useState } from 'react';
import {
  FiLayers,
  FiLogIn,
  FiMapPin,
  FiPlus,
  FiThumbsUp,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { CircleMarker, GeoJSON, MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios.js';
import { getRoleHomePath, useAuth } from '../context/authUtils.js';

const MUMBAI_CENTER = [19.0176, 72.8562];

const CATEGORIES = [
  'Pothole / road damage',
  'Garbage / waste',
  'Waterlogging / drainage',
  'Streetlight outage',
  'Water supply / leakage',
  'Broken footpath / encroachment',
  'Fallen tree / debris',
  'Stray / injured animal',
];

const STATUS_META = {
  open: { label: 'Open', color: '#F59E0B', textClass: 'text-slate-900' },
  in_progress: { label: 'In Progress', color: '#3B82F6', textClass: 'text-white' },
  awaiting_confirmation: {
    label: 'Awaiting Confirmation',
    color: '#8B5CF6',
    textClass: 'text-white',
  },
  escalated: { label: 'Escalated', color: '#DC2626', textClass: 'text-white' },
  closed: { label: 'Closed', color: '#16A34A', textClass: 'text-white' },
};

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

function getWardLabel(properties = {}) {
  const name =
    properties.wardName ||
    properties.WARD_NAME ||
    properties.NAME ||
    properties.name ||
    properties.ward ||
    properties.WARD ||
    'Mumbai Ward';
  const code =
    properties.wardCode ||
    properties.WARD_CODE ||
    properties.CODE ||
    properties.code ||
    '';
  return code ? `Ward ${code} — ${name}` : String(name);
}

export default function MapHomePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [center, setCenter] = useState(MUMBAI_CENTER);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showWards, setShowWards] = useState(false);
  const [wardsGeoJson, setWardsGeoJson] = useState(null);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [votingId, setVotingId] = useState(null);
  const [toast, setToast] = useState('');

  function showToast(message) {
    setToast(message);
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => setToast(''), 2800);
  }

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        setCenter(MUMBAI_CENTER);
      },
      { timeout: 6000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchComplaints() {
      setLoading(true);
      try {
        const params = {};
        if (categoryFilter) params.category = categoryFilter;
        if (statusFilter) params.status = statusFilter;
        const { data } = await api.get('/complaints', { params });
        if (active) {
          setComplaints(data.complaints || []);
        }
      } catch (err) {
        if (active) {
          showToast(getApiErrorMessage(err, 'Failed to load complaints'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchComplaints();
    return () => {
      active = false;
    };
  }, [categoryFilter, statusFilter]);

  useEffect(() => {
    if (!showWards || wardsGeoJson) return;
    let active = true;
    fetch('/data/wards_mumbai.json')
      .then((res) => {
        if (!res.ok) throw new Error('Ward boundaries file not found');
        return res.json();
      })
      .then((data) => {
        if (active) setWardsGeoJson(data);
      })
      .catch(() => {
        if (active) {
          showToast('Ward boundaries (/data/wards_mumbai.json) unavailable');
          setShowWards(false);
        }
      });
    return () => {
      active = false;
    };
  }, [showWards, wardsGeoJson]);

  const activeSelected = useMemo(() => {
    if (!selectedComplaint) return null;
    return complaints.find((c) => c._id === selectedComplaint._id) || selectedComplaint;
  }, [complaints, selectedComplaint]);

  async function handleMeToo(complaint) {
    if (!isAuthenticated) {
      showToast('Please sign in to vote Me too');
      navigate('/login');
      return;
    }

    setVotingId(complaint._id);
    try {
      const { data } = await api.post(`/complaints/${complaint._id}/me-too`);
      setComplaints((prev) =>
        prev.map((item) =>
          item._id === complaint._id
            ? {
                ...item,
                meTooCount: data.meTooCount,
                meTooUsers: data.voted
                  ? [...(item.meTooUsers || []), user.id]
                  : (item.meTooUsers || []).filter((uid) => uid !== user.id),
              }
            : item
        )
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update Me too vote'));
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-civic-bg text-civic-text overflow-hidden">
      <header className="bg-civic-card border-b border-civic-border px-3 sm:px-5 py-2.5 z-20 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-bold text-base sm:text-lg text-civic-text"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-civic-primary text-white">
              <FiMapPin className="w-4 h-4" />
            </span>
            <span>FixMyArea</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs sm:text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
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
              className="text-xs sm:text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowWards((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                showWards
                  ? 'bg-civic-primary text-white border-civic-primary'
                  : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
              }`}
            >
              <FiLayers className="w-4 h-4" />
              <span>Wards</span>
            </button>

            {isAuthenticated ? (
              <Link
                to={getRoleHomePath(user?.role)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border border-civic-border bg-civic-bg text-civic-text hover:bg-slate-100"
              >
                <FiUser className="w-4 h-4 text-civic-primary" />
                <span className="hidden sm:inline">{user?.name}</span>
                <span className="sm:hidden">Account</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white transition-colors"
              >
                <FiLogIn className="w-4 h-4" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="relative flex-1 min-h-0">
        <MapContainer
          center={center}
          zoom={12}
          className="h-full w-full z-0"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapCenterUpdater center={center} />

          {showWards && wardsGeoJson && (
            <GeoJSON
              data={wardsGeoJson}
              style={{
                color: '#1D4ED8',
                weight: 1.5,
                fillColor: '#1D4ED8',
                fillOpacity: 0.08,
              }}
              onEachFeature={(feature, layer) => {
                const label = getWardLabel(feature.properties);
                layer.bindTooltip(label, { sticky: true });
                layer.bindPopup(label);
              }}
            />
          )}

          {complaints.map((complaint) => {
            const coords = complaint?.location?.coordinates;
            if (!Array.isArray(coords) || coords.length !== 2) return null;
            const [lng, lat] = coords;
            const meta = STATUS_META[complaint.status] || STATUS_META.open;

            return (
              <CircleMarker
                key={complaint._id}
                center={[lat, lng]}
                radius={9}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: meta.color,
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () => setSelectedComplaint(complaint),
                }}
              />
            );
          })}
        </MapContainer>

        {loading && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-civic-card border border-civic-border rounded-full px-3.5 py-1 text-xs font-medium text-civic-secondary shadow-sm">
            Loading civic reports...
          </div>
        )}

        {toast && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-[1001] bg-civic-text text-white rounded-lg px-4 py-2 text-xs sm:text-sm font-medium shadow-md"
          >
            {toast}
          </div>
        )}

        <button
          type="button"
          onClick={() => showToast('Coming in Slice 3')}
          className="absolute bottom-6 right-5 z-[1000] inline-flex items-center gap-2 rounded-full bg-civic-primary hover:bg-civic-primary-hover text-white font-semibold text-sm px-5 py-3 shadow-lg cursor-pointer transition-colors"
        >
          <FiPlus className="w-4 h-4" />
          <span>Report</span>
        </button>

        {activeSelected && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-5 sm:right-auto sm:w-96 z-[1001] bg-civic-card border border-civic-border rounded-xl shadow-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-civic-text">
                    {activeSelected.category}
                  </span>
                  <span
                    style={{
                      backgroundColor: (STATUS_META[activeSelected.status] || STATUS_META.open)
                        .color,
                    }}
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      (STATUS_META[activeSelected.status] || STATUS_META.open).textClass
                    }`}
                  >
                    {(STATUS_META[activeSelected.status] || STATUS_META.open).label}
                  </span>
                </div>
                <p className="text-xs text-civic-secondary">
                  Ward {activeSelected.wardCode} — {activeSelected.wardName}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelectedComplaint(null)}
                className="p-1 rounded-lg text-civic-secondary hover:text-civic-text hover:bg-civic-bg cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {activeSelected.description && (
              <p className="mt-2.5 text-sm text-civic-text line-clamp-2">
                {activeSelected.description}
              </p>
            )}

            {activeSelected.photoUrl && (
              <img
                src={activeSelected.photoUrl}
                alt={activeSelected.category}
                className="mt-3 w-full h-36 object-cover rounded-lg border border-civic-border"
              />
            )}

            <div className="mt-3.5 pt-3 border-t border-civic-border flex items-center justify-between gap-3">
              <span className="text-xs text-civic-secondary">
                {activeSelected.meTooCount || 0}{' '}
                {activeSelected.meTooCount === 1 ? 'person' : 'people'} also affected
              </span>

              <button
                type="button"
                disabled={votingId === activeSelected._id}
                onClick={() => handleMeToo(activeSelected)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer transition-colors disabled:opacity-60 ${
                  user && (activeSelected.meTooUsers || []).includes(user.id)
                    ? 'bg-civic-primary text-white border-civic-primary'
                    : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
                }`}
              >
                <FiThumbsUp className="w-3.5 h-3.5" />
                <span>Me too ({activeSelected.meTooCount || 0})</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
