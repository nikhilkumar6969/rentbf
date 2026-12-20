import { Router, type Request, type RequestHandler, type Response } from 'express';
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { z } from 'zod';
import type { AppConfig } from '../config';
import { requireAuth, requirePendingOrFullAuth } from '../middleware/auth';
import type { GoogleOAuthProvider } from '../services/googleOAuth';
import { hashPassword, verifyPassword } from '../services/password';
import {
  CHALLENGE_COOKIE_NAME,
  CHALLENGE_TTL_MS,
  clearChallengeCookie,
  clearSessionCookie,
  generateOpaqueToken,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  setChallengeCookie,
  setSessionCookie,
} from '../services/session';
import type { AppStore } from '../services/store';
import { createTotpEnrollment, verifyTotpToken } from '../services/totp';
import {
  buildAuthenticationOptions,
  buildRegistrationOptions,
  verifyPasskeyAuthenticationResponse,
  verifyPasskeyRegistrationResponse,
} from '../services/webauthn';
import { toPublicPasskey, toPublicUser, type UserRecord, type UserRole } from '../types';
import { safeImageUrlSchema } from './schemas';

const portalSchema = z.enum(['user', 'companion', 'admin']);
const uuidSchema = z.string().uuid('Invalid session ID.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(200),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be at most 128 characters.'),
  isAdultConfirmed: z.literal(true, {
    message: 'You must confirm that you are 18 years or older.',
  }),
  acceptedTerms: z.literal(true, {
    message: 'You must accept the Terms, Privacy Policy, and Platonic-Only Guidelines.',
  }),
  accountType: z.enum(['user', 'companion']).optional().default('user'),
  city: z.string().trim().min(2).max(80).optional(),
  age: z.number().int().min(18, 'Companion must be 18 or older.').max(99).optional(),
  hourlyRate: z.number().int().min(200, 'Hourly rate must be at least ₹200.').max(10000).optional(),
  bio: z.string().trim().min(10).max(600).optional(),
  photoUrl: safeImageUrlSchema.optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
  portal: portalSchema.optional(),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  avatarUrl: safeImageUrlSchema.nullable().optional(),
});

const deleteAccountSchema = z.object({
  password: z.string().max(128).optional(),
  confirmation: z.string().trim().optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required.').max(200),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password must be at most 128 characters.'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password must be at most 128 characters.'),
});

const totpCodeSchema = z.object({
  token: z.string().trim().min(6, 'Enter the 6-digit authenticator code.').max(12),
});

const passkeyRegisterVerifySchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  response: z.record(z.string(), z.unknown()),
});

const passkeyLoginOptionsSchema = z.object({
  email: z.string().trim().email().optional().or(z.literal('')),
});

const passkeyLoginVerifySchema = z.object({
  response: z.record(z.string(), z.unknown()),
  portal: portalSchema.optional(),
});

function checkPortalAccess(user: UserRecord, portal?: UserRole): string | null {
  if (!portal || user.role === portal) return null;
  if (portal === 'admin') return 'This account does not have Admin access.';
  if (portal === 'companion') return 'This account is not registered as a Companion.';
  return 'Please sign in using the Companion or Admin login option for this account.';
}

