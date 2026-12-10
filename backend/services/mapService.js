import { createHash } from 'node:crypto';

export const MAP_ORIGIN_LABEL = 'Đại học Quy Nhơn, 170 An Dương Vương, Quy Nhơn, Việt Nam';
export const MAP_ORIGIN_POINT = Object.freeze({
  latitude: 13.7593966,
  longitude: 109.2172639,
});

const UNAVAILABLE_MSG = 'Chưa tải được dữ liệu bản đồ hoặc tuyến đường. Vui lòng kiểm tra GEOAPIFY_API_KEY ở backend/.env hoặc thử lại sau.';

export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

export function validatePoint(value) {
  let point = value;
  if (typeof point === 'string' && point.length <= 160) {
    try {
      point = JSON.parse(point);
    } catch {
      fail(400, 'Ghim chưa hợp lệ. Vui lòng chọn lại trên bản đồ.');
    }
  }
  if (
    !point ||
    typeof point !== 'object' ||
    Array.isArray(point) ||
    !Number.isFinite(Number(point.latitude)) ||
    !Number.isFinite(Number(point.longitude)) ||
    Math.abs(Number(point.latitude)) > 90 ||
    Math.abs(Number(point.longitude)) > 180
  ) {
    fail(400, 'Vui lòng chọn điểm trên bản đồ.');
  }
  return {
    latitude: Math.round(Number(point.latitude) * 1e6) / 1e6,
    longitude: Math.round(Number(point.longitude) * 1e6) / 1e6,
  };
}

export function geoapifyKey() {
  const key = process.env.GEOAPIFY_API_KEY?.trim();
  if (!key) fail(503, UNAVAILABLE_MSG);
  return key;
}

export async function geoapifyJson(path, params) {
  const url = new URL(path, 'https://api.geoapify.com');
  url.search = new URLSearchParams({ ...params, apiKey: geoapifyKey() }).toString();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (!response.ok) {
      await response.body?.cancel();
      fail(response.status === 429 ? 503 : 502, UNAVAILABLE_MSG);
    }
    return await response.json();
  } catch (error) {
    if ([502, 503].includes(error.status)) throw error;
    fail(502, UNAVAILABLE_MSG);
  }
}

const normalizeName = (value) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const nameTokens = (value) =>
  normalizeName(value)
    .replace(/\bthpt\b/g, 'trung hoc pho thong')
    .replace(/\bthcs\b/g, 'trung hoc co so')
    .replace(/\bdh\b/g, 'dai hoc')
    .split(' ')
    .filter((s) => s && !['truong', 'so'].includes(s));

function nameMatches(query, result) {
  const name = query.split(',')[0];
  if (
    !/^(?:truong|thpt|thcs|dai hoc|dh|trung hoc|tieu hoc|mam non|benh vien|phong kham|trung tam|khach san|resort|sieu thi|nha hang|chung cu|san bay|ben xe)\b/.test(
      normalizeName(name),
    )
  ) {
    return true;
  }
  const returned = new Set(nameTokens(result.name || result.formatted?.split(',')[0]));
  return nameTokens(name).every((token) => returned.has(token));
}

export async function searchLocations(value, originPoint = MAP_ORIGIN_POINT) {
  if (typeof value !== 'string' || value.trim().length < 3 || value.length > 300) {
    fail(400, 'Nhập ít nhất 3 ký tự để tìm địa chỉ.');
  }
  const query = value.trim();
  const result = await geoapifyJson('/v1/geocode/autocomplete', {
    text: query,
    format: 'json',
    lang: 'vi',
    limit: '5',
    filter: 'countrycode:vn',
    bias: `proximity:${originPoint.longitude},${originPoint.latitude}`,
  });
  if (!Array.isArray(result?.results)) fail(502, UNAVAILABLE_MSG);

  const locations = [];
  for (const row of result.results) {
    if (
      row.country_code !== 'vn' ||
      !Number.isFinite(row.lat) ||
      !Number.isFinite(row.lon) ||
      Math.abs(row.lat) > 90 ||
      Math.abs(row.lon) > 180 ||
      typeof row.formatted !== 'string' ||
      !row.formatted.trim() ||
      row.formatted.length > 500 ||
      !nameMatches(query, row)
    ) {
      continue;
    }
    const point = validatePoint({ latitude: row.lat, longitude: row.lon });
    const key = `${point.latitude},${point.longitude}|${row.formatted}`;
    if (locations.some((item) => item.key === key)) continue;
    const precise = ['building', 'amenity'].includes(row.result_type);
    const navigational = !precise && row.result_type !== 'street';
    locations.push({
      key,
      address: row.formatted,
      ...point,
      navigational,
      note: navigational
        ? 'Đây là tâm khu vực. Hãy phóng to và bấm đúng điểm cần chọn.'
        : 'Vị trí gợi ý. Hãy kiểm tra và kéo ghim đến đúng vị trí.',
    });
  }
  return { locations };
}

