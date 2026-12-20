import { rateLimit } from 'express-rate-limit';

export interface RateLimitOptions {
  apiMax?: number;
  authMax?: number;
  bookingMax?: number;
  windowMs?: number;
}

export function createRateLimiters(options: RateLimitOptions = {}) {
  const windowMs = options.windowMs ?? 15 * 60 * 1000;

  const apiLimiter = rateLimit({
    windowMs,
    limit: options.apiMax ?? 250,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down and try again shortly.' },
  });

  const authLimiter = rateLimit({
    windowMs,
    limit: options.authMax ?? 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please wait a few minutes and try again.',
    },
  });

  const bookingLimiter = rateLimit({
    windowMs,
    limit: options.bookingMax ?? 25,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many booking requests. Please wait a few minutes.' },
  });

  return { apiLimiter, authLimiter, bookingLimiter };
}
