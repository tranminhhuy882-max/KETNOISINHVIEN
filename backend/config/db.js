import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { BACKEND_ROOT, env } from './env.js';

let memoryServer = null;

export async function connectDB({ ephemeral = false } = {}) {
  let uri = ephemeral ? '' : env.mongoUri;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    if (ephemeral) {
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri('ketnoisinhvien_test');
    } else {
      const dbPath = path.join(BACKEND_ROOT, 'data', 'db');
      fs.mkdirSync(dbPath, { recursive: true });
      memoryServer = await MongoMemoryServer.create({
        instance: { dbPath, storageEngine: 'wiredTiger', port: env.localMongoPort },
      });
      uri = memoryServer.getUri('ketnoisinhvien');
      console.log(`[db] Chưa cấu hình MONGODB_URI → dùng MongoDB cục bộ tại ${dbPath}`);
    }
  }
  await mongoose.connect(uri);
  if (!ephemeral) console.log('[db] Đã kết nối MongoDB');
}

export async function closeDB({ cleanup = false } = {}) {
  await mongoose.disconnect().catch(() => {});
  if (memoryServer) {
    await memoryServer.stop({ doCleanup: cleanup }).catch(() => {});
    memoryServer = null;
  }
}