export async function reverseLocation(rawPoint) {
  const point = validatePoint(rawPoint);
  const result = await geoapifyJson('/v1/geocode/reverse', {
    lat: String(point.latitude),
    lon: String(point.longitude),
    format: 'json',
    lang: 'vi',
    limit: '1',
  });
  const match = result?.results?.[0];
  if (match?.country_code !== 'vn') {
    fail(422, 'Chưa xác định được ghim tại Việt Nam. Vui lòng chọn lại.');
  }
  return {
    address: typeof match.formatted === 'string' ? match.formatted.slice(0, 500) : '',
    ...point,
  };
}

export function safeRouteGeometry(geometry) {
  if (!geometry || !['LineString', 'MultiLineString'].includes(geometry.type) || !Array.isArray(geometry.coordinates)) {
    return null;
  }
  const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
  let count = 0;
  const valid =
    lines.length > 0 &&
    lines.every(
      (line) =>
        Array.isArray(line) &&
        line.length >= 2 &&
        line.every((pair) => {
          count++;
          return (
            count <= 10000 &&
            Array.isArray(pair) &&
            pair.length >= 2 &&
            Number.isFinite(pair[0]) &&
            Number.isFinite(pair[1]) &&
            Math.abs(pair[0]) <= 180 &&
            Math.abs(pair[1]) <= 90
          );
        }),
    );
  if (!valid) return null;
  return {
    type: geometry.type,
    coordinates:
      geometry.type === 'LineString'
        ? geometry.coordinates.map(([lon, lat]) => [lon, lat])
        : geometry.coordinates.map((line) => line.map(([lon, lat]) => [lon, lat])),
  };
}

export const MAX_DETOUR_METERS = 2000;
export const ON_ROUTE_METERS = 500;
export const URBAN_MAX_SPEED_KMH = 40;
const TRAFFIC_BUFFER_SECONDS = 120; // +2 phút đệm đèn đỏ nội đô Quy Nhơn

// Thời gian di chuyển xe máy nội đô Quy Nhơn (không vượt quá giới hạn 40 km/h + đệm đèn đỏ)
export function urbanMotorbikeSeconds(distanceMeters, geoSeconds = null) {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return 0;
  const minAt40Kmh = Math.ceil(((distanceMeters / 1000) / URBAN_MAX_SPEED_KMH) * 3600);
  const base = Number.isFinite(geoSeconds) && geoSeconds > 0 ? Math.max(Math.round(geoSeconds), minAt40Kmh) : minAt40Kmh;
  return base + TRAFFIC_BUFFER_SECONDS;
}

export async function drivingRoute(rawDestination, rawOrigin = MAP_ORIGIN_POINT, rawVia = null) {
  const origin = validatePoint(rawOrigin);
  const destination = validatePoint(rawDestination);
  const via = rawVia ? validatePoint(rawVia) : null;
  const waypoints = via
    ? `${origin.latitude},${origin.longitude}|${via.latitude},${via.longitude}|${destination.latitude},${destination.longitude}`
    : `${origin.latitude},${origin.longitude}|${destination.latitude},${destination.longitude}`;

  const result = await geoapifyJson('/v1/routing', {
    waypoints,
    mode: 'motorcycle',
    units: 'metric',
    type: 'balanced',
    format: 'geojson',
  });
  const feature = result?.features?.[0];
  const route = feature?.properties;
  if (
    !route ||
    route.distance_units?.toLowerCase() !== 'meters' ||
    !Number.isFinite(route.distance) ||
    route.distance < 0
  ) {
    fail(502, UNAVAILABLE_MSG);
  }
  const distanceMeters = Math.round(route.distance);
  return {
    distanceMeters,
    durationSeconds: urbanMotorbikeSeconds(distanceMeters, route.time),
    routeGeometry: safeRouteGeometry(feature.geometry),
  };
}

