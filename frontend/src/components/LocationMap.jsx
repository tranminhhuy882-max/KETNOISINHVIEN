import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './locationMap.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const mapUrl = (path) => `${API_BASE}${path}`;

export async function mapFetch(path, { method = 'GET', body, signal, timeout = 15000 } = {}) {
  const response = await fetch(mapUrl(path), {
    method,
    credentials: 'include',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout),
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || 'Không kết nối được dịch vụ bản đồ.');
  }
  return result.data;
}

const DEFAULT_ORIGIN = { latitude: 13.7593966, longitude: 109.2172639 };
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors | <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> | <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a>';

const startPinIcon = L.divIcon({
  className: 'delivery-map-pin delivery-map-pin-start',
  html: '<span></span>',
  iconSize: [30, 38],
  iconAnchor: [15, 38],
});

const endPinIcon = L.divIcon({
  className: 'delivery-map-pin delivery-map-pin-end',
  html: '<span></span>',
  iconSize: [30, 38],
  iconAnchor: [15, 38],
});

const pickupPinIcon = L.divIcon({
  className: 'delivery-map-pin delivery-map-pin-pickup',
  html: '<span><b>✕</b></span>',
  iconSize: [32, 40],
  iconAnchor: [16, 40],
});

export default function LocationMap({
  fromPoint = null,
  toPoint = null,
  pickupPoint = null,
  onPickupPointChange,
  lockFromPoint = false,
  lockToPoint = false,
  activeTarget = 'from', // 'from' | 'to'
  onActiveTargetChange,
  onFromPointChange,
  onToPointChange,
  onFromAddress,
  onToAddress,
  // Hỗ trợ thêm chế độ 1 ghim chuẩn
  point = null,
  onPointChange,
  onSuggestedAddress,
  routeGeometry = null,
  apiPrefix = '/map',
  originTooltip = 'Đại học Quy Nhơn',
  disabled = false,
  readOnly = false,
}) {
  const twoPointMode = Boolean(onFromPointChange || onToPointChange || fromPoint || toPoint);
  const currentPoint = twoPointMode ? (activeTarget === 'from' ? fromPoint : toPoint) : point;

  const canvas = useRef(null);
  const mapRef = useRef(null);
  const fromMarkerRef = useRef(null);
  const toMarkerRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const routeRef = useRef(null);
  const tileRef = useRef(null);

  const callbacks = useRef({});
  callbacks.current = {
    twoPointMode,
    activeTarget,
    onFromPointChange,
    onToPointChange,
    onPickupPointChange,
    onFromAddress,
    onToAddress,
    onPointChange,
    onSuggestedAddress,
    disabled,
    readOnly,
  };

  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState('');
  const [retry, setRetry] = useState(0);
  const [tileError, setTileError] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [addressLabel, setAddressLabel] = useState('');
  const [reverseBusy, setReverseBusy] = useState(false);
  const [coordinateText, setCoordinateText] = useState('');
  const [coordinateError, setCoordinateError] = useState('');
  const searchRequest = useRef(null);
  const searchSequence = useRef(0);

  const setActivePoint = (nextPoint) => {
    const cb = callbacks.current;
    if (cb.twoPointMode) {
      if (cb.activeTarget === 'from') cb.onFromPointChange?.(nextPoint);
      else cb.onToPointChange?.(nextPoint);
    } else {
      cb.onPointChange?.(nextPoint);
    }
  };

  const setActiveAddress = (addr) => {
    const cb = callbacks.current;
    if (!addr) return;
    if (cb.twoPointMode) {
      if (cb.activeTarget === 'from') cb.onFromAddress?.(addr);
      else cb.onToAddress?.(addr);
    } else {
      cb.onSuggestedAddress?.(addr);
    }
  };

  // Tải cấu hình bản đồ
  useEffect(() => {
    const request = new AbortController();
    setConfigError('');
    mapFetch(`${apiPrefix}/config`, { signal: request.signal })
      .then(setConfig)
      .catch((error) => {
        if (!request.signal.aborted) setConfigError(error.message);
      });
    return () => request.abort();
  }, [apiPrefix, retry]);

  // Khởi tạo bản đồ Leaflet
  useEffect(() => {
    if (!config || !canvas.current) return undefined;
    const origin = config.originPoint || DEFAULT_ORIGIN;
    const map = L.map(canvas.current, { scrollWheelZoom: false, maxZoom: 19, minZoom: 5 }).setView(
      [origin.latitude, origin.longitude],
      13,
    );
    mapRef.current = map;

    const layer = L.tileLayer(mapUrl(`${apiPrefix}/tiles/{z}/{x}/{y}.png`), {
      attribution: ATTRIBUTION,
      maxZoom: 19,
      crossOrigin: 'use-credentials',
    }).addTo(map);
    tileRef.current = layer;

    let loaded = 0;
    let failed = 0;
    layer.on('loading', () => {
      loaded = 0;
      failed = 0;
    });
    layer.on('tileload', () => {
      loaded++;
    });
    layer.on('tileerror', () => {
      failed++;
      setTileError(true);
    });
    layer.on('load', () => setTileError(failed > 0 && loaded === 0));

    if (config.freeZone) {
      L.geoJSON(config.freeZone, {
        interactive: false,
        style: { color: '#3b8861', weight: 2, fillColor: '#79c79d', fillOpacity: 0.16 },
      }).addTo(map);
    }

    L.circleMarker([origin.latitude, origin.longitude], {
      radius: 7,
      color: '#fff',
      weight: 3,
      fillColor: '#6c4ab5',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip(config.origin || originTooltip);

    map.on('click', (event) => {
      if (callbacks.current.disabled) return;
      if (callbacks.current.onPickupPointChange) {
        callbacks.current.onPickupPointChange({ latitude: event.latlng.lat, longitude: event.latlng.lng });
      } else if (!callbacks.current.readOnly) {
        setActivePoint({ latitude: event.latlng.lat, longitude: event.latlng.lng });
      }
    });

    let resizeFrame;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        map.invalidateSize({ pan: false });
      });
    });
    observer.observe(canvas.current);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(resizeFrame);
      map.remove();
      mapRef.current = null;
      fromMarkerRef.current = null;
      toMarkerRef.current = null;
      pickupMarkerRef.current = null;
      routeRef.current = null;
      tileRef.current = null;
    };
  }, [apiPrefix, config, originTooltip]);

  // Đồng bộ ghim Điểm xuất phát (xanh lá)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetPt = twoPointMode ? fromPoint : null;
    if (!targetPt) {
      fromMarkerRef.current?.remove();
      fromMarkerRef.current = null;
      return;
    }
    const loc = [targetPt.latitude, targetPt.longitude];
    if (!fromMarkerRef.current) {
      const marker = L.marker(loc, {
        icon: startPinIcon,
        draggable: !readOnly && !disabled && !lockFromPoint,
        autoPan: true,
        title: readOnly || lockFromPoint ? 'Điểm xuất phát (cổng trường)' : 'Kéo ghim điểm xuất phát',
      })
        .addTo(map)
        .bindTooltip('Điểm xuất phát');
      marker.on('dragend', () => {
        if (!callbacks.current.disabled && !callbacks.current.readOnly && !lockFromPoint) {
          const pos = marker.getLatLng();
          callbacks.current.onFromPointChange?.({ latitude: pos.lat, longitude: pos.lng });
        }
      });
      fromMarkerRef.current = marker;
    } else {
      fromMarkerRef.current.setLatLng(loc);
    }
    if (readOnly || disabled || lockFromPoint) fromMarkerRef.current.dragging?.disable();
    else fromMarkerRef.current.dragging?.enable();
    if (!map.getBounds().contains(loc)) map.setView(loc, 15);
  }, [config, twoPointMode, fromPoint, readOnly, disabled, lockFromPoint]);

  // Đồng bộ ghim Điểm đến (đỏ) hoặc ghim đơn
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetPt = twoPointMode ? toPoint : point;
    if (!targetPt) {
      toMarkerRef.current?.remove();
      toMarkerRef.current = null;
      return;
    }
    const loc = [targetPt.latitude, targetPt.longitude];
    if (!toMarkerRef.current) {
      const marker = L.marker(loc, {
        icon: endPinIcon,
        draggable: !readOnly && !disabled && !lockToPoint,
        autoPan: true,
        title: readOnly || lockToPoint ? 'Điểm đến (cổng trường)' : 'Kéo ghim điểm đến',
      })
        .addTo(map)
        .bindTooltip(twoPointMode ? 'Điểm đến' : 'Điểm đã chọn');
      marker.on('dragend', () => {
        if (!callbacks.current.disabled && !callbacks.current.readOnly && !lockToPoint) {
          const pos = marker.getLatLng();
          if (callbacks.current.twoPointMode) {
            callbacks.current.onToPointChange?.({ latitude: pos.lat, longitude: pos.lng });
          } else {
            callbacks.current.onPointChange?.({ latitude: pos.lat, longitude: pos.lng });
          }
        }
      });
      toMarkerRef.current = marker;
    } else {
      toMarkerRef.current.setLatLng(loc);
    }
    if (readOnly || disabled || lockToPoint) toMarkerRef.current.dragging?.disable();
    else toMarkerRef.current.dragging?.enable();
    if (!map.getBounds().contains(loc)) map.setView(loc, 15);
  }, [config, twoPointMode, toPoint, point, readOnly, disabled, lockToPoint]);

  // Đồng bộ ghim Điểm đón (X - cam nổi bật)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!pickupPoint) {
      pickupMarkerRef.current?.remove();
      pickupMarkerRef.current = null;
      return;
    }
    const loc = [pickupPoint.latitude, pickupPoint.longitude];
    const canDrag = Boolean(onPickupPointChange) && !disabled;
    if (!pickupMarkerRef.current) {
      const marker = L.marker(loc, {
        icon: pickupPinIcon,
        draggable: canDrag,
        autoPan: true,
        zIndexOffset: 500,
        title: canDrag ? 'Kéo ghim Điểm đón (X)' : 'Điểm đón (X)',
      })
        .addTo(map)
        .bindTooltip('Điểm đón (X)');
      marker.on('dragend', () => {
        if (!callbacks.current.disabled && callbacks.current.onPickupPointChange) {
          const pos = marker.getLatLng();
          callbacks.current.onPickupPointChange({ latitude: pos.lat, longitude: pos.lng });
        }
      });
      pickupMarkerRef.current = marker;
    } else {
      pickupMarkerRef.current.setLatLng(loc);
    }
    if (canDrag) pickupMarkerRef.current.dragging?.enable();
    else pickupMarkerRef.current.dragging?.disable();
  }, [config, pickupPoint, onPickupPointChange, disabled]);

  // Vẽ tuyến đường GeoJSON
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !config) return;
    routeRef.current?.remove();
    routeRef.current = null;
    if (routeGeometry) {
      const layer = L.geoJSON(routeGeometry, {
        interactive: false,
        style: { color: '#14624a', weight: 5, opacity: 0.88 },
      }).addTo(map);
      routeRef.current = layer;
      if (layer.getBounds().isValid()) {
        const bounds = layer.getBounds();
        if (fromPoint) bounds.extend([fromPoint.latitude, fromPoint.longitude]);
        if (toPoint) bounds.extend([toPoint.latitude, toPoint.longitude]);
        if (pickupPoint) bounds.extend([pickupPoint.latitude, pickupPoint.longitude]);
        if (point) bounds.extend([point.latitude, point.longitude]);
        map.fitBounds(bounds, { padding: [35, 35], maxZoom: 16, animate: false });
      }
    } else if (readOnly && fromPoint && toPoint) {
      const bounds = L.latLngBounds(
        [fromPoint.latitude, fromPoint.longitude],
        [toPoint.latitude, toPoint.longitude],
      );
      if (pickupPoint) bounds.extend([pickupPoint.latitude, pickupPoint.longitude]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16, animate: false });
    } else if (readOnly && (fromPoint || toPoint || point)) {
      const p = fromPoint || toPoint || point;
      map.setView([p.latitude, p.longitude], 15);
    }
  }, [config, routeGeometry, readOnly, fromPoint, toPoint, pickupPoint, point]);

  // Reverse geocode khi đổi ghim đang chọn
  useEffect(() => {
    setAddressLabel('');
    if (!currentPoint || readOnly) {
      setReverseBusy(false);
      return undefined;
    }
    const request = new AbortController();
    setReverseBusy(true);
    const timer = setTimeout(() => {
      mapFetch(`${apiPrefix}/reverse`, {
        method: 'POST',
        body: { point: currentPoint },
        signal: request.signal,
      })
        .then((result) => {
          if (request.signal.aborted) return;
          setAddressLabel(result.address);
          if (result.address) setActiveAddress(result.address);
        })
        .catch(() => {})
        .finally(() => {
          if (!request.signal.aborted) setReverseBusy(false);
        });
    }, 500);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [apiPrefix, currentPoint?.latitude, currentPoint?.longitude, activeTarget, readOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      searchSequence.current++;
      searchRequest.current?.abort();
    },
    [],
  );

  const search = async () => {
    searchRequest.current?.abort();
    const current = ++searchSequence.current;
    const request = new AbortController();
    searchRequest.current = request;
    setSearchBusy(true);
    setSearchError('');
    setResults([]);
    try {
      const result = await mapFetch(`${apiPrefix}/search?text=${encodeURIComponent(query.trim())}`, {
        signal: request.signal,
      });
      if (current !== searchSequence.current) return;
      setResults(result.locations);
      if (!result.locations.length) {
        setSearchError('Chưa tìm thấy địa điểm khớp tên. Bạn có thể phóng to bản đồ và bấm trực tiếp.');
      }
    } catch (error) {
      if (current === searchSequence.current) setSearchError(error.message);
    } finally {
      if (current === searchSequence.current) setSearchBusy(false);
    }
  };

  const chooseResult = (result) => {
    if (disabled) return;
    setResults([]);
    mapRef.current?.setView([result.latitude, result.longitude], result.navigational ? 14 : 17);
    if (!result.navigational) {
      setActivePoint({ latitude: result.latitude, longitude: result.longitude });
      setActiveAddress(result.address);
    }
  };

  const placeCoordinate = () => {
    const match = coordinateText.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!match || Math.abs(Number(match[1])) > 90 || Math.abs(Number(match[2])) > 180) {
      setCoordinateError('Nhập vĩ độ, kinh độ hợp lệ, ví dụ 13.76, 109.22.');
      return;
    }
    setCoordinateError('');
    const value = { latitude: Number(match[1]), longitude: Number(match[2]) };
    setActivePoint(value);
    mapRef.current?.setView([value.latitude, value.longitude], 16);
  };

  return (
    <div className="delivery-map">
      {!readOnly && twoPointMode && !lockToPoint && !lockFromPoint && (
        <div className="delivery-map-target-bar" role="group" aria-label="Chọn loại ghim trên bản đồ">
          <button
            type="button"
            className={`delivery-map-target ${activeTarget === 'from' ? 'active start' : ''}`}
            onClick={() => onActiveTargetChange?.('from')}
          >
            <i className="start-pin-dot" />
            <span>Chọn điểm xuất phát</span>
            {fromPoint && <small>Đã ghim</small>}
          </button>
          <button
            type="button"
            className={`delivery-map-target ${activeTarget === 'to' ? 'active end' : ''}`}
            onClick={() => onActiveTargetChange?.('to')}
          >
            <i className="end-pin-dot" />
            <span>Chọn điểm đến</span>
            {toPoint && <small>Đã ghim</small>}
          </button>
        </div>
      )}

      {!readOnly && (
        <div className="delivery-map-search">
          <label className="delivery-map-field">
            <span>
              Tìm {twoPointMode ? (activeTarget === 'from' ? 'điểm xuất phát' : 'điểm đến') : 'địa điểm'} trên bản đồ
            </span>
            <div className="delivery-map-search-row">
              <input
                value={query}
                maxLength={300}
                placeholder="Ví dụ: Tháp Đôi, Hồ Đống Đa, Ghềnh Ráng, Tuy Phước…"
                disabled={disabled}
                onChange={(event) => {
                  searchSequence.current++;
                  searchRequest.current?.abort();
                  setSearchBusy(false);
                  setQuery(event.target.value);
                  setResults([]);
                  setSearchError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    if (query.trim().length >= 3 && !searchBusy && !disabled) search();
                  }
                }}
              />
              <button
                type="button"
                className="delivery-map-btn"
                disabled={query.trim().length < 3 || searchBusy || disabled}
                onClick={search}
              >
                {searchBusy ? 'Đang tìm…' : 'Tìm'}
              </button>
            </div>
          </label>
          {searchError && (
            <p className="delivery-map-small" role="status">
              {searchError}
            </p>
          )}
          {results.length > 0 && (
            <ul className="delivery-map-results" aria-label="Địa điểm gợi ý">
              {results.map((result) => (
                <li key={result.key}>
                  <button type="button" disabled={disabled} onClick={() => chooseResult(result)}>
                    <strong>{result.address}</strong>
                    <span>{result.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!config && !configError && (
        <p className="delivery-map-small" role="status">
          Đang tải bản đồ…
        </p>
      )}
      {configError && (
        <p className="delivery-map-error" role="alert">
          {configError}{' '}
          <button type="button" className="text-link" onClick={() => setRetry((v) => v + 1)}>
            Thử tải lại
          </button>
        </p>
      )}

      <div
        ref={canvas}
        className="delivery-map-canvas"
        role="region"
        aria-label={readOnly ? 'Bản đồ tuyến đường' : 'Bản đồ chọn điểm xuất phát và điểm đến'}
      />

      {tileError && (
        <p className="delivery-map-error delivery-map-small" role="alert">
          Chưa tải được nền bản đồ (hãy kiểm tra <code>GEOAPIFY_API_KEY</code> trong <code>backend/.env</code>).{' '}
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setTileError(false);
              tileRef.current?.redraw();
            }}
          >
            Thử lại
          </button>
        </p>
      )}

      <div className="delivery-map-legend">
        {twoPointMode && (
          <>
            <span>
              <i className="start-key" />
              Điểm xuất phát
            </span>
            <span>
              <i className="end-key" />
              Điểm đến
            </span>
          </>
        )}
        {(pickupPoint || onPickupPointChange) && (
          <span>
            <i className="pickup-key" />
            Điểm đón (✕)
          </span>
        )}
        <span>
          <i className="origin-key" />
          Đại học Quy Nhơn
        </span>
        <span>
          <i className="route-key" />
          Tuyến đường
        </span>
      </div>

      {!readOnly && (
        <>
          <p className="delivery-map-small">
            Bấm trực tiếp trên bản đồ hoặc kéo ghim để đặt{' '}
            <strong>{twoPointMode ? (activeTarget === 'from' ? 'điểm xuất phát' : 'điểm đến') : 'vị trí'}</strong>.
          </p>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="text-link"
              disabled={disabled || !config}
              onClick={() => {
                const center = mapRef.current?.getCenter();
                if (center) setActivePoint({ latitude: center.lat, longitude: center.lng });
              }}
            >
              Đặt ghim ở giữa bản đồ
            </button>
            {twoPointMode && config?.originPoint && (
              <button
                type="button"
                className="text-link"
                disabled={disabled}
                onClick={() => {
                  onToPointChange?.(config.originPoint);
                  onToAddress?.(config.origin || originTooltip);
                }}
              >
                Chọn điểm đến là ĐH Quy Nhơn
              </button>
            )}
          </div>

          <p className="delivery-map-position delivery-map-small" role="status">
            {currentPoint
              ? `Ghim ${twoPointMode ? (activeTarget === 'from' ? 'xuất phát' : 'điểm đến') : 'đã chọn'}: ${currentPoint.latitude.toFixed(6)}, ${currentPoint.longitude.toFixed(6)}`
              : 'Chưa đặt ghim cho mục đang chọn.'}
          </p>
          {reverseBusy && (
            <p className="delivery-map-small" role="status">
              Đang tra địa chỉ gần ghim…
            </p>
          )}
          {addressLabel && (
            <p className="delivery-map-small delivery-map-muted">Địa chỉ gợi ý từ ghim: {addressLabel}</p>
          )}

          <details className="delivery-map-small delivery-map-coordinates">
            <summary>Nhập tọa độ thủ công nếu cần</summary>
            <div className="delivery-map-search-row" style={{ marginTop: 8 }}>
              <input
                value={coordinateText}
                onChange={(e) => setCoordinateText(e.target.value)}
                placeholder="Ví dụ: 13.7594, 109.2173"
                disabled={disabled}
                maxLength={60}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!disabled && coordinateText.trim()) placeCoordinate();
                  }
                }}
              />
              <button
                type="button"
                className="delivery-map-btn"
                disabled={disabled || !coordinateText.trim()}
                onClick={placeCoordinate}
              >
                Đặt ghim
              </button>
            </div>
            {coordinateError && (
              <p className="delivery-map-error" role="alert">
                {coordinateError}
              </p>
            )}
          </details>
        </>
      )}
    </div>
  );
}
