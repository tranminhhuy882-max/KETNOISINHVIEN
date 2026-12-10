import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { FRONTEND_DIST, UPLOAD_DIR } from './config/env.js';
import { loadUser } from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(loadUser);

  app.use('/api', apiRoutes);
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  if (fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST));
    app.use((req, res, next) =>
      req.method === 'GET' ? res.sendFile(path.join(FRONTEND_DIST, 'index.html')) : next(),
    );
  }

  app.use(errorHandler);
  return app;
}