export async function calculatePickupDetour({
  fromPoint,
  toPoint,
  pickupPoint,
  baseDistanceMeters = null,
  baseDurationSeconds = null,
}) {
  const origin = validatePoint(fromPoint);
  const destination = validatePoint(toPoint);
  const pickup = validatePoint(pickupPoint);

  const needBase = !Number.isFinite(baseDistanceMeters) || baseDistanceMeters < 0;
  const [viaRoute, leg1, leg2, baseRoute, rev] = await Promise.all([
    drivingRoute(destination, origin, pickup),
    drivingRoute(pickup, origin),
    drivingRoute(destination, pickup),
    needBase ? drivingRoute(destination, origin) : Promise.resolve(null),
    reverseLocation(pickup).catch(() => ({ address: '' })),
  ]);

  const baseDist = needBase ? baseRoute.distanceMeters : Math.round(baseDistanceMeters);
  const baseDur = needBase
    ? baseRoute.durationSeconds ?? 0
    : Number.isFinite(baseDurationSeconds)
      ? Math.round(baseDurationSeconds)
      : urbanMotorbikeSeconds(baseDist);

  const detourMeters = Math.max(0, viaRoute.distanceMeters - baseDist);
  const detourSeconds = Math.max(0, (viaRoute.durationSeconds ?? baseDur) - baseDur);
  const status =
    detourMeters <= ON_ROUTE_METERS
      ? 'on_route'
      : detourMeters <= MAX_DETOUR_METERS
        ? 'slight_detour'
        : 'off_route';

  return {
    pickupPoint: pickup,
    pickupAddress: rev?.address || `${pickup.latitude.toFixed(5)}, ${pickup.longitude.toFixed(5)}`,
    baseDistanceMeters: baseDist,
    viaDistanceMeters: viaRoute.distanceMeters,
    viaDurationSeconds: viaRoute.durationSeconds,
    leg1DistanceMeters: leg1.distanceMeters,
    leg1DurationSeconds: leg1.durationSeconds,
    leg2DistanceMeters: leg2.distanceMeters,
    leg2DurationSeconds: leg2.durationSeconds,
    detourMeters,
    detourSeconds,
    status,
    maxDetourMeters: MAX_DETOUR_METERS,
    maxUrbanSpeedKmh: URBAN_MAX_SPEED_KMH,
    routeGeometry: viaRoute.routeGeometry,
  };
}

const tiles = new Map();
const pendingTiles = new Map();

export async function mapTile(params) {
  const values = ['z', 'x', 'y'].map((name) => {
    const value = params[name];
    if (typeof value !== 'string' || !/^\d{1,7}$/.test(value)) fail(400, 'Ô bản đồ chưa hợp lệ.');
    return Number(value);
  });
  const [z, x, y] = values;
  if (z > 19 || x >= 2 ** z || y >= 2 ** z) fail(400, 'Ô bản đồ chưa hợp lệ.');
  const key = geoapifyKey();
  const cacheKey = createHash('sha256').update(`${key}|${values.join('/')}`).digest('hex');
  if (tiles.get(cacheKey)?.until > Date.now()) return tiles.get(cacheKey).data;
  if (pendingTiles.has(cacheKey)) return pendingTiles.get(cacheKey);
  if (pendingTiles.size >= 48) fail(503, UNAVAILABLE_MSG);

  const task = (async () => {
    const url = new URL(`https://maps.geoapify.com/v1/tile/osm-bright/${z}/${x}/${y}.png`);
    url.searchParams.set('apiKey', key);
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
      if (!response.ok || !response.headers.get('content-type')?.includes('image/png')) {
        await response.body?.cancel();
        fail(502, UNAVAILABLE_MSG);
      }
      const reader = response.body.getReader();
      const chunks = [];
      let size = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 512 * 1024) fail(502, UNAVAILABLE_MSG);
          chunks.push(Buffer.from(value));
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      const data = Buffer.concat(chunks);
      if (!data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
        fail(502, UNAVAILABLE_MSG);
      }
      for (const [id, tile] of tiles) if (tile.until <= Date.now()) tiles.delete(id);
      if (tiles.size >= 192) tiles.delete(tiles.keys().next().value);
      tiles.set(cacheKey, { data, until: Date.now() + 600_000 });
      return data;
    } catch (error) {
      if (error.status) throw error;
      fail(502, UNAVAILABLE_MSG);
    }
  })();

  pendingTiles.set(cacheKey, task);
  try {
    return await task;
  } finally {
    pendingTiles.delete(cacheKey);
  }
}
