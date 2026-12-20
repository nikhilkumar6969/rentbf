import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { loadConfig, type AppConfig } from './config';
import { attachAuth } from './middleware/auth';
import { createRateLimiters, type RateLimitOptions } from './middleware/rateLimit';
import { createAdminRouter } from './routes/admin';
import { createAuthRouter } from './routes/auth';
import { createBookingsRouter } from './routes/bookings';
import { createChatRouter } from './routes/chat';
import { createCompanionPortalRouter } from './routes/companionPortal';
import { createCompanionsRouter } from './routes/companions';
import { createHealthRouter } from './routes/health';
import { createNotificationsRouter } from './routes/notifications';
import { createSafetyRouter } from './routes/safety';
import { createUploadsRouter, createUploadsServeRouter } from './routes/uploads';
import { createGoogleOAuthProvider, type GoogleOAuthProvider } from './services/googleOAuth';
import type { AppStore } from './services/store';

export interface CreateAppDeps {
  store: AppStore;
  config?: AppConfig;
  googleOAuth?: GoogleOAuthProvider;
  rateLimitOptions?: RateLimitOptions;
}

export function createApp(deps: CreateAppDeps) {
  const config = deps.config ?? loadConfig();
  const googleOAuth = deps.googleOAuth ?? createGoogleOAuthProvider(config);
  const { apiLimiter, authLimiter, bookingLimiter } = createRateLimiters(deps.rateLimitOptions);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://www.googletagmanager.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com'],
              imgSrc: [
                "'self'",
                'data:',
                'https://images.pexels.com',
                'https://*.google-analytics.com',
                'https://*.googletagmanager.com',
              ],
              connectSrc: [
                "'self'",
                'https://*.google-analytics.com',
                'https://*.analytics.google.com',
                'https://*.googleapis.com',
                'https://*.firebaseio.com',
                'https://*.firebaseapp.com',
              ],
              objectSrc: ["'none'"],
              frameAncestors: ["'none'"],
            },
          }
        : false,
    })
  );

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (config.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      if (!config.isProduction && /^http:\/\/localhost:\d+$/.test(origin)) {
        callback(null, true);
        return;
      }
      const err = new Error('Origin not allowed by CORS.') as Error & { statusCode?: number };
      err.statusCode = 403;
      callback(err);
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 204,
  };

  // Handle CORS and preflight OPTIONS before rate limiting and auth checks
  app.use(cors(corsOptions));
  app.options('/{*splat}', cors(corsOptions));

  app.use(cookieParser());
  app.use('/api', apiLimiter);
  app.use(attachAuth(deps.store, config));

  // Uploads route uses its own 2.5mb JSON parser after auth middleware
  app.use('/api/uploads', createUploadsRouter(config, bookingLimiter));
  app.use(express.json({ limit: '100kb' }));

  app.use('/uploads', createUploadsServeRouter(config));
  app.use('/api/health', createHealthRouter(deps.store, config, googleOAuth));
  app.use('/api/auth', createAuthRouter(deps.store, config, googleOAuth, authLimiter));
  app.use('/api/companions', createCompanionsRouter(deps.store, bookingLimiter));
  app.use('/api/bookings', createBookingsRouter(deps.store, bookingLimiter, config));
  app.use('/api/notifications', createNotificationsRouter(deps.store));
  app.use('/api/chat', createChatRouter(deps.store, bookingLimiter));
  app.use('/api/safety', createSafetyRouter(deps.store, bookingLimiter));
  app.use('/api/companion-portal', createCompanionPortalRouter(deps.store));
  app.use('/api/admin', createAdminRouter(deps.store));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  if (config.serveStatic && fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: 'API route not found.' });
    });
  }

  app.use((err: Error & { statusCode?: number }, _req: Request, res: Response, _next: NextFunction) => {
    void _next;
    if (err.statusCode === 403 && err.message === 'Origin not allowed by CORS.') {
      res.status(403).json({ error: err.message });
      return;
    }
    console.error('[DUOZA API Error]', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
