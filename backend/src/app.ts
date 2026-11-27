import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { notFoundHandler } from './middlewares/notFound.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { ApiResponse } from './utils/ApiResponse';
import routes from './routes';
import { UPLOADS_ROOT } from './services/storage.service';

export const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(UPLOADS_ROOT, { maxAge: '7d' }));

app.get('/api/v1/health', (_req, res) => {
  ApiResponse.success(res, { uptime: process.uptime() }, 'API is running');
});

app.use('/api/v1', routes);

app.use(notFoundHandler);
app.use(errorHandler);
