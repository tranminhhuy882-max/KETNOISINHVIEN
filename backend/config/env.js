import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const UPLOAD_DIR = path.join(BACKEND_ROOT, 'uploads');
export const FRONTEND_DIST = path.resolve(BACKEND_ROOT, '../frontend/dist');

try {
  process.loadEnvFile(path.join(BACKEND_ROOT, '.env'));
} catch {
  // Không có .env thì dùng giá trị mặc định
}

export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || '',
  localMongoPort: Number(process.env.LOCAL_MONGO_PORT || 27018),
  autoApprove: process.env.AUTO_APPROVE === 'true',
  isProd: process.env.NODE_ENV === 'production',
};
