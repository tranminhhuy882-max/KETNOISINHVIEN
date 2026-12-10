import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { UPLOAD_DIR } from '../config/env.js';
import { bad } from './common.js';

const AVATAR_DIR = path.join(UPLOAD_DIR, 'avatars');
const POST_DIR = path.join(UPLOAD_DIR, 'posts');
const PROOF_DIR = path.join(UPLOAD_DIR, 'proofs');

fs.mkdirSync(AVATAR_DIR, { recursive: true });
fs.mkdirSync(POST_DIR, { recursive: true });
fs.mkdirSync(PROOF_DIR, { recursive: true });

export async function saveAvatar(buffer, userId) {
  const name = `${userId}-${crypto.randomBytes(6).toString('hex')}.webp`;
  const target = path.join(AVATAR_DIR, name);
  try {
    await sharp(buffer)
      .rotate()
      .resize(256, 256, { fit: 'cover' })
      .webp({ quality: 82 })
      .toFile(target);
  } catch {
    throw bad('Tệp tải lên không phải ảnh hợp lệ');
  }
  return `/uploads/avatars/${name}`;
}

export async function savePostImage(buffer, userId) {
  const name = `${userId}-${crypto.randomBytes(6).toString('hex')}.webp`;
  const target = path.join(POST_DIR, name);
  try {
    await sharp(buffer)
      .rotate()
      .resize({ width: 1200, height: 900, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(target);
  } catch {
    throw bad('Tệp tải lên không phải ảnh hợp lệ');
  }
  return `/uploads/posts/${name}`;
}

export async function saveCancelProofImage(buffer, tripId) {
  const name = `proof-${tripId}-${crypto.randomBytes(5).toString('hex')}.webp`;
  const target = path.join(PROOF_DIR, name);
  try {
    await sharp(buffer)
      .rotate()
      .resize({ width: 1200, height: 900, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(target);
  } catch {
    throw bad('Tệp ảnh minh chứng không hợp lệ');
  }
  return `/uploads/proofs/${name}`;
}

export function removeUpload(relativeUrl) {
  if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
  const normalized = path.normalize(relativeUrl.replace(/^\/uploads\//, ''));
  const full = path.join(UPLOAD_DIR, normalized);
  if (!full.startsWith(UPLOAD_DIR)) return;
  fs.promises.unlink(full).catch(() => {});
}
