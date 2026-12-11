import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

function copyForPurpose(purpose, code) {
  if (purpose === 'reset') {
    return {
      heading: 'Kết Nối Sinh Viên — Đặt lại mật khẩu',
      intro: 'Mã xác thực OTP để đặt lại mật khẩu tài khoản của bạn là:',
      subject: `[Kết Nối Sinh Viên] Mã OTP đặt lại mật khẩu: ${code}`,
      text: `Mã OTP đặt lại mật khẩu Kết Nối Sinh Viên của bạn là: ${code}. Mã có hiệu lực trong 5 phút.`,
    };
  }
  return {
    heading: 'Kết Nối Sinh Viên — Xác thực đăng ký',
    intro: 'Mã xác thực OTP để hoàn tất đăng ký tài khoản của bạn là:',
    subject: `[Kết Nối Sinh Viên] Mã xác thực OTP: ${code}`,
    text: `Mã OTP đăng ký Kết Nối Sinh Viên của bạn là: ${code}. Mã có hiệu lực trong 5 phút.`,
  };
}

function buildOtpHtml(code, recipientName, purpose) {
  const greeting = recipientName ? `Xin chào <strong>${recipientName}</strong>,` : 'Xin chào bạn,';
  const copy = copyForPurpose(purpose, code);
  return `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #163024; background: #f8fbf9; border-radius: 12px; border: 1px solid #d7e5dd;">
      <h2 style="margin: 0 0 12px; color: #13533d;">${copy.heading}</h2>
      <p style="margin: 0 0 14px; line-height: 1.6;">${greeting}</p>
      <p style="margin: 0 0 16px; line-height: 1.6;">${copy.intro}</p>
      <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; background: #ffffff; border: 1px dashed #13533d; border-radius: 10px; color: #13533d; margin-bottom: 16px;">
        ${code}
      </div>
      <p style="margin: 0 0 8px; font-size: 13px; color: #4c6458;">Mã có hiệu lực trong <strong>5 phút</strong>. Tuyệt đối không chia sẻ mã này cho người khác.</p>
      <p style="margin: 0; font-size: 12px; color: #6d8277;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
    </div>
  `.trim();
}

async function sendViaGmail({ to, name, code, purpose, gmailUser, gmailAppPassword, senderName }) {
  const copy = copyForPurpose(purpose, code);
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword.replace(/\s+/g, ''),
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  try {
    await transporter.sendMail({
      from: `"${senderName}" <${gmailUser}>`,
      to,
      subject: copy.subject,
      text: copy.text,
      html: buildOtpHtml(code, name, purpose),
    });
    return { delivered: true, provider: 'gmail' };
  } catch (err) {
    const out = new Error(`Không gửi được email OTP qua Gmail: ${err.message}`);
    out.status = 502;
    throw out;
  }
}

async function sendViaBrevo({ to, name, code, purpose, apiKey, senderEmail, senderName }) {
  const copy = copyForPurpose(purpose, code);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to, name: name || to }],
        subject: copy.subject,
        htmlContent: buildOtpHtml(code, name, purpose),
        textContent: copy.text,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      const err = new Error(detail.message || `Không gửi được email OTP (mã lỗi ${res.status})`);
      err.status = 502;
      throw err;
    }
    return { delivered: true, provider: 'brevo' };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Gửi email OTP quá thời gian chờ, vui lòng thử lại.');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaWebhook({ to, name, code, purpose, webhookUrl, webhookSecret, senderName }) {
  const copy = copyForPurpose(purpose, code);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: webhookSecret || 'knsv-otp-2026',
        to,
        name: name || to,
        subject: copy.subject,
        text: copy.text,
        html: buildOtpHtml(code, name, purpose),
        senderName,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.message || `Không gửi được email OTP qua Webhook (mã lỗi ${res.status})`);
      err.status = 502;
      throw err;
    }
    return { delivered: true, provider: 'webhook' };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Gửi email OTP qua Webhook quá thời gian chờ, vui lòng thử lại.');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendOtpEmail({ to, name, code, purpose = 'register' }) {
  const senderName = (process.env.BREVO_SENDER_NAME || 'Kết Nối Sinh Viên').trim();

  if (process.env.SKIP_REAL_EMAIL === 'true') {
    console.log(`[email:test] Mã OTP (${purpose}) cho ${to}: ${code}`);
    return { delivered: false, devOtp: code };
  }

  // Ưu tiên 1: Google Apps Script Webhook (HTTPS cổng 443, không bị Render Free chặn)
  const webhookUrl = (process.env.MAIL_WEBHOOK_URL || '').trim();
  const webhookSecret = (process.env.MAIL_WEBHOOK_SECRET || 'knsv-otp-2026').trim();
  if (webhookUrl) {
    return sendViaWebhook({ to, name, code, purpose, webhookUrl, webhookSecret, senderName });
  }

  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').trim();
  if (gmailUser && gmailAppPassword) {
    return sendViaGmail({ to, name, code, purpose, gmailUser, gmailAppPassword, senderName });
  }

  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || '').trim();
  if (apiKey && senderEmail) {
    return sendViaBrevo({ to, name, code, purpose, apiKey, senderEmail, senderName });
  }

  if (env.isProd) {
    const err = new Error('Hệ thống chưa cấu hình dịch vụ gửi email OTP (GMAIL_USER/GMAIL_APP_PASSWORD hoặc BREVO_API_KEY).');
    err.status = 503;
    throw err;
  }
  console.log(`[email:dev] Mã OTP (${purpose}) cho ${to}: ${code} (hết hạn sau 5 phút)`);
  return { delivered: false, devOtp: code };
}

export function sendRegisterOtpEmail(opts) {
  return sendOtpEmail({ ...opts, purpose: 'register' });
}
