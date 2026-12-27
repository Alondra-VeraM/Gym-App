import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import apiRoutes from './routes';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.use('/api', apiRoutes);

  return app;
}
