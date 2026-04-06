import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import morgan from 'morgan';

import authRoutes from './src/routes/authRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import errorHandler from './src/middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// ── Security ─────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.CLIENT_URL ?? 'http://localhost:3000',
  credentials: true,
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: req => !req.path.startsWith('/auth'),
}));

// ── Parsing ──────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// ── Static + Views ───────────────────────────────────────────────────
app.use(express.static(join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));

// ── Routes ───────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.redirect('/auth/login'));
app.use('/auth', authRoutes);
app.use('/', chatRoutes);

app.get('/health', (_req, res) => res.json({ ok: true, ts: new Date() }));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// ── Global error handler (MUST be last) ──────────────────────────────
app.use(errorHandler);

export default app;