import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TRIP_STATUS } from '../../constants/index.js';
import { conversationService, requestService, tripService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatDateTime, formatMoney } from '../../utils/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { Modal } from '../../components/Modal.jsx';
import { ReportModal } from '../../components/ReportModal.jsx';
import LocationMap from '../../components/LocationMap.jsx';

const fmtHHMM = (d) =>
  new Date(d).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

function calcLateImpact(trip, minutes, refMs = Date.now()) {
  if (!trip || !minutes) return null;
  const departMs = new Date(trip.departAt).getTime();
  const leg1Sec = trip.leg1DurationSeconds ?? 0;
  const leg2Sec = trip.leg2DurationSeconds ?? 480;
  const basePickupMs = Math.max(refMs, departMs + leg1Sec * 1000);
  const newPickupMs = basePickupMs + Number(minutes) * 60000;
  const newArrivalMs = newPickupMs + leg2Sec * 1000;
  const targetMs = trip.targetArrivalAt ? new Date(trip.targetArrivalAt).getTime() : null;
  const overMinutes = targetMs ? Math.ceil((newArrivalMs - targetMs) / 60000) : 0;
  return {
    newPickupMs,
    newArrivalMs,
    targetMs,
    overMinutes,
    willBeLateForSchool: Boolean(targetMs && newArrivalMs > targetMs),
  };
}

