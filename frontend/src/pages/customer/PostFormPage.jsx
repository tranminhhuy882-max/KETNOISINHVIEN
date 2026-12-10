import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CAMPUS_GATE_POINTS, CAMPUS_GATES } from '../../constants/index.js';
import { postService } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { rememberPendingPost } from '../../hooks/usePostApprovalNotice.js';
import { todayInput } from '../../utils/format.js';
import { ErrorBox, Loading } from '../../components/Ui.jsx';
import LocationMap, { mapFetch } from '../../components/LocationMap.jsx';

export function PostFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    type: searchParams.get('type') === 'request' ? 'request' : 'ride',
    from: '',
    to: CAMPUS_GATES[0],
    date: todayInput(1),
    time: '07:00',
    targetArrivalTime: '',
    vehicle: '',
    helmet: true,
    cost: 10000,
    note: '',
  });
  const [direction, setDirection] = useState('to_school'); // 'to_school' | 'from_school'
  const [fromPoint, setFromPoint] = useState(null);
  const [toPoint, setToPoint] = useState(CAMPUS_GATE_POINTS[CAMPUS_GATES[0]]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);

  const [existingImage, setExistingImage] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [file, setFile] = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    postService
      .get(id)
      .then(({ post }) => {
        setForm({
          type: post.type,
          from: post.from,
          to: post.to,
          date: post.date,
          time: post.time,
          targetArrivalTime: post.targetArrivalTime || '',
          vehicle: post.vehicle || '',
          helmet: Boolean(post.helmet),
          cost: post.cost ?? 0,
          note: post.note || '',
        });
        if (CAMPUS_GATES.includes(post.from) && !CAMPUS_GATES.includes(post.to)) {
          setDirection('from_school');
        } else {
          setDirection('to_school');
        }
        if (post.fromPoint) setFromPoint(post.fromPoint);
        if (post.toPoint) setToPoint(post.toPoint);
        if (post.distanceMeters != null) {
          setRouteInfo({
            distanceMeters: post.distanceMeters,
            durationSeconds: post.durationSeconds ?? null,
            routeGeometry: null,
          });
        }
        setExistingImage(post.image || '');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const switchDirection = (nextDir) => {
    if (nextDir === direction) return;
    setDirection(nextDir);
    setRouteInfo(null);
    const defaultGate = CAMPUS_GATES[0];
    const defaultPt = CAMPUS_GATE_POINTS[defaultGate];
    if (nextDir === 'to_school') {
      setForm((f) => ({ ...f, from: CAMPUS_GATES.includes(f.to) ? '' : f.to, to: defaultGate }));
      setFromPoint(null);
      setToPoint(defaultPt);
    } else {
      setForm((f) => ({ ...f, from: defaultGate, to: CAMPUS_GATES.includes(f.from) ? '' : f.from }));
      setFromPoint(defaultPt);
      setToPoint(null);
    }
  };

  const calculateRoute = async (silent = false, signal) => {
    if (!fromPoint || !toPoint) return;
    setRouteBusy(true);
    try {
      const data = await mapFetch('/map/route', {
        method: 'POST',
        body: { fromPoint, toPoint },
        signal,
      });
      if (signal?.aborted) return;
      setRouteInfo(data);
      if (!silent) toast.ok(`Đã tính tuyến đường: ${(data.distanceMeters / 1000).toFixed(2)} km`);
    } catch (err) {
      if (!signal?.aborted && !silent) toast.error(err.message);
    } finally {
      if (!signal?.aborted) setRouteBusy(false);
    }
  };

  // Tự động tính quãng đường & vẽ tuyến mỗi khi đủ 2 ghim
  useEffect(() => {
    if (!fromPoint || !toPoint) return undefined;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      calculateRoute(true, ctrl.signal);
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [fromPoint?.latitude, fromPoint?.longitude, toPoint?.latitude, toPoint?.longitude]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (fromPoint) fd.append('fromPoint', JSON.stringify(fromPoint));
      if (toPoint) fd.append('toPoint', JSON.stringify(toPoint));
      if (routeInfo?.distanceMeters != null) fd.append('distanceMeters', String(routeInfo.distanceMeters));
      if (routeInfo?.durationSeconds != null) fd.append('durationSeconds', String(routeInfo.durationSeconds));
      if (file) fd.append('image', file);
      if (removeImage) fd.append('removeImage', 'true');

      if (isEdit) {
        const res = await postService.update(id, fd);
        rememberPendingPost(user?._id, res?.post);
        toast.ok('Đã cập nhật tin đăng (chờ quản trị viên duyệt lại)');
      } else {
        const res = await postService.create(fd);
        rememberPendingPost(user?._id, res?.post);
        toast.ok('Đã đăng tin thành công! Tin sẽ hiển thị sau khi được duyệt.');
      }
      navigate('/my-posts');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <div className="kn-page-title">
        <h1>{isEdit ? 'Sửa tin đăng' : 'Đăng tin đi chung'}</h1>
        <p>Chọn điểm xuất phát, điểm đến trên bản đồ hoặc nhập trực tiếp để tìm sinh viên đi chung.</p>
      </div>

      <ErrorBox message={error} />

      <div className="kn-two-col">
        <form className="kn-panel" onSubmit={onSubmit}>
          {!isEdit && (
            <div style={{ marginBottom: 18 }}>
              <span className="kn-muted" style={{ display: 'block', marginBottom: 8 }}>
                Loại tin *
              </span>
              <div className="kn-modes" style={{ margin: 0 }}>
                <button
                  type="button"
                  className={`kn-mode ${form.type === 'ride' ? 'active' : ''}`}
                  onClick={() => setField('type', 'ride')}
                >
                  <strong>Tôi có xe máy</strong>
                </button>
                <button
                  type="button"
                  className={`kn-mode ${form.type === 'request' ? 'active' : ''}`}
                  onClick={() => setField('type', 'request')}
                >
                  <strong>Tôi cần đi nhờ</strong>
                </button>
              </div>
            </div>
          )}

          <div style={{ marginBottom: 18 }}>
            <span className="kn-muted" style={{ display: 'block', marginBottom: 8 }}>
              Chiều di chuyển *
            </span>
            <div className="kn-modes" style={{ margin: 0 }}>
              <button
                type="button"
                className={`kn-mode ${direction === 'to_school' ? 'active' : ''}`}
                onClick={() => switchDirection('to_school')}
              >
                <strong>Đến trường</strong>
                <small>Từ khu vực ở Quy Nhơn → Cổng ĐH Quy Nhơn</small>
              </button>
              <button
                type="button"
                className={`kn-mode ${direction === 'from_school' ? 'active' : ''}`}
                onClick={() => switchDirection('from_school')}
              >
                <strong>Từ trường về</strong>
                <small>Từ Cổng ĐH Quy Nhơn → Khu vực ở Quy Nhơn</small>
              </button>
            </div>
          </div>

          <div className="kn-fields">
            {direction === 'to_school' ? (
              <>
                <label className="kn-field">
                  Khu vực xuất phát *
                  <input
                    required
                    maxLength={120}
                    placeholder="VD: Tháp Đôi, Hồ Đống Đa..."
                    value={form.from}
                    onChange={(e) => setField('from', e.target.value)}
                  />
                </label>
                <label className="kn-field">
                  Điểm đến (cổng ĐH Quy Nhơn) *
                  <select
                    required
                    value={CAMPUS_GATES.includes(form.to) ? form.to : CAMPUS_GATES[0]}
                    onChange={(e) => {
                      const gate = e.target.value;
                      setField('to', gate);
                      setToPoint(CAMPUS_GATE_POINTS[gate] || CAMPUS_GATE_POINTS[CAMPUS_GATES[0]]);
                      setRouteInfo(null);
                    }}
                  >
                    {CAMPUS_GATES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="kn-field">
                  Điểm xuất phát (cổng ĐH Quy Nhơn) *
                  <select
                    required
                    value={CAMPUS_GATES.includes(form.from) ? form.from : CAMPUS_GATES[0]}
                    onChange={(e) => {
                      const gate = e.target.value;
                      setField('from', gate);
                      setFromPoint(CAMPUS_GATE_POINTS[gate] || CAMPUS_GATE_POINTS[CAMPUS_GATES[0]]);
                      setRouteInfo(null);
                    }}
                  >
                    {CAMPUS_GATES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="kn-field">
                  Khu vực muốn về *
                  <input
                    required
                    maxLength={120}
                    placeholder="VD: Tháp Đôi, Hồ Đống Đa, Ghềnh Ráng..."
                    value={form.to}
                    onChange={(e) => setField('to', e.target.value)}
                  />
                </label>
              </>
            )}
          </div>

          <div style={{ margin: '18px 0', padding: 14, borderRadius: 12, background: 'var(--kn-bg)', border: '1px solid var(--kn-line)' }}>
            <div className="kn-card-head" style={{ marginBottom: 6 }}>
              <strong style={{ fontSize: 14 }}>
                {direction === 'to_school'
                  ? 'Chọn điểm xuất phát trên bản đồ (Điểm đến cố định tại cổng trường)'
                  : 'Chọn điểm muốn về trên bản đồ (Điểm xuất phát cố định tại cổng trường)'}
              </strong>
              <button
                type="button"
                className="kn-btn sm primary"
                disabled={!fromPoint || !toPoint || routeBusy}
                onClick={() => calculateRoute(false)}
              >
                {routeBusy ? 'Đang tính…' : 'Tính lại tuyến đường'}
              </button>
            </div>
            <LocationMap
              fromPoint={fromPoint}
              toPoint={toPoint}
              activeTarget={direction === 'to_school' ? 'from' : 'to'}
              lockFromPoint={direction === 'from_school'}
              lockToPoint={direction === 'to_school'}
              onFromPointChange={
                direction === 'to_school'
                  ? (pt) => {
                      setFromPoint(pt);
                      setRouteInfo(null);
                    }
                  : undefined
              }
              onToPointChange={
                direction === 'from_school'
                  ? (pt) => {
                      setToPoint(pt);
                      setRouteInfo(null);
                    }
                  : undefined
              }
              onFromAddress={direction === 'to_school' ? (addr) => setField('from', addr.slice(0, 120)) : undefined}
              onToAddress={direction === 'from_school' ? (addr) => setField('to', addr.slice(0, 120)) : undefined}
              routeGeometry={routeInfo?.routeGeometry || null}
              disabled={submitting}
            />

            <div className="kn-route-summary" role="status" aria-live="polite">
              {routeBusy ? (
                <span className="kn-muted">Đang tính khoảng cách và thời gian dự kiến…</span>
              ) : routeInfo?.distanceMeters != null ? (
                <div className="kn-route-stats">
                  <div>
                    <small>Khoảng cách dự kiến</small>
                    <strong>{(routeInfo.distanceMeters / 1000).toFixed(2)} km</strong>
                  </div>
                  <div>
                    <small>Thời gian di chuyển dự kiến</small>
                    <strong>
                      {routeInfo.durationSeconds != null
                        ? `${Math.max(1, Math.round(routeInfo.durationSeconds / 60))} phút`
                        : 'Đang cập nhật'}
                    </strong>
                  </div>
                </div>
              ) : (
                <span className="kn-muted">
                  {!fromPoint
                    ? 'Hãy bấm chọn Điểm xuất phát trên bản đồ để tự động tính khoảng cách và thời gian dự kiến.'
                    : !toPoint
                      ? 'Hãy bấm chọn Điểm đến trên bản đồ để tự động tính khoảng cách và thời gian dự kiến.'
                      : 'Bấm "Tính lại tuyến đường" để xem khoảng cách và thời gian dự kiến.'}
                </span>
              )}
            </div>
          </div>

          <div className="kn-fields">
            <label className="kn-field">
              Ngày đi *
              <input
                type="date"
                required
                min={todayInput(0)}
                value={form.date}
                onChange={(e) => setField('date', e.target.value)}
              />
            </label>
            <label className="kn-field">
              Giờ {form.type === 'ride' ? 'khởi hành' : 'mong muốn'} *
              <input
                type="time"
                required
                value={form.time}
                onChange={(e) => setField('time', e.target.value)}
              />
            </label>
            <label className="kn-field">
              Giờ cần có mặt tại trường (tùy chọn)
              <input
                type="time"
                value={form.targetArrivalTime}
                onChange={(e) => setField('targetArrivalTime', e.target.value)}
              />
            </label>

            {form.type === 'ride' && (
              <label className="kn-field">
                Dòng xe *
                <input
                  required
                  maxLength={80}
                  placeholder="VD: Honda Wave, Vision..."
                  value={form.vehicle}
                  onChange={(e) => setField('vehicle', e.target.value)}
                />
              </label>
            )}

            <label className="kn-field">
              Chi phí chia sẻ (đ/lượt, 0 = miễn phí)
              <input
                type="number"
                min={0}
                max={1000000}
                step={1000}
                value={form.cost}
                onChange={(e) => setField('cost', e.target.value)}
              />
            </label>

            <label className="kn-field span-2">
              Lời nhắn cho người đi cùng
              <textarea
                maxLength={500}
                placeholder="Điểm đón dự kiến, thời gian linh động..."
                value={form.note}
                onChange={(e) => setField('note', e.target.value)}
              />
            </label>

            <label className="kn-field span-2">
              Ảnh minh họa (xe / tuyến đường — tùy chọn, tối đa 5 MB)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setRemoveImage(false);
                }}
              />
            </label>
          </div>

          {existingImage && !removeImage && !file && (
            <div style={{ marginTop: 12 }}>
              <img src={existingImage} alt="Ảnh hiện tại" className="kn-post-img" style={{ maxHeight: 160 }} />
              <div className="kn-actions">
                <button type="button" className="kn-btn danger sm" onClick={() => setRemoveImage(true)}>
                  Xóa ảnh hiện tại
                </button>
              </div>
            </div>
          )}

          {form.type === 'ride' && (
            <label className="kn-check">
              <input
                type="checkbox"
                checked={form.helmet}
                onChange={(e) => setField('helmet', e.target.checked)}
              />
              Tôi có sẵn mũ bảo hiểm cho người đi cùng.
            </label>
          )}

          <div className="kn-actions end">
            <Link to="/my-posts" className="kn-btn">
              Hủy
            </Link>
            <button type="submit" className="kn-btn primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Đăng tin'}
            </button>
          </div>
        </form>

        <aside className="kn-aside">
          <h3>Lưu ý khi đăng tin</h3>
          <p>• Chỉ ghim khu vực đón công khai (KTX, ngã tư...), không ghim chính xác số phòng trọ.</p>
          <p>• Mỗi tin xe máy nhận tối đa 1 sinh viên đi chung.</p>
          <p>• Tin đăng mới hoặc sau khi sửa sẽ qua quản trị viên kiểm duyệt trước khi hiển thị công khai.</p>
        </aside>
      </div>
    </div>
  );
}