async function issueSession(
  req: Request,
  res: Response,
  store: AppStore,
  config: AppConfig,
  user: UserRecord,
  twoFactorVerified: boolean
) {
  const rawToken = generateOpaqueToken();
  const tokenHash = hashSessionToken(rawToken, config.sessionSecret);
  await store.createSession({
    tokenHash,
    userId: user.id,
    twoFactorVerified,
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  setSessionCookie(res, rawToken, config);
}

export function createAuthRouter(
  store: AppStore,
  config: AppConfig,
  googleOAuth: GoogleOAuthProvider,
  authLimiter: RequestHandler
) {
  const router = Router();

  router.get('/me', async (req, res, next) => {
    try {
      if (!req.auth) {
        res.json({
          authenticated: false,
          requiresTwoFactor: false,
          user: null,
          sessionCount: 0,
          passkeysCount: 0,
          googleOAuthConfigured: googleOAuth.isConfigured(),
        });
        return;
      }

      const { user, session } = req.auth;
      if (!session.twoFactorVerified) {
        res.json({
          authenticated: false,
          requiresTwoFactor: true,
          user: toPublicUser(user),
          sessionCount: 1,
          passkeysCount: 0,
          googleOAuthConfigured: googleOAuth.isConfigured(),
        });
        return;
      }

      const [sessionCount, passkeys] = await Promise.all([
        store.countSessionsByUserId(user.id),
        store.listPasskeysByUserId(user.id),
      ]);

      res.json({
        authenticated: true,
        requiresTwoFactor: false,
        user: toPublicUser(user),
        sessionCount,
        passkeysCount: passkeys.length,
        googleOAuthConfigured: googleOAuth.isConfigured(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/profile', requireAuth, async (req, res, next) => {
    try {
      const parsed = profileUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' });
        return;
      }

      const updated = await store.updateUser(req.auth!.user.id, {
        name: parsed.data.name,
        ...(parsed.data.avatarUrl !== undefined ? { avatarUrl: parsed.data.avatarUrl } : {}),
      });
      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/sessions', requireAuth, async (req, res, next) => {
    try {
      const sessions = await store.listSessionsByUserId(req.auth!.user.id);
      const currentId = req.auth!.session.id;
      res.json({
        data: sessions.map((s) => ({
          id: s.id,
          ipAddress: s.ipAddress,
          userAgent: s.userAgent,
          createdAt: s.createdAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
          isCurrent: s.id === currentId,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/sessions/:id', requireAuth, async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(id).success) {
        res.status(400).json({ error: 'Invalid session ID.' });
        return;
      }
      const deleted = await store.deleteSessionById(id, req.auth!.user.id);
      if (!deleted) {
        res.status(404).json({ error: 'Session not found.' });
        return;
      }
      if (id === req.auth!.session.id) {
        clearSessionCookie(res, config);
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/account', requireAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = deleteAccountSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid account deletion request.' });
        return;
      }

      const user = req.auth!.user;
      if (user.role === 'admin') {
        res.status(400).json({ error: 'Admin accounts cannot be self-deleted.' });
        return;
      }

      if (user.passwordHash) {
        if (!parsed.data.password) {
          res.status(400).json({ error: 'Enter your password to confirm account deletion.' });
          return;
        }
        const valid = await verifyPassword(user.passwordHash, parsed.data.password);
        if (!valid) {
          res.status(401).json({ error: 'Incorrect password.' });
          return;
        }
      } else if (parsed.data.confirmation !== 'DELETE') {
        res.status(400).json({ error: 'Type DELETE to confirm account deletion.' });
        return;
      }

      await store.deleteUserAccount(user.id);
      clearSessionCookie(res, config);
      clearChallengeCookie(res, config);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/register', authLimiter, async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' });
        return;
      }

      const { name, email, password, accountType, city, age, hourlyRate, bio, photoUrl } =
        parsed.data;
      const existing = await store.findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      let companionId: string | null = null;
      if (accountType === 'companion') {
        const companion = await store.createCompanion({
          name,
          age: age ?? 25,
          city: city ?? 'Raipur',
          bio:
            bio ??
            'Platonic DUOZA companion in Chhattisgarh available for cafés, family functions, and social events.',
          photo_url: photoUrl ?? '/avatar-placeholder.svg',
          interests: ['Coffee outings', 'Conversation', 'Family events'],
          hourly_rate: hourlyRate ?? 699,
          languages: ['Hindi', 'English'],
          verification_status: 'pending',
        });
        companionId = companion.id;
      }

      const user = await store.createUser({
        email,
        name,
        role: accountType,
        companionId,
        passwordHash,
        isAdultConfirmed: true,
        acceptedTermsAt: new Date(),
      });
      await issueSession(req, res, store, config, user, true);

      res.status(201).json({
        user: toPublicUser(user),
        requiresTwoFactor: false,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', authLimiter, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials.' });
        return;
      }

      const { email, password, portal } = parsed.data;
      const user = await store.findUserByEmail(email);
      if (!user || !user.passwordHash) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const valid = await verifyPassword(user.passwordHash, password);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const portalError = checkPortalAccess(user, portal);
      if (portalError) {
        res.status(403).json({ error: portalError });
        return;
      }

      const twoFactorVerified = !user.twoFactorEnabled;
      await issueSession(req, res, store, config, user, twoFactorVerified);

      res.json({
        user: toPublicUser(user),
        requiresTwoFactor: user.twoFactorEnabled,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/forgot-password', authLimiter, async (req, res, next) => {
    try {
      const parsed = forgotPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid email.' });
        return;
      }

      const user = await store.findUserByEmail(parsed.data.email);
      let devResetToken: string | undefined;
      if (user) {
        const rawResetToken = generateOpaqueToken();
        const tokenHash = hashSessionToken(rawResetToken, config.sessionSecret);
        await store.createChallenge({
          token: tokenHash,
          challenge: user.id,
          type: 'PASSWORD_RESET',
          userId: user.id,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        });
        if (!config.isProduction) {
          devResetToken = rawResetToken;
        }
      }

      res.json({
        ok: true,
        message:
          'If an account matches that email, a password reset link/token valid for 15 minutes has been generated.',
        ...(devResetToken ? { devResetToken } : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/reset-password', authLimiter, async (req, res, next) => {
    try {
      const parsed = resetPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reset data.' });
        return;
      }

      const tokenHash = hashSessionToken(parsed.data.token, config.sessionSecret);
      const challenge = await store.consumeChallenge(tokenHash, 'PASSWORD_RESET');
      if (!challenge || !challenge.userId) {
        res.status(400).json({ error: 'Password reset token is invalid or has expired.' });
        return;
      }

      const passwordHash = await hashPassword(parsed.data.newPassword);
      await store.updateUser(challenge.userId, { passwordHash });
      await store.deleteSessionsByUserId(challenge.userId);

      res.json({ ok: true, message: 'Password updated. You can now sign in with your new password.' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/change-password', requireAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input.' });
        return;
      }

      const user = req.auth!.user;
      if (user.passwordHash) {
        const valid = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
        if (!valid) {
          res.status(401).json({ error: 'Current password is incorrect.' });
          return;
        }
      }

      const passwordHash = await hashPassword(parsed.data.newPassword);
      await store.updateUser(user.id, { passwordHash });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', async (req, res, next) => {
    try {
      const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
      if (rawToken) {
        const tokenHash = hashSessionToken(rawToken, config.sessionSecret);
        await store.deleteSessionByTokenHash(tokenHash);
      }
      clearSessionCookie(res, config);
      clearChallengeCookie(res, config);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout-all', requireAuth, async (req, res, next) => {
    try {
      await store.deleteSessionsByUserId(req.auth!.user.id);
      clearSessionCookie(res, config);
      clearChallengeCookie(res, config);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Google OAuth 2.0 ---

  router.get('/google', authLimiter, async (_req, res, next) => {
    try {
      if (!googleOAuth.isConfigured()) {
        res.status(503).json({
          error: 'Google OAuth is not configured on this server.',
        });
        return;
      }

      const state = generateOpaqueToken();
      await store.createChallenge({
        token: state,
        challenge: state,
        type: 'GOOGLE_OAUTH',
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
      });

      setChallengeCookie(res, state, config);
      res.redirect(googleOAuth.getAuthorizationUrl(state));
    } catch (err) {
      next(err);
    }
  });

  router.get('/google/callback', authLimiter, async (req, res, next) => {
    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const cookieState = req.cookies?.[CHALLENGE_COOKIE_NAME] as string | undefined;

      clearChallengeCookie(res, config);

      if (!code || !state || !cookieState || state !== cookieState) {
        res.status(400).json({ error: 'Invalid or expired Google OAuth state.' });
        return;
      }

      const challenge = await store.consumeChallenge(state, 'GOOGLE_OAUTH');
      if (!challenge) {
        res.status(400).json({ error: 'Google OAuth state challenge was already used or expired.' });
        return;
      }

      const profile = await googleOAuth.exchangeCodeForProfile(code);
      if (!profile.emailVerified) {
        res.status(403).json({ error: 'Google account email must be verified.' });
        return;
      }

      let user = await store.findUserByGoogleId(profile.googleId);
      if (!user) {
        const byEmail = await store.findUserByEmail(profile.email);
        if (byEmail) {
          user = await store.updateUser(byEmail.id, {
            googleId: profile.googleId,
            avatarUrl: byEmail.avatarUrl ?? profile.avatarUrl,
          });
        } else {
          user = await store.createUser({
            email: profile.email,
            name: profile.name,
            googleId: profile.googleId,
            avatarUrl: profile.avatarUrl,
          });
        }
      }

      const twoFactorVerified = !user.twoFactorEnabled;
      await issueSession(req, res, store, config, user, twoFactorVerified);

      const redirectTarget = new URL(config.clientOrigin);
      redirectTarget.searchParams.set('auth', user.twoFactorEnabled ? '2fa' : 'google');
      res.redirect(redirectTarget.toString());
    } catch (err) {
      next(err);
    }
  });

  // --- 2FA (otplib TOTP) ---

  router.post('/2fa/setup', requireAuth, async (req, res, next) => {
    try {
      const user = req.auth!.user;
      if (user.twoFactorEnabled) {
        res.status(400).json({ error: 'Two-factor authentication is already enabled.' });
        return;
      }

      const enrollment = await createTotpEnrollment(user.email, config.rpName);
      const challengeToken = generateOpaqueToken();

      await store.createChallenge({
        token: challengeToken,
        challenge: enrollment.secret,
        type: 'TOTP_SETUP',
        userId: user.id,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
      });

      setChallengeCookie(res, challengeToken, config);
      res.json({
        otpauthUri: enrollment.otpauthUri,
        qrCodeDataUrl: enrollment.qrCodeDataUrl,
        manualSecret: enrollment.secret,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/enable', requireAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = totpCodeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid code.' });
        return;
      }

      const challengeToken = req.cookies?.[CHALLENGE_COOKIE_NAME] as string | undefined;
      if (!challengeToken) {
        res.status(400).json({ error: '2FA setup session expired. Please generate a new QR code.' });
        return;
      }

      const challenge = await store.findChallenge(challengeToken, 'TOTP_SETUP');
      if (!challenge || challenge.userId !== req.auth!.user.id) {
        res.status(400).json({ error: '2FA setup session expired. Please generate a new QR code.' });
        return;
      }

      const valid = await verifyTotpToken(challenge.challenge, parsed.data.token);
      if (!valid) {
        res.status(400).json({ error: 'Invalid 6-digit authenticator code. Try again.' });
        return;
      }

      await store.deleteChallenge(challengeToken);
      clearChallengeCookie(res, config);

      const updated = await store.updateUser(req.auth!.user.id, {
        twoFactorEnabled: true,
        twoFactorSecret: challenge.challenge,
      });

      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/verify', requirePendingOrFullAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = totpCodeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid code.' });
        return;
      }

      const { user, session } = req.auth!;
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        res.status(400).json({ error: 'Two-factor authentication is not enabled for this user.' });
        return;
      }

      const valid = await verifyTotpToken(user.twoFactorSecret, parsed.data.token);
      if (!valid) {
        res.status(401).json({ error: 'Invalid authenticator code.' });
        return;
      }

      await store.updateSession(session.id, { twoFactorVerified: true });
      res.json({ user: toPublicUser(user), requiresTwoFactor: false });
    } catch (err) {
      next(err);
    }
  });

  router.post('/2fa/disable', requireAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = totpCodeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid code.' });
        return;
      }

      const user = req.auth!.user;
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        res.status(400).json({ error: 'Two-factor authentication is not enabled.' });
        return;
      }

      const valid = await verifyTotpToken(user.twoFactorSecret, parsed.data.token);
      if (!valid) {
        res.status(401).json({ error: 'Invalid authenticator code.' });
        return;
      }

      const updated = await store.updateUser(user.id, {
        twoFactorEnabled: false,
        twoFactorSecret: null,
      });
      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      next(err);
    }
  });

  // --- Passkeys (SimpleWebAuthn) ---

  router.get('/passkeys', requireAuth, async (req, res, next) => {
    try {
      const passkeys = await store.listPasskeysByUserId(req.auth!.user.id);
      res.json({ data: passkeys.map(toPublicPasskey) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/passkeys/:id', requireAuth, async (req, res, next) => {
    try {
      const passkeyId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const deleted = await store.deletePasskey(passkeyId, req.auth!.user.id);
      if (!deleted) {
        res.status(404).json({ error: 'Passkey not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/passkeys/register/options', requireAuth, async (req, res, next) => {
    try {
      const user = req.auth!.user;
      const existing = await store.listPasskeysByUserId(user.id);
      const options = await buildRegistrationOptions(user, existing, config);

      const challengeToken = generateOpaqueToken();
      await store.createChallenge({
        token: challengeToken,
        challenge: options.challenge,
        type: 'WEBAUTHN_REGISTER',
        userId: user.id,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
      });

      setChallengeCookie(res, challengeToken, config);
      res.json({ options });
    } catch (err) {
      next(err);
    }
  });

  router.post('/passkeys/register/verify', requireAuth, authLimiter, async (req, res, next) => {
    try {
      const parsed = passkeyRegisterVerifySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid passkey registration payload.' });
        return;
      }

      const challengeToken = req.cookies?.[CHALLENGE_COOKIE_NAME] as string | undefined;
      clearChallengeCookie(res, config);

      if (!challengeToken) {
        res.status(400).json({ error: 'Passkey challenge missing or expired.' });
        return;
      }

      const challenge = await store.consumeChallenge(challengeToken, 'WEBAUTHN_REGISTER');
      if (!challenge || challenge.userId !== req.auth!.user.id) {
        res.status(400).json({ error: 'Passkey challenge expired or invalid.' });
        return;
      }

      const verification = await verifyPasskeyRegistrationResponse(
        parsed.data.response as unknown as RegistrationResponseJSON,
        challenge.challenge,
        config
      );

      if (!verification.verified || !verification.registrationInfo) {
        res.status(400).json({ error: 'Passkey registration could not be verified.' });
        return;
      }

      const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
      const saved = await store.createPasskey({
        credentialId: credential.id,
        publicKey: credential.publicKey,
        counter: credential.counter,
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
        transports: (credential.transports ?? []) as string[],
        name: parsed.data.name || 'Passkey',
        userId: req.auth!.user.id,
      });

      res.status(201).json({ passkey: toPublicPasskey(saved) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/passkeys/login/options', authLimiter, async (req, res, next) => {
    try {
      const parsed = passkeyLoginOptionsSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid email filter for passkey login.' });
        return;
      }

      let allowPasskeys = undefined;
      const email = parsed.data.email?.trim();
      if (email) {
        const user = await store.findUserByEmail(email);
        if (user) {
          allowPasskeys = await store.listPasskeysByUserId(user.id);
        }
      }

      const options = await buildAuthenticationOptions(allowPasskeys, config);
      const challengeToken = generateOpaqueToken();
      await store.createChallenge({
        token: challengeToken,
        challenge: options.challenge,
        type: 'WEBAUTHN_AUTH',
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
      });

      setChallengeCookie(res, challengeToken, config);
      res.json({ options });
    } catch (err) {
      next(err);
    }
  });

  router.post('/passkeys/login/verify', authLimiter, async (req, res, next) => {
    try {
      const parsed = passkeyLoginVerifySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid passkey assertion payload.' });
        return;
      }

      const challengeToken = req.cookies?.[CHALLENGE_COOKIE_NAME] as string | undefined;
      clearChallengeCookie(res, config);

      if (!challengeToken) {
        res.status(400).json({ error: 'Passkey login challenge missing or expired.' });
        return;
      }

      const challenge = await store.consumeChallenge(challengeToken, 'WEBAUTHN_AUTH');
      if (!challenge) {
        res.status(400).json({ error: 'Passkey login challenge expired or invalid.' });
        return;
      }

      const assertion = parsed.data.response as unknown as AuthenticationResponseJSON;
      const passkey = await store.findPasskeyByCredentialId(assertion.id);
      if (!passkey) {
        res.status(401).json({ error: 'Passkey not recognized.' });
        return;
      }

      const user = await store.findUserById(passkey.userId);
      if (!user) {
        res.status(401).json({ error: 'Account not found.' });
        return;
      }

      const portalError = checkPortalAccess(user, parsed.data.portal);
      if (portalError) {
        res.status(403).json({ error: portalError });
        return;
      }

      const verification = await verifyPasskeyAuthenticationResponse(
        assertion,
        challenge.challenge,
        passkey,
        config
      );

      if (!verification.verified) {
        res.status(401).json({ error: 'Passkey verification failed.' });
        return;
      }

      await store.updatePasskeyCounter(
        passkey.id,
        verification.authenticationInfo.newCounter,
        new Date()
      );

      await issueSession(req, res, store, config, user, true);

      res.json({
        user: toPublicUser(user),
        requiresTwoFactor: false,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