export function TripsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const [tripRes, recvRes] = await Promise.all([tripService.list(), requestService.received()]);
    return {
      trips: tripRes?.trips || [],
      pendingRequests: (recvRes?.requests || []).filter((r) => r.status === 'pending'),
    };
  }, []);
  const trips = data?.trips || [];
  const pendingRequests = data?.pendingRequests || [];

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState(null);
  const [openMapReqId, setOpenMapReqId] = useState(null);

  const [lateTrip, setLateTrip] = useState(null);
  const [lateMinutes, setLateMinutes] = useState(10);
  const [lateNote, setLateNote] = useState('');

  const [cancelTrip, setCancelTrip] = useState(null);
  const [cancelType, setCancelType] = useState('normal'); // 'normal' | 'no_show'
  const [cancelReason, setCancelReason] = useState('');
  const [proofFile, setProofFile] = useState(null);

  const [reviewTrip, setReviewTrip] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reportTarget, setReportTarget] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleRequestAction = async (reqId, action) => {
    setBusyId(reqId);
    try {
      if (action === 'accept') {
        await requestService.accept(reqId);
        toast.ok('Đã chấp nhận và tạo lịch đi chung!');
      } else {
        await requestService.reject(reqId);
        toast.ok('Đã từ chối đề nghị');
      }
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const openChat = async (userId) => {
    try {
      const { conversationId } = await conversationService.open(userId);
      navigate(`/messages/${conversationId}`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleComplete = async (trip) => {
    setBusyId(trip._id);
    try {
      await tripService.complete(trip._id);
      toast.ok('Đã xác nhận hoàn tất chuyến đi. Bạn có thể đánh giá người đi cùng.');
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const submitLate = async (e) => {
    e.preventDefault();
    if (!lateTrip) return;
    setBusyId(lateTrip._id);
    try {
      await tripService.reportLate(lateTrip._id, { minutes: Number(lateMinutes), note: lateNote });
      toast.ok(`Đã gửi yêu cầu xin trễ ${lateMinutes} phút — đang chờ đối phương xác nhận`);
      setLateTrip(null);
      setLateNote('');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRespondLate = async (trip, decision) => {
    setBusyId(trip._id);
    try {
      await tripService.respondLate(trip._id, decision);
      toast.ok(decision === 'accepted' ? 'Đã xác nhận đồng ý chờ đối phương' : 'Đã báo không thể chờ thêm');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openCancelModal = (trip, presetType = 'normal', customReason = '') => {
    setCancelTrip(trip);
    setCancelType(presetType);
    setCancelReason(
      customReason ||
        (presetType === 'no_show'
          ? 'Đã có mặt tại điểm đón nhưng chờ không thấy đối phương ra, cần đi kịp giờ học.'
          : ''),
    );
    setProofFile(null);
  };

  const submitCancel = async (e) => {
    e.preventDefault();
    if (!cancelTrip) return;
    if (cancelType === 'no_show' && !proofFile) {
      toast.error('Vui lòng chụp hoặc tải ảnh minh chứng tại điểm đón.');
      return;
    }
    setBusyId(cancelTrip._id);
    try {
      if (cancelType === 'no_show') {
        const fd = new FormData();
        fd.append('cancelType', 'no_show');
        fd.append('reason', cancelReason);
        fd.append('proof', proofFile);
        await tripService.cancel(cancelTrip._id, fd);
      } else {
        await tripService.cancel(cancelTrip._id, { cancelType: 'normal', reason: cancelReason });
      }
      toast.ok('Đã hủy lịch đi chung và gửi thông báo cho người còn lại');
      setCancelTrip(null);
      setCancelReason('');
      setProofFile(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTrip) return;
    setBusyId(reviewTrip._id);
    try {
      await tripService.review(reviewTrip._id, { rating: Number(rating), comment });
      toast.ok('Đã gửi đánh giá người đi cùng');
      setReviewTrip(null);
      setRating(5);
      setComment('');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const isUnder30Min =
    cancelTrip && new Date(cancelTrip.departAt).getTime() - nowMs < 30 * 60 * 1000;

  return (
    <div>
      <div className="kn-page-title">
        <h1>Lịch đi chung của tôi</h1>
        <p>
          Theo dõi chuyến đã xác nhận, mốc thời gian rời điểm đón (≤ 40 km/h nội đô Quy Nhơn), báo trễ, hoàn tất hoặc hủy lịch.
        </p>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      {!loading && pendingRequests.length > 0 && (
        <section style={{ marginBottom: 22 }}>
          <div className="kn-section-head" style={{ marginBottom: 12 }}>
            <div>
              <h2>Đề nghị kết nối đang chờ bạn xác nhận ({pendingRequests.length})</h2>
              <span className="kn-muted">Bấm chấp nhận để xác nhận chuyến đi và thêm vào lịch đi chung.</span>
            </div>
          </div>
          <div className="kn-list">
            {pendingRequests.map((r) => (
              <article
                key={r._id}
                className="kn-card"
                style={{ borderColor: '#8fd3b0', background: '#f5fcf8' }}
              >
                <div className="kn-card-head">
                  <Link to={`/users/${r.sender?._id}`} className="kn-person" style={{ color: 'inherit' }}>
                    <Avatar user={r.sender} tone />
                    <div>
                      <strong>{r.sender?.name}</strong>
                      <small>{r.sender?.faculty || 'Sinh viên'}</small>
                    </div>
                  </Link>
                  <Badge variant="pending">Chờ bạn xác nhận</Badge>
                </div>
                <p style={{ marginTop: 10 }}>
                  <strong>
                    {r.post?.from} → {r.post?.to}
                  </strong>{' '}
                  <span className="kn-muted">
                    ({r.post?.time} · {formatDate(r.post?.date)})
                  </span>
                </p>
                {r.pickupAddress && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: r.detourMeters != null && r.detourMeters > 500 ? '#fef7e6' : '#e8f7ef',
                      border: `1px solid ${r.detourMeters != null && r.detourMeters > 500 ? '#f3d189' : '#8fd3b0'}`,
                      fontSize: 13,
                    }}
                  >
                    <strong>Điểm đón (✕):</strong> {r.pickupAddress}
                    {r.detourMeters != null && (
                      <span style={{ marginLeft: 6, fontWeight: 600 }}>
                        · {r.detourMeters <= 500 ? 'Thuận đường' : 'Đi vòng thêm'} +
                        {(r.detourMeters / 1000).toFixed(2)} km
                      </span>
                    )}
                    {r.leg1DurationSeconds != null && r.leg2DurationSeconds != null && (
                      <div style={{ marginTop: 4, fontSize: 12.5 }}>
                        Từ điểm xuất phát đến điểm đón: ~{Math.max(1, Math.round(r.leg1DurationSeconds / 60))} phút · Từ
                        điểm đón đến trường: ~{Math.max(1, Math.round(r.leg2DurationSeconds / 60))} phút (≤ 40 km/h)
                      </div>
                    )}
                  </div>
                )}
                {r.message && <p style={{ marginTop: 6 }}>“{r.message}”</p>}
                {r.pickupPoint?.latitude != null && openMapReqId === r._id && (
                  <div style={{ marginTop: 10 }}>
                    <LocationMap
                      fromPoint={r.post?.fromPoint || null}
                      toPoint={r.post?.toPoint || null}
                      pickupPoint={r.pickupPoint}
                      readOnly
                    />
                  </div>
                )}
                <div className="kn-actions">
                  <button
                    type="button"
                    className="kn-btn primary sm"
                    disabled={busyId === r._id}
                    onClick={() => handleRequestAction(r._id, 'accept')}
                  >
                    Chấp nhận & Tạo lịch
                  </button>
                  <button
                    type="button"
                    className="kn-btn danger sm"
                    disabled={busyId === r._id}
                    onClick={() => handleRequestAction(r._id, 'reject')}
                  >
                    Từ chối
                  </button>
                  {r.pickupPoint?.latitude != null && (
                    <button
                      type="button"
                      className="kn-btn sm"
                      onClick={() => setOpenMapReqId((curr) => (curr === r._id ? null : r._id))}
                    >
                      {openMapReqId === r._id ? 'Ẩn bản đồ' : 'Xem điểm đón trên bản đồ'}
                    </button>
                  )}
                  {r.sender?._id && (
                    <button type="button" className="kn-btn sm" onClick={() => openChat(r.sender._id)}>
                      Nhắn tin
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <Loading />
      ) : trips.length === 0 ? (
        <div className="kn-empty">
          <p>Bạn chưa có lịch đi chung nào.</p>
          <div className="kn-actions" style={{ justifyContent: 'center' }}>
            <Link to="/" className="kn-btn primary">
              Tìm người đi chung
            </Link>
          </div>
        </div>
      ) : (
        <div className="kn-list">
          {trips.map((t) => {
            const partner = t.role === 'driver' ? t.passenger : t.driver;
            const departMs = new Date(t.departAt).getTime();
            const past = departMs <= nowMs;
            const variant =
              t.status === 'confirmed' ? '' : t.status === 'completed' ? 'neutral' : 'danger';

            // Tính giờ đến đón dự kiến & mốc rời điểm đón muộn nhất (tốc độ tối đa 40 km/h nội đô Quy Nhơn)
            let timingBox = null;
            if (t.status === 'confirmed' && t.targetArrivalAt) {
              const targetMs = new Date(t.targetArrivalAt).getTime();
              const leg1Sec = t.leg1DurationSeconds ?? 0;
              const leg2Sec = t.leg2DurationSeconds ?? 480;
              const approvedLateMs =
                t.lateNotice?.status === 'accepted' && t.lateNotice?.minutes
                  ? t.lateNotice.minutes * 60000
                  : 0;
              const etaPickupMs = departMs + leg1Sec * 1000 + approvedLateMs;
              const leavePickupMs = targetMs - leg2Sec * 1000;
              const minsLeftToLeave = Math.ceil((leavePickupMs - nowMs) / 60000);
              const isNear = departMs - nowMs <= 60 * 60 * 1000;
              const leg2Min = Math.max(1, Math.round(leg2Sec / 60));

              const etaLine =
                t.role === 'passenger'
                  ? `${partner?.name || 'Người có xe'} xuất phát lúc ${fmtHHMM(departMs)} và dự kiến sẽ đến đón bạn lúc ${fmtHHMM(etaPickupMs)}.`
                  : `Bạn xuất phát lúc ${fmtHHMM(departMs)} và dự kiến sẽ đến điểm đón lúc ${fmtHHMM(etaPickupMs)}.`;

              let tone = 'ok';
              let deadlineLine = `Sau khi đến điểm đón, cần khởi hành trước ${fmtHHMM(leavePickupMs)} để kịp đến trường lúc ${fmtHHMM(targetMs)} (từ điểm đón đến trường mất khoảng ${leg2Min} phút, tối đa 40 km/h).`;
              if (isNear && minsLeftToLeave <= 0) {
                tone = 'danger';
                deadlineLine = `⛔ Đã quá thời gian chờ an toàn! Nếu không khởi hành ngay từ điểm đón sẽ không kịp đến trường lúc ${fmtHHMM(targetMs)} (giới hạn ≤ 40 km/h nội đô).`;
              } else if (isNear && minsLeftToLeave <= 5) {
                tone = 'warn';
                deadlineLine = `⚠ Thời gian chờ sắp hết! Còn ${minsLeftToLeave} phút nữa phải khởi hành từ điểm đón để kịp đến trường lúc ${fmtHHMM(targetMs)}.`;
              }
              timingBox = { tone, etaLine, deadlineLine };
            }

            return (
              <article key={t._id} className="kn-card">
                <div className="kn-card-head">
                  <div>
                    <h3>
                      {t.from} → {t.to}
                    </h3>
                    <p className="kn-muted" style={{ marginTop: 4 }}>
                      {formatDateTime(t.departAt)} · {formatMoney(t.cost)} · Vai trò:{' '}
                      <strong>{t.role === 'driver' ? 'Người có xe' : 'Người đi chung'}</strong>
                    </p>
                    {t.pickupAddress && (
                      <p style={{ marginTop: 4, fontSize: 13.5, color: '#14624a' }}>
                        <strong>Điểm đón:</strong> {t.pickupAddress}
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Badge variant={variant}>{TRIP_STATUS[t.status]}</Badge>
                    {t.autoCompleted && <Badge variant="neutral">Tự hoàn tất (2h)</Badge>}
                    {t.status === 'cancelled' && t.cancelType === 'late_cancel' && (
                      <Badge variant="pending">Hủy sát giờ (&lt; 30p)</Badge>
                    )}
                    {t.status === 'cancelled' && t.cancelType === 'no_show' && (
                      <Badge variant="danger">Không đến điểm đón</Badge>
                    )}
                  </div>
                </div>

                {timingBox && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 12,
                      fontSize: 13,
                      lineHeight: 1.45,
                      background:
                        timingBox.tone === 'danger'
                          ? '#fef2f2'
                          : timingBox.tone === 'warn'
                            ? '#fef7e6'
                            : '#f5fcf8',
                      border: `1px solid ${
                        timingBox.tone === 'danger'
                          ? '#f5b5b5'
                          : timingBox.tone === 'warn'
                            ? '#f3d189'
                            : '#b9e3cc'
                      }`,
                      color:
                        timingBox.tone === 'danger'
                          ? '#991b1b'
                          : timingBox.tone === 'warn'
                            ? '#8a5300'
                            : '#0f5132',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{timingBox.etaLine}</div>
                    <div style={{ marginTop: 4 }}>{timingBox.deadlineLine}</div>
                    {t.role === 'passenger' && (
                      <div style={{ marginTop: 4, fontSize: 12.5, opacity: 0.9 }}>
                        Lưu ý: Bạn cần chủ động có mặt chờ sẵn tại điểm đón trước giờ hẹn.
                      </div>
                    )}
                  </div>
                )}

                {t.status === 'confirmed' && t.lateNotice?.minutes && (() => {
                  const lateImpact = calcLateImpact(
                    t,
                    t.lateNotice.minutes,
                    t.lateNotice.reportedAt ? new Date(t.lateNotice.reportedAt).getTime() : nowMs,
                  );
                  const isSender = String(t.lateNotice.reportedBy) === String(user?._id);
                  const isDanger = t.lateNotice.status === 'rejected' || (t.lateNotice.status === 'pending' && lateImpact?.willBeLateForSchool);
                  return (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '10px 12px',
                        borderRadius: 12,
                        background:
                          t.lateNotice.status === 'accepted'
                            ? '#e8f7ef'
                            : isDanger
                              ? '#fef2f2'
                              : '#fef7e6',
                        border: `1px solid ${
                          t.lateNotice.status === 'accepted'
                            ? '#8fd3b0'
                            : isDanger
                              ? '#f5b5b5'
                              : '#f3d189'
                        }`,
                        color:
                          t.lateNotice.status === 'accepted'
                            ? '#0f5132'
                            : isDanger
                              ? '#991b1b'
                              : '#8a5300',
                        fontSize: 13,
                      }}
                    >
                      <div>
                        <strong>
                          {isSender
                            ? `Bạn đã xin đến trễ ${t.lateNotice.minutes} phút`
                            : `${partner?.name || 'Đối phương'} xin đến trễ ${t.lateNotice.minutes} phút`}
                        </strong>
                        {t.lateNotice.note ? ` — "${t.lateNotice.note}"` : ''}
                      </div>

                      {lateImpact?.willBeLateForSchool && t.lateNotice.status !== 'rejected' && (
                        <div style={{ marginTop: 6, fontWeight: 700, color: '#991b1b' }}>
                          ⛔ Cảnh báo không kịp đến trường: Nếu chờ thêm {t.lateNotice.minutes} phút sẽ đến trường lúc{' '}
                          {fmtHHMM(lateImpact.newArrivalMs)} (trễ {lateImpact.overMinutes} phút so với mốc{' '}
                          {fmtHHMM(lateImpact.targetMs)}, giới hạn ≤ 40 km/h).
                        </div>
                      )}

                      {t.lateNotice.status === 'pending' && !isSender && (
                        <div className="kn-actions" style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="kn-btn primary sm"
                            disabled={busyId === t._id}
                            onClick={() => handleRespondLate(t, 'accepted')}
                          >
                            {lateImpact?.willBeLateForSchool ? 'Vẫn đồng ý chờ' : 'Đồng ý chờ'}
                          </button>
                          <button
                            type="button"
                            className="kn-btn sm"
                            disabled={busyId === t._id}
                            onClick={() => handleRespondLate(t, 'rejected')}
                          >
                            Không thể chờ
                          </button>
                          <button
                            type="button"
                            className="kn-btn danger sm"
                            disabled={busyId === t._id}
                            onClick={() =>
                              openCancelModal(
                                t,
                                'normal',
                                `Đối phương xin đến trễ ${t.lateNotice.minutes} phút, không kịp giờ đến trường.`,
                              )
                            }
                          >
                            Không thể chờ & Hủy lịch
                          </button>
                        </div>
                      )}
                      {t.lateNotice.status === 'pending' && isSender && (
                        <div style={{ marginTop: 4, fontSize: 12.5 }}>Đang chờ đối phương xác nhận...</div>
                      )}
                      {t.lateNotice.status === 'accepted' && (
                        <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 600 }}>
                          ✓ Đã xác nhận đồng ý chờ thêm {t.lateNotice.minutes} phút.
                        </div>
                      )}
                      {t.lateNotice.status === 'rejected' && (
                        <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 600 }}>
                          ✕ Không thể chờ thêm — hai bên vui lòng trao đổi lại hoặc hủy lịch sớm.
                        </div>
                      )}
                    </div>
                  );
                })()}

                {partner && (
                  <div style={{ marginTop: 12 }}>
                    <Link to={`/users/${partner._id}`} className="kn-person" style={{ color: 'inherit' }}>
                      <Avatar user={partner} tone />
                      <div>
                        <strong>Đi cùng: {partner.name}</strong>
                        <small>{partner.faculty || 'Sinh viên'}</small>
                      </div>
                    </Link>
                  </div>
                )}

                {t.status === 'cancelled' && t.cancelReason && (
                  <div className="kn-alert-error" style={{ marginTop: 12, marginBottom: 0 }}>
                    <div>
                      <strong>Lý do hủy:</strong> {t.cancelReason}
                    </div>
                    {t.cancelProofImage && (
                      <div style={{ marginTop: 8 }}>
                        <a href={t.cancelProofImage} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                          Xem ảnh minh chứng tại điểm đón ↗
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="kn-actions">
                  {partner && (
                    <button type="button" className="kn-btn sm" onClick={() => openChat(partner._id)}>
                      Nhắn tin
                    </button>
                  )}
                  {t.status === 'confirmed' && (
                    <button
                      type="button"
                      className="kn-btn sm"
                      disabled={busyId === t._id}
                      onClick={() => {
                        setLateTrip(t);
                        setLateMinutes(10);
                        setLateNote('');
                      }}
                    >
                      Báo đến trễ
                    </button>
                  )}
                  {t.status === 'confirmed' && past && (
                    <button
                      type="button"
                      className="kn-btn primary sm"
                      disabled={busyId === t._id}
                      onClick={() => handleComplete(t)}
                    >
                      Xác nhận hoàn tất
                    </button>
                  )}
                  {t.status === 'confirmed' && (
                    <button
                      type="button"
                      className="kn-btn danger sm"
                      disabled={busyId === t._id}
                      onClick={() => openCancelModal(t, timingBox?.tone === 'danger' ? 'no_show' : 'normal')}
                    >
                      Hủy lịch
                    </button>
                  )}
                  {t.status === 'completed' && !t.reviewed && (
                    <button
                      type="button"
                      className="kn-btn primary sm"
                      onClick={() => {
                        setReviewTrip(t);
                        setRating(5);
                        setComment('');
                      }}
                    >
                      Đánh giá người đi cùng
                    </button>
                  )}
                  {t.status === 'completed' && t.reviewed && <Badge>Đã đánh giá</Badge>}
                  {partner && (
                    <button
                      type="button"
                      className="kn-btn ghost sm"
                      onClick={() => setReportTarget({ user: partner, tripId: t._id })}
                    >
                      Báo cáo
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(lateTrip)} title="Báo đến trễ cho người đi cùng" onClose={() => setLateTrip(null)}>
        <form onSubmit={submitLate} className="kn-list">
          <p className="kn-muted">
            Hệ thống sẽ nhắn tự động và bật thẻ thông báo giữa màn hình cho người đi cùng biết ngay.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                className={`kn-btn sm ${lateMinutes === m ? 'primary' : ''}`}
                onClick={() => setLateMinutes(m)}
              >
                Trễ {m} phút
              </button>
            ))}
          </div>
          {lateTrip && (() => {
            const preview = calcLateImpact(lateTrip, lateMinutes, nowMs);
            if (!preview?.targetMs) return null;
            return (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  fontSize: 13,
                  background: preview.willBeLateForSchool ? '#fef2f2' : '#e8f7ef',
                  border: `1px solid ${preview.willBeLateForSchool ? '#f5b5b5' : '#8fd3b0'}`,
                  color: preview.willBeLateForSchool ? '#991b1b' : '#0f5132',
                }}
              >
                {preview.willBeLateForSchool ? (
                  <>
                    <strong>⚠ Cảnh báo không kịp đến trường:</strong> Nếu trễ thêm {lateMinutes} phút, dự kiến đến
                    trường lúc <strong>{fmtHHMM(preview.newArrivalMs)}</strong> (trễ {preview.overMinutes} phút so với
                    mốc {fmtHHMM(preview.targetMs)}). Bạn nên cân nhắc Hủy lịch sớm nếu đối phương cần đúng giờ.
                  </>
                ) : (
                  <>
                    ✓ Dự kiến đến trường lúc <strong>{fmtHHMM(preview.newArrivalMs)}</strong> (vẫn kịp mốc{' '}
                    {fmtHHMM(preview.targetMs)}).
                  </>
                )}
              </div>
            );
          })()}
          <label className="kn-field">
            Ghi chú ngắn (tùy chọn)
            <input
              maxLength={200}
              value={lateNote}
              onChange={(e) => setLateNote(e.target.value)}
              placeholder="VD: Đang kẹt đèn đỏ ngã tư Ngô Mây, mình tới liền..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setLateTrip(null)}>
              Đóng
            </button>
            <button type="submit" className="kn-btn primary" disabled={busyId === lateTrip?._id}>
              Gửi thông báo trễ
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(cancelTrip)} title="Hủy lịch đi chung" onClose={() => setCancelTrip(null)}>
        <form onSubmit={submitCancel} className="kn-list">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`kn-btn sm ${cancelType === 'normal' ? 'primary' : ''}`}
              onClick={() => {
                setCancelType('normal');
                setCancelReason('');
              }}
            >
              Hủy bình thường
            </button>
            <button
              type="button"
              className={`kn-btn sm ${cancelType === 'no_show' ? 'danger' : ''}`}
              onClick={() => {
                setCancelType('no_show');
                setCancelReason('Đã có mặt tại điểm đón nhưng chờ không thấy đối phương ra, cần đi kịp giờ học.');
              }}
            >
              Đối phương không đến điểm đón (kèm ảnh)
            </button>
          </div>

          {cancelType === 'normal' && isUnder30Min && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                background: '#fef7e6',
                border: '1px solid #f3d189',
                color: '#8a5300',
                fontSize: 13,
              }}
            >
              <strong>Lưu ý (Cách A — mốc 30 phút):</strong> Chuyến đi còn dưới 30 phút. Bạn vẫn có thể hủy nếu có việc đột xuất, nhưng lịch sử sẽ gắn nhãn <strong>Hủy sát giờ</strong>.
            </div>
          )}

          {cancelType === 'no_show' && (
            <label className="kn-field">
              Ảnh chụp minh chứng tại điểm đón * (bắt buộc)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                capture="environment"
                required
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
              />
              <small className="kn-muted">
                Chụp rõ khu vực điểm đón để xác nhận bạn đã có mặt đúng hẹn, tránh tranh chấp bùng chuyến.
              </small>
            </label>
          )}

          <label className="kn-field">
            Lý do hủy * (tối thiểu 5 ký tự)
            <textarea
              required
              minLength={5}
              maxLength={300}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="VD: Mình bị đổi lịch học đột xuất..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setCancelTrip(null)}>
              Đóng
            </button>
            <button type="submit" className="kn-btn danger" disabled={busyId === cancelTrip?._id}>
              Xác nhận hủy
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reviewTrip)} title="Đánh giá người đi cùng" onClose={() => setReviewTrip(null)}>
        <form onSubmit={submitReview} className="kn-list">
          <label className="kn-field">
            Mức độ hài lòng *
            <select value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value={5}>★★★★★ 5 sao — Rất hài lòng</option>
              <option value={4}>★★★★☆ 4 sao — Hài lòng</option>
              <option value={3}>★★★☆☆ 3 sao — Bình thường</option>
              <option value={2}>★★☆☆☆ 2 sao — Chưa tốt</option>
              <option value={1}>★☆☆☆☆ 1 sao — Không hài lòng</option>
            </select>
          </label>
          <label className="kn-field">
            Nhận xét
            <textarea
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Đúng giờ, thân thiện, chạy xe cẩn thận..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setReviewTrip(null)}>
              Hủy
            </button>
            <button type="submit" className="kn-btn primary" disabled={busyId === reviewTrip?._id}>
              Gửi đánh giá
            </button>
          </div>
        </form>
      </Modal>

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetUserId={reportTarget?.user?._id}
        tripId={reportTarget?.tripId}
        targetLabel={reportTarget?.user?.name}
      />
    </div>
  );
}
