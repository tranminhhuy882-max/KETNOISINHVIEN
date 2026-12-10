import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Các điểm tuyến đi chung xe khu vực Quy Nhơn (tọa độ chuẩn hóa trên canvas)
const NODES = [
  { id: 'uni', label: 'ĐH Quy Nhơn', x: 0.83, y: 0.48, main: true },
  { id: 'tranphu', label: 'Trần Phú', x: 0.77, y: 0.22 },
  { id: 'ghenhrang', label: 'Ghềnh Ráng', x: 0.88, y: 0.78 },
  { id: 'ngobay', label: 'Ngô Mây', x: 0.74, y: 0.68 },
  { id: 'phutai', label: 'Phú Tài', x: 0.08, y: 0.68 },
  { id: 'nhonbinh', label: 'Nhơn Bình', x: 0.12, y: 0.24 },
  { id: 'dongda', label: 'Đống Đa', x: 0.22, y: 0.46 },
];

const ROUTES = [
  ['tranphu', 'uni'],
  ['ngobay', 'uni'],
  ['ghenhrang', 'uni'],
  ['phutai', 'dongda'],
  ['nhonbinh', 'dongda'],
  ['dongda', 'tranphu'],
];

const SAFETY_SIGNALS = [
  {
    label: 'Xác thực email sinh viên',
    path: 'M10 1l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V4l8-3zm-1.2 11.4l4.7-4.7-1.1-1.1-3.6 3.6-1.6-1.6-1.1 1.1 2.7 2.7z',
  },
  {
    label: 'Báo cáo & khóa tài khoản vi phạm',
    path: 'M10 2a8 8 0 100 16 8 8 0 000-16zm1 4v5H9V6h2zm0 7v2H9v-2h2z',
  },
  {
    label: '1 xe máy · tối đa 1 người đi chung',
    path: 'M10 1a9 9 0 110 18 9 9 0 010-18zm0 4a3 3 0 100 6 3 3 0 000-6zm-5 10a5.5 5.5 0 0110 0H5z',
  },
  {
    label: 'Đánh giá sau khi hoàn tất chuyến',
    path: 'M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.9L10 15l-5.2 2.7 1-5.9-4.3-4.1 5.9-.9L10 1.5z',
  },
];

export function HandsHero({ onExplore }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let W = 0;
    let H = 0;
    let DPR = 1;
    let rafId = 0;
    let disposed = false;
    const t0 = performance.now();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      const rect = section.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width));
      H = Math.max(300, Math.round(rect.height));
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
    }

    function nodePos(id) {
      const n = NODES.find((item) => item.id === id);
      return { ...n, px: n.x * W, py: n.y * H };
    }

    // Đường bờ biển vịnh Quy Nhơn ở mép phải
    function isLand(nx, ny) {
      const coastX = 0.91 + 0.04 * Math.sin(ny * Math.PI * 1.4 - 0.5) - 0.03 * ny;
      return nx < coastX;
    }

    function render(sec) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const step = W < 640 ? 15 : 13;
      const cols = Math.ceil(W / step);
      const rows = Math.ceil(H / step);

      // 1. Lưới chấm LED bản đồ Quy Nhơn (chỉ chừa vùng chữ trung tâm)
      for (let j = 0; j < rows; j++) {
        const y = (j + 0.5) * step;
        const ny = y / H;
        for (let i = 0; i < cols; i++) {
          const x = (i + 0.5) * step;
          const nx = x / W;
          if (!isLand(nx, ny)) continue;

          const dx = (nx - 0.5) / 0.27;
          const dy = (ny - 0.48) / 0.44;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.85) continue;

          const edgeFade = Math.min(1, (dist - 0.85) / 0.35);
          const wave = 0.65 + 0.35 * Math.sin(sec * 1.5 + i * 0.35 + j * 0.25);
          const alpha = 0.28 * edgeFade * wave;

          ctx.fillStyle = `rgba(221, 240, 122, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (W < 680) return;

      // 2. Đường nối phát sáng giữa các khu vực và trường ĐH Quy Nhơn
      ROUTES.forEach(([fromId, toId], idx) => {
        const a = nodePos(fromId);
        const b = nodePos(toId);
        const mx = (a.px + b.px) / 2;
        const my = (a.py + b.py) / 2 - 22;

        ctx.strokeStyle = 'rgba(221, 240, 122, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.quadraticCurveTo(mx, my, b.px, b.py);
        ctx.stroke();
        ctx.setLineDash([]);

        // Điểm xe di chuyển phát sáng dọc tuyến
        const p = ((sec * 0.24 + idx * 0.19) % 1 + 1) % 1;
        const inv = 1 - p;
        const px = inv * inv * a.px + 2 * inv * p * mx + p * p * b.px;
        const py = inv * inv * a.py + 2 * inv * p * my + p * p * b.py;

        ctx.fillStyle = 'rgba(221, 240, 122, 0.35)';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ddf07a';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Điểm mốc nổi bật & nhãn khu vực
      ctx.font = '600 11.5px "Segoe UI", Arial, sans-serif';
      NODES.forEach((n, idx) => {
        const px = n.x * W;
        const py = n.y * H;
        const pulse = (Math.sin(sec * 2.4 + idx) + 1) * 0.5;

        ctx.fillStyle = n.main
          ? `rgba(221, 240, 122, ${(0.22 + pulse * 0.24).toFixed(3)})`
          : `rgba(221, 240, 122, ${(0.14 + pulse * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, n.main ? 13 + pulse * 6 : 8 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = n.main ? '#ddf07a' : '#a7f3d0';
        ctx.beginPath();
        ctx.arc(px, py, n.main ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = n.main ? '#ffffff' : 'rgba(236, 253, 245, 0.9)';
        ctx.fillText(n.label, px + 10, py + 4);
      });
    }

    let inView = true;

    function frame(now) {
      if (disposed || !inView) return;
      render((now - t0) / 1000);
      if (!reducedMotion) rafId = requestAnimationFrame(frame);
    }

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reducedMotion) render(0);
    });
    ro.observe(section);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !inView) {
          inView = true;
          if (!reducedMotion) rafId = requestAnimationFrame(frame);
        } else if (!visible) {
          inView = false;
          cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.05 },
    );
    io.observe(section);

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <section className="kn-hands-hero" ref={sectionRef} aria-label="Giới thiệu Kết Nối Sinh Viên">
      <canvas ref={canvasRef} className="kn-hands-canvas" aria-hidden="true" />
      <div className="kn-hands-mask" aria-hidden="true" />

      <div className="kn-hands-copy">
        <h1>
          <span>Kết nối</span> Sinh viên đi chung xe.
        </h1>
        <p>
          Tìm sinh viên cùng trường đi chung xe máy mỗi ngày — tiết kiệm chi phí, đúng giờ học và an toàn hơn.
        </p>

        <div className="kn-hands-actions">
          <div className="kn-cta-glow">
            <button type="button" className="kn-cta-pill" onClick={onExplore}>
              Tìm chuyến đi chung
            </button>
          </div>
          <Link to="/posts/new?type=ride" className="kn-cta-secondary">
            + Đăng tin có xe
          </Link>
        </div>

        <div className="kn-hands-strip" aria-label="Cam kết an toàn">
          {SAFETY_SIGNALS.map((item) => (
            <span key={item.label} className="kn-hands-item">
              <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
                <path d={item.path} />
              </svg>
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
