import crypto from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import type { AppConfig } from '../config';

export const SESSION_COOKIE_NAME = 'duoza_sid';
export const CHALLENGE_COOKIE_NAME = 'duoza_challenge';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(rawToken: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

function baseCookieOptions(config: AppConfig, maxAge?: number): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    path: '/',
    ...(config.cookieDomain ? { domain: config.cookieDomain } : {}),
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setSessionCookie(res: Response, rawToken: string, config: AppConfig): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, baseCookieOptions(config, SESSION_TTL_MS));
}

export function clearSessionCookie(res: Response, config: AppConfig): void {
  res.clearCookie(SESSION_COOKIE_NAME, baseCookieOptions(config));
}

export function setChallengeCookie(res: Response, challengeToken: string, config: AppConfig): void {
  res.cookie(CHALLENGE_COOKIE_NAME, challengeToken, baseCookieOptions(config, CHALLENGE_TTL_MS));
}

export function clearChallengeCookie(res: Response, config: AppConfig): void {
  res.clearCookie(CHALLENGE_COOKIE_NAME, baseCookieOptions(config));
}
