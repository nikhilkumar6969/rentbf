import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from '../config';
import {
  clearSessionCookie,
  hashSessionToken,
  SESSION_COOKIE_NAME,
} from '../services/session';
import type { AppStore } from '../services/store';
import type { SessionRecord, UserRecord, UserRole } from '../types';

export interface AuthContext {
  user: UserRecord;
  session: SessionRecord;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export function attachAuth(store: AppStore, config: AppConfig) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
      if (!rawToken) {
        next();
        return;
      }

      const tokenHash = hashSessionToken(rawToken, config.sessionSecret);
      const found = await store.findSessionByTokenHash(tokenHash);
      if (!found) {
        clearSessionCookie(res, config);
        next();
        return;
      }

      req.auth = found;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requirePendingOrFullAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.auth.session.twoFactorVerified) {
    res.status(403).json({
      error: 'Two-factor authentication verification required.',
      code: 'TWO_FACTOR_REQUIRED',
    });
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.auth.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this portal.' });
      return;
    }
    next();
  };
}
