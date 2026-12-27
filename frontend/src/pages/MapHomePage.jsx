import L from 'leaflet';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiChevronDown,
  FiChevronUp,
  FiFilter,
  FiLayers,
  FiPlus,
  FiThumbsUp,
  FiX,
} from 'react-icons/fi';
import {
  GeoJSON,
  MapContainer,
  Marker,
  Pane,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios.js';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import { CATEGORIES, STATUS_META, WARDS } from '../constants/civic.js';
import { useAuth } from '../context/authUtils.js';

const MUMBAI_CENTER = [19.076, 72.8777];
const WARD_NAME_BY_CODE = Object.fromEntries(WARDS.map((w) => [w.code, w.name]));
const CARTO_API_KEY = import.meta.env.VITE_CARTO_API_KEY;
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const CARTO_TILE_URL = CARTO_API_KEY
  ? `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_API_KEY)}`
  : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

const WARD_SUBTLE_STYLE = {
  color: '#1D4ED8',
  weight: 1,
  opacity: 0.35,
  fillColor: '#EFF6FF',
  fillOpacity: 0.1,
};

const WARD_BASE_STYLE = {
  color: '#1D4ED8',
  weight: 1.5,
  opacity: 0.7,
  fillColor: '#EFF6FF',
  fillOpacity: 0.3,
};

const WARD_HOVER_STYLE = {
  color: '#1D4ED8',
  weight: 2.5,
  opacity: 0.9,
  fillColor: '#EFF6FF',
  fillOpacity: 0.55,
};

function createPinIcon(color, isSelected) {
  const size = isSelected ? 20 : 15;
  const ring = isSelected ? '0 0 0 3px rgba(15, 23, 42, 0.25), ' : '';
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background-color:${color};border:2px solid #FFFFFF;box-shadow:${ring}0 2px 6px rgba(15, 23, 42, 0.32);"></span>`,
  });
}

function buildInvertedMaskGeoJson(wardsGeoJson) {
  if (!wardsGeoJson?.features?.length) return null;

  const holes = [];
  for (const feature of wardsGeoJson.features) {
    const geom = feature?.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      holes.push(geom.coordinates[0]);
    } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      for (const poly of geom.coordinates) {
        if (Array.isArray(poly?.[0])) {
          holes.push(poly[0]);
        }
      }
    }
  }

  if (holes.length === 0) return null;

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-180, -90],
          [180, -90],
          [180, 90],
          [-180, 90],
          [-180, -90],
        ],
        ...holes,
      ],
    },
  };
}

function MapViewportController({ wardsBounds, focusTarget }) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    if (!wardsBounds || !wardsBounds.isValid()) return;
    map.setMaxBounds(wardsBounds.pad(0.08));
    map.setMinZoom(10);
    if (!fittedRef.current && !focusTarget) {
      fittedRef.current = true;
      map.fitBounds(wardsBounds, { padding: [20, 20] });
    }
  }, [wardsBounds, focusTarget, map]);

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.zoom) {
      map.flyTo(focusTarget.center, focusTarget.zoom, { animate: true });
    } else {
      map.setView(focusTarget.center, map.getZoom(), { animate: true });
    }
  }, [focusTarget, map]);

  return null;
}

function getWardCode(properties = {}) {
  return (
    properties.wardCode ||
    properties.WARD_CODE ||
    properties.code ||
    properties.CODE ||
    ''
  );
}

function getWardLabel(properties = {}) {
  const code = getWardCode(properties);
  const name =
    properties.ward_name ||
    properties.wardName ||
    properties.WARD_NAME ||
    properties.name ||
    properties.NAME ||
    properties.label ||
    WARD_NAME_BY_CODE[code] ||
    'Mumbai Ward';
  return code ? `Ward ${code} — ${name}` : String(name);
}

