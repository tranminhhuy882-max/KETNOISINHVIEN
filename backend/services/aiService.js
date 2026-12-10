import mongoose from 'mongoose';
import { Post } from '../models/Post.js';

const DEFAULT_MODEL = 'gemini-flash-lite-latest';
const FALLBACK_MODELS = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
const ALLOWED_RECOMMENDATIONS = new Set(['approve', 'review', 'reject']);
const ALLOWED_RISKS = new Set(['low', 'medium', 'high']);

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

function geminiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'your_gemini_api_key_here') {
    fail(
      503,
      'Chưa cấu hình GEMINI_API_KEY trong backend/.env. Quản trị viên vẫn có thể kiểm duyệt thủ công bình thường.'
    );
  }
  return key;
}

function buildPrompt(post) {
  const typeLabel = post.type === 'ride' ? 'Tôi có xe máy (tìm người đi cùng)' : 'Tôi cần đi nhờ xe máy';
  const distanceKm =
    typeof post.distanceMeters === 'number' && post.distanceMeters > 0
      ? `${(post.distanceMeters / 1000).toFixed(2)} km`
      : 'Chưa ghim đủ 2 điểm trên bản đồ';

  return [
    'Bạn là trợ lý AI hỗ trợ quản trị viên kiểm duyệt tin đi nhờ xe máy nội bộ của sinh viên Trường Đại học Quy Nhơn.',
    'Hãy đánh giá tin đăng dưới đây theo 4 tiêu chí:',
    '1. Spam, quảng cáo, bán hàng, tuyển dụng, cho vay hoặc chứa liên kết không liên quan đến đi chung xe.',
    '2. Ngôn từ phản cảm, thiếu tôn trọng, kích động hoặc nội dung nhạy cảm.',
    '3. Lộ thông tin riêng tư (ghi số phòng trọ cụ thể, địa chỉ nhà riêng quá chi tiết, CCCD) thay vì điểm đón công cộng.',
    '4. Chi phí chia sẻ xăng xe bất thường (ví dụ quá cao so với quãng đường sinh viên tại Quy Nhơn) hoặc nội dung mâu thuẫn.',
    '',
    'Chỉ trả về JSON hợp lệ theo đúng cấu trúc sau (không kèm markdown):',
    '{',
    '  "recommendation": "approve" | "review" | "reject",',
    '  "riskLevel": "low" | "medium" | "high",',
    '  "flags": ["Danh sách ngắn gọn các vấn đề phát hiện bằng tiếng Việt, để mảng rỗng [] nếu không có"],',
    '  "summary": "1-2 câu nhận xét ngắn gọn, khách quan bằng tiếng Việt để quản trị viên tham khảo"',
    '}',
    '',
    'Thông tin tin đăng cần kiểm tra:',
    `- Loại tin: ${typeLabel}`,
    `- Điểm xuất phát: ${post.from || ''}`,
    `- Điểm đến: ${post.to || ''}`,
    `- Quãng đường ước tính: ${distanceKm}`,
    `- Ngày/giờ khởi hành: ${post.date || ''} ${post.time || ''}`,
    `- Dòng xe: ${post.vehicle || 'Không ghi'}`,
    `- Chi phí chia sẻ: ${post.cost ?? 0} VNĐ/lượt`,
    `- Có mũ bảo hiểm sẵn: ${post.helmet ? 'Có' : 'Không'}`,
    `- Lời nhắn: ${post.note || '(Không có lời nhắn)'}`,
  ].join('\n');
}

function normalizeAnalysis(raw, model) {
  const recommendation = ALLOWED_RECOMMENDATIONS.has(raw?.recommendation) ? raw.recommendation : 'review';
  const riskLevel = ALLOWED_RISKS.has(raw?.riskLevel) ? raw.riskLevel : 'medium';
  const flags = Array.isArray(raw?.flags)
    ? raw.flags
        .map((item) => String(item || '').trim())
        .filter(Boolean)
        .slice(0, 6)
    : [];
  const summary =
    typeof raw?.summary === 'string' && raw.summary.trim()
      ? raw.summary.trim().slice(0, 400)
      : 'AI đã hoàn tất rà soát sơ bộ. Quản trị viên vui lòng xem lại nội dung trước khi quyết định.';

  return {
    recommendation,
    riskLevel,
    flags,
    summary,
    model,
    checkedAt: new Date().toISOString(),
  };
}

export async function analyzePostModeration(postId) {
  if (!mongoose.isValidObjectId(postId)) {
    fail(400, 'Mã tin đăng không hợp lệ.');
  }

  const key = geminiKey();
  const post = await Post.findById(postId).lean();
  if (!post) {
    fail(404, 'Không tìm thấy tin đăng cần kiểm tra.');
  }

  const preferred = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const candidates = [...new Set([preferred, ...FALLBACK_MODELS])];

  let response = null;
  let usedModel = preferred;
  let lastStatus = 0;

  for (const model of candidates) {
    usedModel = model;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: buildPrompt(post) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });
    } catch {
      fail(502, 'Không kết nối được dịch vụ Gemini AI. Vui lòng thử lại hoặc duyệt thủ công.');
    }

    lastStatus = response.status;
    if (response.ok) break;
    await response.body?.cancel().catch(() => {});
    // Nếu 404 (tên model không tồn tại) hoặc 503 (quá tải tạm thời), thử model dự phòng tiếp theo
    if (lastStatus !== 404 && lastStatus !== 503) break;
  }

  if (!response?.ok) {
    if (lastStatus === 429) {
      fail(503, 'Dịch vụ Gemini AI đang tạm hết hạn mức. Vui lòng thử lại sau hoặc duyệt thủ công.');
    }
    if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
      fail(502, 'Khóa GEMINI_API_KEY chưa hợp lệ hoặc chưa được kích hoạt.');
    }
    fail(502, `Dịch vụ Gemini AI trả về lỗi (${lastStatus}). Vui lòng kiểm duyệt thủ công.`);
  }

  const payload = await response.json().catch(() => null);
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawText !== 'string' || !rawText.trim()) {
    fail(502, 'Gemini AI không trả về kết quả phân tích hợp lệ.');
  }

  let parsed;
  try {
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    fail(502, 'Không đọc được định dạng JSON từ phản hồi Gemini AI.');
  }

  return normalizeAnalysis(parsed, usedModel);
}
