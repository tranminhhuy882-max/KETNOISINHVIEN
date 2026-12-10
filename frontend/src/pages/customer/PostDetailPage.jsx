import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MODERATION_STATUS, POST_STATUS, REQUEST_STATUS } from '../../constants/index.js';
import { conversationService, postService, requestService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { ReportModal } from '../../components/ReportModal.jsx';
import LocationMap, { mapFetch } from '../../components/LocationMap.jsx';

export function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => postService.get(id), [id]);

  const [reqMsg, setReqMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [routeGeometry, setRouteGeometry] = useState(null);
  const [baseRouteGeometry, setBaseRouteGeometry] = useState(null);
  const [pickupPoint, setPickupPoint] = useState(null);
  const [detourInfo, setDetourInfo] = useState(null);
  const [detourBusy, setDetourBusy] = useState(false);
  const [detourError, setDetourError] = useState('');

  const postForRoute = data?.post;
  useEffect(() => {
    setRouteGeometry(null);
    setBaseRouteGeometry(null);
    setPickupPoint(null);
    setDetourInfo(null);
    setDetourError('');
    if (!postForRoute?.fromPoint || !postForRoute?.toPoint) return undefined;
    const ctrl = new AbortController();
    mapFetch('/map/route', {
      method: 'POST',
      body: { fromPoint: postForRoute.fromPoint, toPoint: postForRoute.toPoint },
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!ctrl.signal.aborted) {
          setBaseRouteGeometry(r.routeGeometry || null);
          setRouteGeometry(r.routeGeometry || null);
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [postForRoute?._id, postForRoute?.fromPoint, postForRoute?.toPoint]);

  // Tính độ lệch tuyến (A -> X -> B) khi sinh viên chọn điểm đón X trên bản đồ
  useEffect(() => {
    if (!pickupPoint || !postForRoute?.fromPoint || !postForRoute?.toPoint) {
      setDetourInfo(null);
      setDetourError('');
      setDetourBusy(false);
      if (baseRouteGeometry) setRouteGeometry(baseRouteGeometry);
      return undefined;
    }
    const ctrl = new AbortController();
    setDetourBusy(true);
    setDetourError('');
    const timer = setTimeout(() => {
      mapFetch('/map/detour', {
        method: 'POST',
        body: {
          fromPoint: postForRoute.fromPoint,
          toPoint: postForRoute.toPoint,
          pickupPoint,
          baseDistanceMeters: postForRoute.distanceMeters,
          baseDurationSeconds: postForRoute.durationSeconds,
        },
        signal: ctrl.signal,
      })
        .then((res) => {
          if (ctrl.signal.aborted) return;
          setDetourInfo(res);
          if (res.routeGeometry) setRouteGeometry(res.routeGeometry);
        })
        .catch((err) => {
          if (!ctrl.signal.aborted) setDetourError(err.message || 'Không tính được độ lệch tuyến.');
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setDetourBusy(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [pickupPoint?.latitude, pickupPoint?.longitude]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loading />;
  if (error || !data?.post) {
    return (
      <div>
        <ErrorBox message={error || 'Không tìm thấy tin'} onRetry={reload} />
        <Link to="/" className="kn-btn">
          ← Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const { post, isOwner, myRequest, requests } = data;
  const author = post.author;

  const sendRequest = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    if (detourInfo?.status === 'off_route') {
      toast.error('Điểm đón lệch tuyến quá 2 km (không thuận đường). Hãy chọn điểm gần tuyến hơn.');
      return;
    }
    setBusy(true);
    try {
      await requestService.create({
        postId: post._id,
        message: reqMsg,
        pickupPoint: pickupPoint || undefined,
        pickupAddress: detourInfo?.pickupAddress || '',
        detourMeters: detourInfo?.detourMeters ?? null,
        detourSeconds: detourInfo?.detourSeconds ?? null,
        leg1DistanceMeters: detourInfo?.leg1DistanceMeters ?? null,
        leg1DurationSeconds: detourInfo?.leg1DurationSeconds ?? null,
        leg2DistanceMeters: detourInfo?.leg2DistanceMeters ?? null,
        leg2DurationSeconds: detourInfo?.leg2DurationSeconds ?? null,
      });
      toast.ok(post.type === 'ride' ? 'Đã gửi đề nghị đi chung kèm điểm đón' : 'Đã gửi đề nghị nhận chở chuyến này');
      setReqMsg('');
      setPickupPoint(null);
      setDetourInfo(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    if (!myRequest) return;
    setBusy(true);
    try {
      await requestService.withdraw(myRequest._id);
      toast.ok('Đã rút đề nghị');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleIncoming = async (reqId, action) => {
    setBusy(true);
    try {
      const res =
        action === 'accept' ? await requestService.accept(reqId) : await requestService.reject(reqId);
      toast.ok(action === 'accept' ? 'Đã chấp nhận và tạo lịch đi chung' : 'Đã từ chối đề nghị');
      if (action === 'accept' && res.conversationId) {
        navigate('/trips');
      } else {
        reload();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openChat = async (otherId) => {
    if (!user) return navigate('/login');
    try {
      const { conversationId } = await conversationService.open(otherId);
      navigate(`/messages/${conversationId}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const msToDepart = new Date(post.departAt).getTime() - Date.now();
  const pastCutoff = msToDepart <= 10 * 60 * 1000;
  const canRequest =
    !isOwner &&
    post.status === 'open' &&
    post.moderation === 'approved' &&
    !pastCutoff &&
    (!myRequest || !['pending', 'accepted'].includes(myRequest.status));

  return (
    <div>
      <Link to="/" className="kn-btn ghost" style={{ marginBottom: 12 }}>
        ← Quay lại tìm kiếm
      </Link>

      <div className="kn-page-title">
        <div className="kn-actions" style={{ marginTop: 0, marginBottom: 8 }}>
          <Badge variant={post.type === 'ride' ? '' : 'pending'}>
            {post.type === 'ride' ? 'Tin có xe' : 'Nhu cầu đi chung'}
          </Badge>
          <Badge variant={post.status === 'open' ? '' : 'neutral'}>{POST_STATUS[post.status]}</Badge>
          {post.moderation !== 'approved' && (
            <Badge variant={post.moderation === 'rejected' ? 'danger' : 'pending'}>
              {MODERATION_STATUS[post.moderation]}
            </Badge>
          )}
        </div>
        <h1>
          {post.from} → {post.to}
        </h1>
        <p>
          {post.time} · Ngày {formatDate(post.date)}
          {post.type === 'ride' && ` · ${post.vehicle}`}
        </p>
      </div>

      <div className="kn-two-col">
        <section className="kn-panel">
          <div className="kn-card-head">
            <Link to={`/users/${author._id}`} className="kn-person" style={{ color: 'inherit', textDecoration: 'none' }}>
              <Avatar user={author} tone />
              <div>
                <strong>{author.name}</strong>
                <small>{[author.faculty, author.year].filter(Boolean).join(' · ') || 'Sinh viên'}</small>
              </div>
            </Link>
            <Badge>
              {author.rating?.count > 0 ? `★ ${author.rating.avg} (${author.rating.count} đánh giá)` : 'Chưa có đánh giá'}
            </Badge>
          </div>

          {post.image && (
            <img src={post.image} alt="Ảnh minh họa chuyến đi" className="kn-post-img" loading="lazy" decoding="async" />
          )}

          <hr className="kn-sep" />
          <h3>Chi tiết hành trình</h3>
          <div className="kn-journey">
            <div>
              <strong>{post.from}</strong>
              <span>Khu vực xuất phát · {post.time}</span>
            </div>
            <div className="kn-road" />
            <div>
              <strong>{post.to}</strong>
              <span>Điểm đến · {formatDate(post.date)}</span>
            </div>
          </div>

          {post.type === 'ride' && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '10px 14px',
                  borderRadius: 12,
                  marginTop: 10,
                  marginBottom: 10,
                  fontSize: 13.5,
                  background: post.helmet ? '#e8f7ef' : '#fef7e6',
                  border: `1px solid ${post.helmet ? '#8fd3b0' : '#f3d189'}`,
                  color: post.helmet ? '#0f5132' : '#8a5300',
                }}
              >
                <strong>
                  {post.helmet
                    ? '✓ Có sẵn mũ bảo hiểm cho người đi cùng'
                    : '⚠ Không có sẵn mũ bảo hiểm — Bạn cần tự mang theo mũ'}
                </strong>
                <span>
                  Xe: <strong>{post.vehicle || 'Xe máy'}</strong>
                  {post.distanceMeters != null && ` · ${(post.distanceMeters / 1000).toFixed(2)} km`}
                </span>
              </div>
            </>
          )}

          {(post.fromPoint || post.toPoint) && (
            <div style={{ marginTop: 14 }}>
              {canRequest && post.fromPoint && post.toPoint && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    padding: '10px 12px',
                    marginBottom: 8,
                    borderRadius: 10,
                    background: '#fffbeb',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    fontSize: 13,
                  }}
                >
                  <span>
                    <strong>Chọn điểm đón (✕):</strong> Bấm trực tiếp trên bản đồ (hoặc kéo ghim cam) để đánh dấu nơi bạn muốn được đón.
                  </span>
                  {pickupPoint && (
                    <button
                      type="button"
                      className="kn-btn sm"
                      onClick={() => {
                        setPickupPoint(null);
                        setDetourInfo(null);
                        setDetourError('');
                      }}
                    >
                      Xóa điểm đón
                    </button>
                  )}
                </div>
              )}

              <LocationMap
                fromPoint={post.fromPoint}
                toPoint={post.toPoint}
                pickupPoint={pickupPoint || myRequest?.pickupPoint || null}
                onPickupPointChange={canRequest && post.fromPoint && post.toPoint ? setPickupPoint : undefined}
                routeGeometry={routeGeometry}
                readOnly
              />

              {detourBusy && (
                <p className="kn-muted" style={{ marginTop: 8 }}>
                  Đang tính quãng đường ghé đón (A → ✕ → B)…
                </p>
              )}
              {detourError && (
                <div className="kn-alert-error" style={{ marginTop: 8 }}>
                  {detourError}
                </div>
              )}
              {detourInfo && !detourBusy && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '10px 14px',
                    borderRadius: 12,
                    fontSize: 13.5,
                    background:
                      detourInfo.status === 'on_route'
                        ? '#e8f7ef'
                        : detourInfo.status === 'slight_detour'
                          ? '#fef7e6'
                          : '#fef2f2',
                    border: `1px solid ${
                      detourInfo.status === 'on_route'
                        ? '#8fd3b0'
                        : detourInfo.status === 'slight_detour'
                          ? '#f3d189'
                          : '#f5b5b5'
                    }`,
                    color:
                      detourInfo.status === 'on_route'
                        ? '#0f5132'
                        : detourInfo.status === 'slight_detour'
                          ? '#8a5300'
                          : '#991b1b',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>
                    {detourInfo.status === 'on_route' &&
                      `✓ Thuận đường (+${(detourInfo.detourMeters / 1000).toFixed(2)} km${
                        detourInfo.detourSeconds > 30 ? ` · +${Math.round(detourInfo.detourSeconds / 60)} phút` : ''
                      })`}
                    {detourInfo.status === 'slight_detour' &&
                      `⚠ Lệch nhẹ · Đi vòng thêm +${(detourInfo.detourMeters / 1000).toFixed(2)} km (+${Math.max(
                        1,
                        Math.round(detourInfo.detourSeconds / 60),
                      )} phút)`}
                    {detourInfo.status === 'off_route' &&
                      `✕ Không thuận đường (đi vòng thêm +${(detourInfo.detourMeters / 1000).toFixed(2)} km > 2 km)`}
                  </div>
                  <div style={{ marginTop: 4, color: '#1f2937' }}>
                    <strong>Điểm đón đã chọn:</strong> {detourInfo.pickupAddress}
                  </div>
                  {detourInfo.leg1DistanceMeters != null && detourInfo.leg2DistanceMeters != null && (
                    <div style={{ marginTop: 6, fontSize: 12.5, color: '#1f2937' }}>
                      <strong>Thời gian dự kiến (≤ 40 km/h nội đô Quy Nhơn):</strong> Từ điểm xuất phát đến điểm đón:{' '}
                      {(detourInfo.leg1DistanceMeters / 1000).toFixed(2)} km (~
                      {Math.max(1, Math.round(detourInfo.leg1DurationSeconds / 60))} phút) · Từ điểm đón đến trường:{' '}
                      {(detourInfo.leg2DistanceMeters / 1000).toFixed(2)} km (~
                      {Math.max(1, Math.round(detourInfo.leg2DurationSeconds / 60))} phút)
                    </div>
                  )}
                  {detourInfo.status === 'off_route' && (
                    <div style={{ marginTop: 4, fontSize: 12.5 }}>
                      Hãy kéo ghim ✕ về gần tuyến đường màu xanh hơn để có thể gửi đề nghị.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {post.note && (
            <>
              <hr className="kn-sep" />
              <h3>Lời nhắn</h3>
              <p style={{ marginTop: 6 }}>{post.note}</p>
            </>
          )}

          <div className="kn-notice">
            Điểm hẹn cụ thể được hai bên thống nhất trong mục Tin nhắn sau khi kết nối.
          </div>

          {isOwner && (
            <>
              <hr className="kn-sep" />
              <h3>
                {post.type === 'ride' ? 'Đề nghị đi chung nhận được' : 'Đề nghị nhận chở từ người có xe'} (
                {requests.length})
              </h3>
              {requests.length === 0 ? (
                <p className="kn-muted" style={{ marginTop: 8 }}>
                  Chưa có sinh viên nào gửi đề nghị cho tin này.
                </p>
              ) : (
                <div className="kn-list" style={{ marginTop: 12 }}>
                  {requests.map((r) => (
                    <div key={r._id} className="kn-card" style={{ padding: 14 }}>
                      <div className="kn-card-head">
                        <Link to={`/users/${r.sender?._id}`} className="kn-person" style={{ color: 'inherit' }}>
                          <Avatar user={r.sender} tone />
                          <div>
                            <strong>{r.sender?.name}</strong>
                            <small>{r.sender?.faculty}</small>
                          </div>
                        </Link>
                        <Badge variant={r.status === 'pending' ? 'pending' : r.status === 'rejected' ? 'danger' : ''}>
                          {REQUEST_STATUS[r.status]}
                        </Badge>
                      </div>
                      {r.pickupAddress && (
                        <div style={{ marginTop: 6, fontSize: 13 }}>
                          <strong>Điểm đón (✕):</strong> {r.pickupAddress}
                          {r.detourMeters != null && (
                            <span className="kn-muted">
                              {' '}
                              ({r.detourMeters <= 500 ? 'Thuận đường' : 'Đi vòng thêm'} +
                              {(r.detourMeters / 1000).toFixed(2)} km)
                            </span>
                          )}
                        </div>
                      )}
                      {r.message && <p style={{ marginTop: 8 }}>“{r.message}”</p>}
                      <div className="kn-actions">
                        {r.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              className="kn-btn primary sm"
                              disabled={busy}
                              onClick={() => handleIncoming(r._id, 'accept')}
                            >
                              Chấp nhận
                            </button>
                            <button
                              type="button"
                              className="kn-btn danger sm"
                              disabled={busy}
                              onClick={() => handleIncoming(r._id, 'reject')}
                            >
                              Từ chối
                            </button>
                          </>
                        )}
                        <button type="button" className="kn-btn sm" onClick={() => openChat(r.sender._id)}>
                          Nhắn tin
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <aside className="kn-panel">
          <span className="kn-muted">Chia sẻ chi phí</span>
          <div className="kn-price" style={{ fontSize: 28, marginTop: 4 }}>
            {formatMoney(post.cost)}
          </div>
          <p className="kn-muted" style={{ marginTop: 4 }}>
            {post.cost > 0 ? 'Cho một lượt đi · Thống nhất trực tiếp' : 'Không thu phí chia sẻ'}
          </p>

          <hr className="kn-sep" />

          {isOwner ? (
            <div className="kn-list">
              <p className="kn-muted">Đây là tin đăng của bạn.</p>
              {['open', 'hidden'].includes(post.status) && (
                <Link to={`/posts/${post._id}/edit`} className="kn-btn primary wide">
                  Sửa tin
                </Link>
              )}
              <Link to="/my-posts" className="kn-btn wide">
                Quản lý tin của tôi
              </Link>
            </div>
          ) : (
            <div className="kn-list">
              {myRequest && (
                <div className="kn-notice" style={{ margin: 0 }}>
                  Trạng thái đề nghị của bạn: <strong>{REQUEST_STATUS[myRequest.status]}</strong>
                  {myRequest.status === 'pending' && (
                    <div className="kn-actions">
                      <button type="button" className="kn-btn danger sm" disabled={busy} onClick={withdraw}>
                        Rút đề nghị
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!isOwner && post.status === 'open' && pastCutoff && (
                <div className="kn-notice" style={{ margin: 0 }}>
                  {msToDepart <= 0
                    ? 'Chuyến đi đã qua giờ khởi hành và tự động đóng do chưa có người ghép.'
                    : 'Chuyến đi sắp khởi hành (còn dưới 10 phút) — đã ngừng nhận kết nối mới.'}
                </div>
              )}

              {canRequest && (
                <form onSubmit={sendRequest} className="kn-list">
                  <label className="kn-field">
                    {post.type === 'ride'
                      ? 'Lời nhắn cho người có xe'
                      : 'Lời nhắn cho người cần đi nhờ (dòng xe, mũ bảo hiểm...)'}
                    <textarea
                      value={reqMsg}
                      onChange={(e) => setReqMsg(e.target.value)}
                      maxLength={300}
                      placeholder={
                        post.type === 'ride'
                          ? 'VD: Mình chờ ở cổng KTX B trước 7h nhé!'
                          : 'VD: Mình có xe máy và dư 1 mũ, đón bạn đúng giờ nhé!'
                      }
                    />
                  </label>
                  {detourInfo && (
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        fontSize: 12.5,
                        background: detourInfo.status === 'off_route' ? '#fef2f2' : '#f5fcf8',
                        border: `1px solid ${detourInfo.status === 'off_route' ? '#f5b5b5' : '#8fd3b0'}`,
                      }}
                    >
                      <strong>Điểm đón (✕):</strong> {detourInfo.pickupAddress}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="kn-btn primary wide"
                    disabled={busy || detourBusy || detourInfo?.status === 'off_route'}
                  >
                    {busy
                      ? 'Đang gửi...'
                      : detourBusy
                        ? 'Đang kiểm tra điểm đón...'
                        : detourInfo?.status === 'off_route'
                          ? 'Điểm đón không thuận đường (> 2 km)'
                          : !user
                            ? 'Đăng nhập để kết nối'
                            : post.type === 'ride'
                              ? 'Chọn chuyến đi này'
                              : 'Kết nối · Nhận chở chuyến này'}
                  </button>
                </form>
              )}

              <button type="button" className="kn-btn wide" onClick={() => openChat(author._id)}>
                Nhắn tin cho {author.name.split(' ').at(-1)}
              </button>
              <Link to={`/users/${author._id}`} className="kn-btn ghost wide">
                Xem hồ sơ & đánh giá
              </Link>
              {user && (
                <button type="button" className="kn-btn ghost wide" onClick={() => setReportOpen(true)}>
                  Báo cáo tin này
                </button>
              )}
            </div>
          )}
        </aside>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetUserId={author._id}
        postId={post._id}
        targetLabel={`Tin "${post.from} → ${post.to}" của ${author.name}`}
      />
    </div>
  );
}
