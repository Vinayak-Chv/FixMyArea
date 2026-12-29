import L from 'leaflet';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiAlertTriangle,
  FiCamera,
  FiCheckCircle,
  FiCrosshair,
  FiGlobe,
  FiMapPin,
  FiSend,
  FiThumbsUp,
  FiX,
} from 'react-icons/fi';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import api, { getApiErrorMessage } from '../api/axios.js';
import { STATUS_META } from '../constants/civic.js';

const MUMBAI_FALLBACK = [19.0176, 72.8562];
const MAX_IMAGES = 5;

const REPORT_CATEGORIES = [
  { id: 'pothole', label: 'Pothole', backendCategory: 'Pothole / road damage' },
  { id: 'streetlight', label: 'Streetlight', backendCategory: 'Streetlight outage' },
  { id: 'garbage', label: 'Garbage/Dump', backendCategory: 'Garbage / waste' },
  { id: 'waterlogging', label: 'Waterlogging', backendCategory: 'Waterlogging / drainage' },
  { id: 'encroachment', label: 'Encroachment', backendCategory: 'Broken footpath / encroachment' },
  { id: 'drainage', label: 'Drainage', backendCategory: 'Water supply / leakage' },
  { id: 'traffic', label: 'Traffic/Signage', backendCategory: 'Fallen tree / debris' },
  { id: 'other', label: 'Other', backendCategory: 'Stray / injured animal' },
];

const SEVERITIES = ['Low', 'Medium', 'High'];

function createDraggablePinIcon() {
  return L.divIcon({
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: '<span style="display:block;width:24px;height:24px;border-radius:9999px;background-color:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,23,42,0.35);"></span>',
  });
}

