import 'dotenv/config';
import path from 'node:path';

export type StorageMode = 'auto' | 'prisma' | 'memory';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  clientOrigin: string;
  allowedOrigins: string[];
  serveStatic: boolean;
  uploadDir: string;
  sessionSecret: string;
  cookieDomain?: string;
  cookieSecure: boolean;
  storageMode: StorageMode;
  databaseUrl: string;
  rpName: string;
  rpId: string;
  rpOrigin: string;
  googleClientId: string;
  googleClientSecret: string;
  googleRedirectUri: string;
}

const DEV_SESSION_SECRET = 'duoza-dev-session-secret-replace-in-production-32bytes';

function parseStorageMode(raw: string | undefined, isProduction: boolean): StorageMode {
  if (isProduction) {
    if (process.env.SANDBOX_MODE === 'true' || raw === 'memory') {
      throw new Error(
        'Memory/sandbox storage mode is disabled in production. Set STORAGE_MODE="prisma" and configure DATABASE_URL.'
      );
    }
    if (raw === 'auto') {
      throw new Error(
        'STORAGE_MODE="auto" is not allowed in production to prevent silent memory fallback. Set STORAGE_MODE="prisma".'
      );
    }
    return 'prisma';
  }
  if (process.env.SANDBOX_MODE === 'true') return 'memory';
  if (raw === 'prisma' || raw === 'memory' || raw === 'auto') return raw;
  return 'auto';
}

export function loadConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';
  const sessionSecret = process.env.SESSION_SECRET ?? DEV_SESSION_SECRET;

  if (isProduction && (sessionSecret.length < 32 || sessionSecret === DEV_SESSION_SECRET)) {
    throw new Error(
      'SESSION_SECRET must be a unique random string of at least 32 characters in production.'
    );
  }

  const rawClientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  const allowedOrigins = rawClientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const primaryOrigin = allowedOrigins[0] ?? 'http://localhost:5173';

  return {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv,
    isProduction,
    clientOrigin: primaryOrigin,
    allowedOrigins,
    serveStatic: process.env.SERVE_STATIC === 'true' || isProduction,
    uploadDir: process.env.UPLOAD_DIR
      ? path.resolve(process.env.UPLOAD_DIR)
      : path.resolve(process.cwd(), 'uploads'),
    sessionSecret,
    cookieDomain: process.env.COOKIE_DOMAIN || undefined,
    cookieSecure: process.env.COOKIE_SECURE === 'true' || isProduction,
    storageMode: parseStorageMode(process.env.STORAGE_MODE, isProduction),
    databaseUrl: process.env.DATABASE_URL ?? '',
    rpName: process.env.RP_NAME ?? 'DUOZA',
    rpId: process.env.RP_ID ?? 'localhost',
    rpOrigin: process.env.RP_ORIGIN ?? primaryOrigin,
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    googleRedirectUri:
      process.env.GOOGLE_REDIRECT_URI ?? `${primaryOrigin}/api/auth/google/callback`,
  };
}
