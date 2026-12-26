import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FALLBACK_WARD = {
  wardCode: 'UNKNOWN',
  wardName: 'Mumbai (Unassigned)',
};

let cachedFeatures = undefined;

function resolveGeoJsonPath() {
  if (process.env.WARDS_GEOJSON_PATH) {
    return path.resolve(process.env.WARDS_GEOJSON_PATH);
  }
  const frontendPath = path.resolve(__dirname, '../../../frontend/public/data/wards_mumbai.json');
  if (fs.existsSync(frontendPath)) {
    return frontendPath;
  }
  return path.resolve(__dirname, '../../../client/public/data/wards_mumbai.json');
}

function loadWardFeatures() {
  if (cachedFeatures !== undefined) {
    return cachedFeatures;
  }

  try {
    const filePath = resolveGeoJsonPath();
    if (!fs.existsSync(filePath)) {
      cachedFeatures = [];
      return cachedFeatures;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    const geojson = JSON.parse(raw);
    cachedFeatures = Array.isArray(geojson?.features) ? geojson.features : [];
  } catch (err) {
    console.warn('Could not load wards GeoJSON for ward matching:', err.message);
    cachedFeatures = [];
  }

  return cachedFeatures;
}

function pointInRing(point, ring) {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];

    const intersects =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function pointInPolygon(point, rings) {
  if (!Array.isArray(rings) || rings.length === 0) {
    return false;
  }
  if (!pointInRing(point, rings[0])) {
    return false;
  }
  for (let i = 1; i < rings.length; i += 1) {
    if (pointInRing(point, rings[i])) {
      return false;
    }
  }
  return true;
}

function featureContainsPoint(feature, point) {
  const geometry = feature?.geometry;
  if (!geometry) return false;

  if (geometry.type === 'Polygon') {
    return pointInPolygon(point, geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((polygon) => pointInPolygon(point, polygon));
  }
  return false;
}

function extractWardInfo(properties = {}) {
  const wardCode =
    properties.wardCode ||
    properties.WARD_CODE ||
    properties.CODE ||
    properties.code ||
    properties.WARD ||
    properties.id ||
    'UNKNOWN';

  const wardName =
    properties.wardName ||
    properties.WARD_NAME ||
    properties.NAME ||
    properties.name ||
    properties.ward ||
    properties.WARD ||
    'Mumbai Ward';

  return {
    wardCode: String(wardCode).trim(),
    wardName: String(wardName).trim(),
  };
}

export function matchWard(coordinates) {
  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    return { ...FALLBACK_WARD };
  }

  const features = loadWardFeatures();
  for (const feature of features) {
    if (featureContainsPoint(feature, coordinates)) {
      return extractWardInfo(feature.properties);
    }
  }

  return { ...FALLBACK_WARD };
}