async function compressImageWithCanvas(file, maxDimension = 1280, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Image compression failed'));
            return;
          }
          const compressedFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, '.jpg'),
            { type: 'image/jpeg' }
          );
          resolve(compressedFile);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Failed to read image: ${file.name}`));
    };

    img.src = objectUrl;
  });
}

function SheetMapController({ position, onPick }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, Math.max(map.getZoom(), 17), { animate: true });
  }, [position, map]);

  useMapEvents({
    click: (e) => {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });

  return null;
}

export default function ReportIssueSheet({ onClose, onCreated, onViewOnMap }) {
  const [selectedCategory, setSelectedCategory] = useState(REPORT_CATEGORIES[0].id);
  const [title, setTitle] = useState('');
  const [landmark, setLandmark] = useState('');
  const [severity, setSeverity] = useState('Medium');

  const [photos, setPhotos] = useState([]);
  const [compressing, setCompressing] = useState(false);

  const [pinPos, setPinPos] = useState(MUMBAI_FALLBACK);
  const [accuracy, setAccuracy] = useState(40);
  const [locating, setLocating] = useState(() => Boolean(navigator.geolocation));
  const [tileMode, setTileMode] = useState('street');

  const [nearbyDuplicates, setNearbyDuplicates] = useState([]);
  const [duplicateChecked, setDuplicateChecked] = useState(false);
  const [meTooBusyId, setMeTooBusyId] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState(null);

  const fileInputRef = useRef(null);
  const pinIcon = useMemo(() => createDraggablePinIcon(), []);

  const activeCategoryObj = useMemo(
    () => REPORT_CATEGORIES.find((c) => c.id === selectedCategory) || REPORT_CATEGORIES[0],
    [selectedCategory]
  );

  const fetchLiveGps = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setPinPos([pos.coords.latitude, pos.coords.longitude]);
        setAccuracy(Math.min(pos.coords.accuracy || 40, 200));
        setDuplicateChecked(false);
        setNearbyDuplicates([]);
      },
      () => {
        setLocating(false);
        setError('Could not fetch GPS. Drag the pin to the exact spot.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return undefined;
    let active = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!active) return;
        setLocating(false);
        setPinPos([pos.coords.latitude, pos.coords.longitude]);
        setAccuracy(Math.min(pos.coords.accuracy || 40, 200));
        setDuplicateChecked(false);
        setNearbyDuplicates([]);
      },
      () => {
        if (!active) return;
        setLocating(false);
        setError('Could not fetch GPS. Drag the pin to the exact spot.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, [photos]);

  async function handlePhotoSelect(e) {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const remainingSlots = MAX_IMAGES - photos.length;
    if (remainingSlots <= 0) {
      setError(`Maximum ${MAX_IMAGES} images allowed.`);
      return;
    }

    const batch = selectedFiles.slice(0, remainingSlots);
    setCompressing(true);
    setError('');

    try {
      const compressed = await Promise.all(
        batch.map(async (file) => {
          const compressedFile = await compressImageWithCanvas(file);
          return {
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            file: compressedFile,
            previewUrl: URL.createObjectURL(compressedFile),
          };
        })
      );
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (err) {
      setError(err?.message || 'Failed to process selected photos.');
    } finally {
      setCompressing(false);
    }
  }

  function removePhoto(id) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function submitComplaint(skipDuplicateCheck = false) {
    setError('');

    if (title.trim().length < 3) {
      setError('Please enter a short issue title (at least 3 characters).');
      return;
    }

    if (!skipDuplicateCheck && !duplicateChecked) {
      setSubmitting(true);
      try {
        const { data } = await api.get('/complaints/nearby', {
          params: {
            lng: pinPos[1],
            lat: pinPos[0],
            radius: 50,
            category: activeCategoryObj.backendCategory,
          },
        });
        const matches = data.complaints || [];
        setDuplicateChecked(true);
        if (matches.length > 0) {
          setNearbyDuplicates(matches);
          setSubmitting(false);
          return;
        }
      } catch {
        // Non-blocking: proceed to submit if nearby check fails
      }
      setSubmitting(false);
    }

    setSubmitting(true);
    try {
      let uploadedImages = [];
      if (photos.length > 0) {
        const formData = new FormData();
        photos.forEach((p) => formData.append('photos', p.file));
        const uploadRes = await api.post('/complaints/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedImages = uploadRes.data?.images || [];
      }

      const fullDescription = `[${severity}] ${title.trim()}${
        landmark.trim() ? ` — ${landmark.trim()}` : ''
      }`;

      const { data } = await api.post('/complaints', {
        category: activeCategoryObj.backendCategory,
        description: fullDescription,
        lng: pinPos[1],
        lat: pinPos[0],
        images: uploadedImages,
      });

      setCreatedTicket({
        ticketId: data.ticketId,
        complaint: data.complaint,
      });
      if (onCreated) {
        onCreated(data.complaint);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to submit complaint. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDuplicateMeToo(dup) {
    setMeTooBusyId(dup._id);
    setError('');
    try {
      const { data } = await api.post(`/complaints/${dup._id}/me-too`);
      setNearbyDuplicates((prev) =>
        prev.map((item) =>
          item._id === dup._id ? { ...item, meTooCount: data.meTooCount } : item
        )
      );
      if (onViewOnMap) {
        onViewOnMap(dup._id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not add Me too vote.'));
    } finally {
      setMeTooBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[1px]">
      <div className="w-full sm:max-w-lg bg-civic-card border border-civic-border rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-civic-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-civic-primary text-white">
              <FiMapPin className="w-4 h-4" />
            </span>
            <h2 className="text-base font-semibold text-civic-text">
              {createdTicket ? 'Complaint Submitted' : 'Report Civic Issue'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close report sheet"
            onClick={onClose}
            className="p-1.5 rounded-lg text-civic-secondary hover:text-civic-text hover:bg-civic-bg cursor-pointer"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {createdTicket ? (
          <div className="p-6 space-y-4 overflow-y-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-50 text-status-closed flex items-center justify-center shrink-0">
                <FiCheckCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-civic-text">
                  Ticket #{createdTicket.ticketId.slice(-6).toUpperCase()} created
                </p>
                <p className="text-xs text-civic-secondary">
                  Matched Ward {createdTicket.complaint?.wardCode} —{' '}
                  {createdTicket.complaint?.wardName}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-civic-bg border border-civic-border p-3.5 text-xs text-civic-secondary space-y-1">
              <div>
                <span className="font-medium text-civic-text">Category:</span>{' '}
                {createdTicket.complaint?.category}
              </div>
              <div>
                <span className="font-medium text-civic-text">Status:</span> Open
              </div>
              <div className="truncate">
                <span className="font-medium text-civic-text">Ticket ID:</span>{' '}
                {createdTicket.ticketId}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onViewOnMap(createdTicket.ticketId)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-semibold cursor-pointer"
              >
                <FiMapPin className="w-4 h-4" />
                <span>View on map</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl border border-civic-border bg-civic-bg text-civic-text text-sm font-medium hover:bg-slate-100 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-status-escalated">
                {error}
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-civic-secondary mb-2">
                Category
              </span>
              <div className="flex flex-wrap gap-1.5">
                {REPORT_CATEGORIES.map((cat) => {
                  const active = cat.id === selectedCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setDuplicateChecked(false);
                        setNearbyDuplicates([]);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                        active
                          ? 'bg-civic-primary text-white border-civic-primary'
                          : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-civic-secondary">
                  Exact Location
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setTileMode((prev) => (prev === 'street' ? 'satellite' : 'street'))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg border border-civic-border bg-civic-bg text-civic-text hover:bg-slate-100 cursor-pointer"
                  >
                    <FiGlobe className="w-3.5 h-3.5 text-civic-primary" />
                    <span>{tileMode === 'street' ? 'Satellite' : 'Street'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={fetchLiveGps}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg border border-civic-border bg-civic-bg text-civic-primary hover:bg-slate-100 cursor-pointer disabled:opacity-60"
                  >
                    <FiCrosshair className="w-3.5 h-3.5" />
                    <span>{locating ? 'Locating...' : 'Use my GPS'}</span>
                  </button>
                </div>
              </div>

              <div className="h-44 w-full rounded-xl overflow-hidden border border-civic-border relative">
                <MapContainer
                  center={pinPos}
                  zoom={17}
                  style={{ height: '100%', width: '100%' }}
                  scrollWheelZoom
                >
                  {tileMode === 'satellite' ? (
                    <TileLayer
                      url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                      attribution="Tiles &copy; Esri"
                    />
                  ) : (
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution="&copy; OpenStreetMap contributors"
                    />
                  )}
                  <SheetMapController
                    position={pinPos}
                    onPick={(coords) => {
                      setPinPos(coords);
                      setDuplicateChecked(false);
                      setNearbyDuplicates([]);
                    }}
                  />
                  <Circle
                    center={pinPos}
                    radius={accuracy}
                    interactive={false}
                    pathOptions={{
                      color: '#1D4ED8',
                      weight: 1,
                      opacity: 0.35,
                      fillColor: '#3B82F6',
                      fillOpacity: 0.12,
                    }}
                  />
                  <Marker
                    position={pinPos}
                    icon={pinIcon}
                    draggable
                    eventHandlers={{
                      dragend: (e) => {
                        const latlng = e.target.getLatLng();
                        setPinPos([latlng.lat, latlng.lng]);
                        setDuplicateChecked(false);
                        setNearbyDuplicates([]);
                      },
                    }}
                  />
                </MapContainer>
              </div>
              <p className="mt-1 text-[11px] text-civic-secondary">
                Drag the pin or tap the map to fine-tune ({pinPos[0].toFixed(5)},{' '}
                {pinPos[1].toFixed(5)})
              </p>
            </div>

            <div>
              <label
                htmlFor="report-title"
                className="block text-xs font-semibold uppercase tracking-wide text-civic-secondary mb-1.5"
              >
                Title <span className="text-status-escalated">*</span>
              </label>
              <input
                id="report-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole outside metro gate"
                className="w-full px-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              />
            </div>

            <div>
              <label
                htmlFor="report-landmark"
                className="block text-xs font-semibold uppercase tracking-wide text-civic-secondary mb-1.5"
              >
                Description / Landmark{' '}
                <span className="font-normal normal-case">(optional)</span>
              </label>
              <textarea
                id="report-landmark"
                rows={2}
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Nearby shop, lane name, or helpful details..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-civic-secondary mb-1.5">
                  Severity
                </span>
                <div className="flex gap-1.5">
                  {SEVERITIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSeverity(level)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        severity === level
                          ? 'bg-civic-primary text-white border-civic-primary'
                          : 'bg-civic-bg text-civic-text border-civic-border hover:bg-slate-100'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-civic-secondary mb-1.5">
                  Photos ({photos.length}/{MAX_IMAGES})
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={compressing || photos.length >= MAX_IMAGES}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-civic-border bg-civic-bg hover:bg-slate-100 text-xs font-medium text-civic-text cursor-pointer disabled:opacity-50"
                >
                  <FiCamera className="w-4 h-4 text-civic-primary" />
                  <span>{compressing ? 'Compressing...' : 'Add camera / gallery'}</span>
                </button>
              </div>
            </div>

            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="relative w-16 h-16 rounded-lg overflow-hidden border border-civic-border"
                  >
                    <img
                      src={p.previewUrl}
                      alt="Upload preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => removePhoto(p.id)}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <FiX className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {nearbyDuplicates.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2">
                  <FiAlertTriangle className="w-4 h-4 text-status-open shrink-0 mt-0.5" />
                  <div className="text-xs text-civic-text">
                    <p className="font-semibold">
                      Similar issue reported within 50m
                    </p>
                    <p className="text-civic-secondary mt-0.5">
                      You can upvote an existing ticket instead of creating a duplicate.
                    </p>
                  </div>
                </div>

                {nearbyDuplicates.slice(0, 2).map((dup) => {
                  const st = STATUS_META[dup.status] || STATUS_META.open;
                  return (
                    <div
                      key={dup._id}
                      className="bg-civic-card border border-civic-border rounded-lg p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            style={{ backgroundColor: st.color }}
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${st.textClass}`}
                          >
                            {st.label}
                          </span>
                          <span className="text-[11px] font-medium text-civic-secondary">
                            {dup.distanceMeters ?? 0}m away
                          </span>
                        </div>
                        <p className="text-xs text-civic-text truncate mt-1">
                          {dup.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={meTooBusyId === dup._id}
                        onClick={() => handleDuplicateMeToo(dup)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        <FiThumbsUp className="w-3 h-3" />
                        <span>Me too ({dup.meTooCount || 0})</span>
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitComplaint(true)}
                  className="w-full py-2 px-3 rounded-lg border border-civic-border bg-civic-card hover:bg-slate-50 text-xs font-semibold text-civic-text cursor-pointer"
                >
                  Submit anyway as a new complaint
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={submitting || compressing}
              onClick={() => submitComplaint(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors"
            >
              <FiSend className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
