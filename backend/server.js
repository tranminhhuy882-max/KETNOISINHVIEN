import { connectDB, closeDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureAdmin } from './config/seed.js';
import { createApp } from './app.js';

await connectDB();
await ensureAdmin();

const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`[backend] API chạy tại http://localhost:${env.port}`);
});

const shutdown = async () => {
  server.close();
  await closeDB();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