export default function MapHomePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetComplaintId = searchParams.get('complaintId');

  const [focusTarget, setFocusTarget] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(true);

  const [showWards, setShowWards] = useState(true);
  const [wardsGeoJson, setWardsGeoJson] = useState(null);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [votingId, setVotingId] = useState(null);
  const [toast, setToast] = useState('');
  const [useFallbackTiles, setUseFallbackTiles] = useState(false);
  const tileErrorCountRef = useRef(0);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadWards() {
      try {
        const res = await fetch('/data/wards_mumbai.geojson');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (active) {
          setWardsGeoJson(data);
        }
      } catch {
        if (active) {
          showToast('Ward boundaries (/data/wards_mumbai.geojson) unavailable');
        }
      }
    }
    loadWards();
    return () => {
      active = false;
    };
  }, [showToast]);

  const { wardsBounds, invertedMaskGeoJson } = useMemo(() => {
    if (!wardsGeoJson) {
      return { wardsBounds: null, invertedMaskGeoJson: null };
    }
    return {
      wardsBounds: L.geoJSON(wardsGeoJson).getBounds(),
      invertedMaskGeoJson: buildInvertedMaskGeoJson(wardsGeoJson),
    };
  }, [wardsGeoJson]);

  useEffect(() => {
    let active = true;
    async function fetchComplaints() {
      setLoading(true);
      try {
        const params = {};
        if (categoryFilter) params.category = categoryFilter;
        if (statusFilter) params.status = statusFilter;
        if (wardFilter) params.ward = wardFilter;

        const { data } = await api.get('/complaints', { params });
        if (active) {
          const list = data.complaints || [];
          setComplaints(list);
          if (targetComplaintId) {
            const match = list.find((c) => c._id === targetComplaintId);
            if (match) {
              setSelectedComplaint(match);
              const coords = match?.location?.coordinates;
              if (Array.isArray(coords) && coords.length === 2) {
                setFocusTarget({ center: [coords[1], coords[0]], zoom: 15 });
              }
            }
          }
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
  }, [categoryFilter, statusFilter, wardFilter, targetComplaintId, showToast]);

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

    const userId = user?.id;
    const previousComplaints = complaints;
    const alreadyVoted = Boolean(
      userId &&
        Array.isArray(complaint.meTooUsers) &&
        complaint.meTooUsers.some((uid) => String(uid) === String(userId))
    );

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
      showToast(getApiErrorMessage(err, 'Could not update Me too vote'));
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full relative bg-civic-bg text-civic-text overflow-hidden">
      <ErrorBoundary
        fallbackTitle="Map failed to load"
        onReset={() => setWardsGeoJson(null)}
      >
        <MapContainer
          center={MUMBAI_CENTER}
          zoom={12}
          zoomControl={false}
          style={{ height: '100%', width: '100%', backgroundColor: '#F8FAFC' }}
          className="z-0"
          scrollWheelZoom
        >
          <ZoomControl position="topright" />
          <TileLayer
            key={CARTO_API_KEY || useFallbackTiles ? 'carto' : 'osm'}
            url={CARTO_API_KEY || useFallbackTiles ? CARTO_TILE_URL : OSM_TILE_URL}
            subdomains={CARTO_API_KEY || useFallbackTiles ? 'abcd' : 'abc'}
            attribution={
              CARTO_API_KEY || useFallbackTiles
                ? '&copy; OpenStreetMap contributors &copy; CARTO'
                : '&copy; OpenStreetMap contributors'
            }
            eventHandlers={{
              tileload: () => {
                tileErrorCountRef.current = 0;
              },
              tileerror: (e) => {
                const tile = e?.tile;
                if (!tile) return;

                const retries = Number(tile.dataset.retryCount || '0');
                if (retries < 2) {
                  tile.dataset.retryCount = String(retries + 1);
                  const baseSrc = tile.src.split('?')[0];
                  window.setTimeout(() => {
                    tile.src = `${baseSrc}?retry=${retries + 1}`;
                  }, 400 * (retries + 1));
                }

                if (!CARTO_API_KEY && !useFallbackTiles) {
                  tileErrorCountRef.current += 1;
                  if (tileErrorCountRef.current >= 6) {
                    setUseFallbackTiles(true);
                  }
                }
              },
            }}
          />
          <MapViewportController wardsBounds={wardsBounds} focusTarget={focusTarget} />

          {invertedMaskGeoJson && (
            <Pane name="wardsMask" style={{ zIndex: 350 }}>
              <GeoJSON
                data={invertedMaskGeoJson}
                interactive={false}
                style={{
                  stroke: false,
                  fillColor: '#F8FAFC',
                  fillOpacity: 0.85,
                }}
              />
            </Pane>
          )}

          {wardsGeoJson && (
            <Pane name="wardsOverlay" style={{ zIndex: 400 }}>
              <GeoJSON
                key={`wards-${wardFilter || 'all'}-${showWards ? 'on' : 'off'}`}
                data={wardsGeoJson}
                style={(feature) => {
                  const code = getWardCode(feature?.properties);
                  if (code && code === wardFilter) return WARD_HOVER_STYLE;
                  return showWards ? WARD_BASE_STYLE : WARD_SUBTLE_STYLE;
                }}
                onEachFeature={(feature, layer) => {
                  const label = getWardLabel(feature.properties);
                  const code = getWardCode(feature.properties);
                  layer.bindTooltip(label, { sticky: true });
                  layer.on({
                    mouseover: () => {
                      layer.setStyle(WARD_HOVER_STYLE);
                    },
                    mouseout: () => {
                      if (code && code === wardFilter) {
                        layer.setStyle(WARD_HOVER_STYLE);
                      } else {
                        layer.setStyle(showWards ? WARD_BASE_STYLE : WARD_SUBTLE_STYLE);
                      }
                    },
                    click: () => {
                      if (code) {
                        setWardFilter((prev) => (prev === code ? '' : code));
                      }
                    },
                  });
                }}
              />
            </Pane>
          )}

          <Pane name="pinsOverlay" style={{ zIndex: 620 }}>
            {complaints.map((complaint) => {
              const coords = complaint?.location?.coordinates;
              if (!Array.isArray(coords) || coords.length !== 2) return null;
              const [lng, lat] = coords;
              const meta = STATUS_META[complaint.status] || STATUS_META.open;
              const isSelected = activeSelected?._id === complaint._id;

              return (
                <Marker
                  key={complaint._id}
                  position={[lat, lng]}
                  icon={createPinIcon(meta.color, isSelected)}
                  eventHandlers={{
                    click: () => {
                      setSelectedComplaint(complaint);
                      setFocusTarget({ center: [lat, lng], zoom: null });
                    },
                  }}
                />
              );
            })}
          </Pane>
        </MapContainer>
      </ErrorBoundary>

      <div className="absolute top-3 left-3 z-[1000] max-w-[calc(100vw-5rem)] sm:max-w-md">
        <div className="bg-civic-card border border-civic-border rounded-xl shadow-sm p-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic-text px-2.5 py-1.5 rounded-lg hover:bg-civic-bg cursor-pointer"
            >
              <FiFilter className="w-3.5 h-3.5 text-civic-primary" />
              <span>Filters</span>
              {filtersOpen ? (
                <FiChevronUp className="w-3.5 h-3.5 text-civic-secondary" />
              ) : (
                <FiChevronDown className="w-3.5 h-3.5 text-civic-secondary" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowWards((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                showWards
                  ? 'bg-civic-primary text-white border-civic-primary'
                  : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
              }`}
            >
              <FiLayers className="w-3.5 h-3.5" />
              <span>Wards</span>
            </button>

            {wardFilter && (
              <button
                type="button"
                onClick={() => setWardFilter('')}
                className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg bg-blue-50 text-civic-primary border border-blue-200 cursor-pointer"
              >
                <span>Ward {wardFilter}</span>
                <FiX className="w-3 h-3" />
              </button>
            )}
          </div>

          {filtersOpen && (
            <div className="mt-2 pt-2 border-t border-civic-border flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs rounded-lg border border-civic-border bg-civic-card text-civic-text px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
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
                className="text-xs rounded-lg border border-civic-border bg-civic-card text-civic-text px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-civic-primary/30"
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-civic-card border border-civic-border rounded-full px-3.5 py-1 text-xs font-medium text-civic-secondary shadow-sm">
          Loading civic reports...
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-[1001] bg-civic-text text-white rounded-lg px-4 py-2 text-xs sm:text-sm font-medium shadow-md"
        >
          {toast}
        </div>
      )}

      <button
        type="button"
        onClick={() => showToast('Coming in Slice 3')}
        className="absolute bottom-6 right-5 z-[1000] inline-flex items-center gap-2 rounded-full bg-civic-primary hover:bg-civic-primary-hover text-white font-semibold text-sm px-5 py-3 shadow-lg cursor-pointer transition-colors"
      >
        <FiPlus className="w-4 h-4 text-white" />
        <span>Report</span>
      </button>

      {activeSelected && (
        <div className="absolute bottom-4 left-4 right-28 sm:left-5 sm:right-auto sm:w-96 z-[1001] bg-civic-card border border-civic-border rounded-xl shadow-md p-4">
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
  );
}
