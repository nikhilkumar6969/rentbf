import { hashPassword } from './password';
import type { UserRecord } from '../types';

/**
 * Optionally provision an initial admin account strictly from explicit environment
 * variables (ADMIN_EMAIL and ADMIN_PASSWORD). Contains zero hardcoded demo credentials.
 */
export async function resolveEnvAdmin(): Promise<{
  email: string;
  name: string;
  passwordHash: string;
} | null> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    return null;
  }
  return {
    email,
    name: process.env.ADMIN_NAME?.trim() || 'Platform Admin',
    passwordHash: await hashPassword(password),
  };
}

export function buildEnvAdminRecord(
  id: string,
  admin: { email: string; name: string; passwordHash: string }
): UserRecord {
  const now = new Date();
  return {
    id,
    email: admin.email,
    name: admin.name,
    role: 'admin',
    companionId: null,
    passwordHash: admin.passwordHash,
    googleId: null,
    avatarUrl: null,
    isAdultConfirmed: true,
    acceptedTermsAt: now,
    twoFactorEnabled: false,
    twoFactorSecret: null,
    createdAt: now,
    updatedAt: now,
  };
}
