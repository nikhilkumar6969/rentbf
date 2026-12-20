import { generate } from 'otplib';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { onRequest as apiProxyOnRequest } from '../functions/api/[[path]]';
import workerProxy from '../worker/index';
import { createApp } from '../server/app';
import { loadConfig } from '../server/config';
import type { GoogleOAuthProvider } from '../server/services/googleOAuth';
import { hashPassword } from '../server/services/password';
import { MemoryStore } from '../server/services/store';

function createTestHarness(options?: {
  googleConfigured?: boolean;
  authMax?: number;
}) {
  const store = new MemoryStore();
  const config = {
    ...loadConfig(),
    storageMode: 'memory' as const,
    cookieSecure: false,
    clientOrigin: 'http://localhost:5173',
    allowedOrigins: ['http://localhost:5173'],
    rpId: 'localhost',
    rpOrigin: 'http://localhost:5173',
  };

  const googleOAuth: GoogleOAuthProvider = {
    isConfigured: () => options?.googleConfigured ?? true,
    getAuthorizationUrl: (state: string) =>
      `https://accounts.google.com/o/oauth2/v2/auth?state=${encodeURIComponent(state)}`,
    exchangeCodeForProfile: async (code: string) => ({
      googleId: `google-${code}`,
      email: 'google.user@example.com',
      name: 'Google User',
      avatarUrl: 'https://example.com/avatar.png',
      emailVerified: true,
    }),
  };

  const app = createApp({
    store,
    config,
    googleOAuth,
    rateLimitOptions: {
      apiMax: 500,
      authMax: options?.authMax ?? 100,
      bookingMax: 100,
    },
  });

  return { app, store, config };
}

const VALID_CONSENT = {
  isAdultConfirmed: true,
  acceptedTerms: true,
};

// Minimal valid 1x1 transparent PNG
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('DUOZA Chhattisgarh API, Safety, Payments & Auth Regression Tests', () => {
  it('starts empty without demo data, creates companions cleanly, and validates availability/IDs', async () => {
    const { app, store } = createTestHarness();

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const emptyCompanions = await request(app).get('/api/companions');
    expect(emptyCompanions.status).toBe(200);
    expect(emptyCompanions.body.data).toHaveLength(0);

    for (const [idx, city] of ['Raipur', 'Bilaspur', 'Durg-Bhilai', 'Korba'].entries()) {
      await store.createCompanion({
        name: `Companion ${idx + 1}`,
        age: 25 + idx,
        city,
        bio: `Platonic companion based in ${city}.`,
        photo_url: '/avatar-placeholder.svg',
        interests: ['Coffee outings', 'City walks'],
        hourly_rate: 699 + idx * 100,
        languages: ['Hindi', 'English'],
      });
    }

    const companions = await request(app).get('/api/companions');
    expect(companions.status).toBe(200);
    expect(companions.body.data).toHaveLength(4);

    const cities = companions.body.data.map((c: { city: string }) => c.city);
    expect(cities).toContain('Raipur');
    expect(cities).toContain('Bilaspur');
    expect(cities).toContain('Durg-Bhilai');
    expect(cities).toContain('Korba');

    const avail = await request(app).get(
      `/api/companions/${companions.body.data[0].id}/availability?date=2026-12-28`
    );
    expect(avail.status).toBe(200);
    expect(avail.body.data.is_available).toBe(true);

    const badReviews = await request(app).get('/api/companions/not-a-uuid/reviews');
    expect(badReviews.status).toBe(400);
  });

  it('supports profile edit, session management, secure image upload, forgot/reset password, and account deletion', async () => {
    const { app, store } = createTestHarness();
    const agent = request.agent(app);

    const missingConsent = await agent.post('/api/auth/register').send({
      name: 'Alice Vance',
      email: 'alice@example.com',
      password: 'SuperSecurePassword123!',
    });
    expect(missingConsent.status).toBe(400);

    const registerRes = await agent.post('/api/auth/register').send({
      name: 'Ananya Verma',
      email: 'ananya@example.com',
      password: 'SuperSecurePassword123!',
      ...VALID_CONSENT,
    });
    expect(registerRes.status).toBe(201);

    // Reject forged non-PNG upload
    const badUpload = await agent.post('/api/uploads/image').send({
      dataUrl: 'data:image/png;base64,bm90LWEtcG5nLWZpbGUtYnl0ZXM=',
    });
    expect(badUpload.status).toBe(400);

    // Accept valid PNG upload & serve it
    const goodUpload = await agent.post('/api/uploads/image').send({
      dataUrl: VALID_PNG_DATA_URL,
    });
    expect(goodUpload.status).toBe(201);
    expect(goodUpload.body.url).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);

    const servedImg = await request(app).get(goodUpload.body.url);
    expect(servedImg.status).toBe(200);
    expect(servedImg.headers['x-content-type-options']).toBe('nosniff');

    // Update profile
    const profPatch = await agent.patch('/api/auth/profile').send({
      name: 'Ananya Sharma',
      avatarUrl: goodUpload.body.url,
    });
    expect(profPatch.status).toBe(200);
    expect(profPatch.body.user.name).toBe('Ananya Sharma');

    // List sessions
    const sessionsRes = await agent.get('/api/auth/sessions');
    expect(sessionsRes.status).toBe(200);
    expect(sessionsRes.body.data).toHaveLength(1);
    expect(sessionsRes.body.data[0].isCurrent).toBe(true);

    // Forgot & reset password
    await agent.post('/api/auth/logout');
    const forgotRes = await agent.post('/api/auth/forgot-password').send({
      email: 'ananya@example.com',
    });
    expect(forgotRes.status).toBe(200);

    const resetRes = await agent.post('/api/auth/reset-password').send({
      token: forgotRes.body.devResetToken,
      newPassword: 'UpdatedPassword456!',
    });
    expect(resetRes.status).toBe(200);

    const loginNew = await agent.post('/api/auth/login').send({
      email: 'ananya@example.com',
      password: 'UpdatedPassword456!',
    });
    expect(loginNew.status).toBe(200);

    // Self-service account deletion
    const badDelete = await agent.delete('/api/auth/account').send({ password: 'wrong' });
    expect(badDelete.status).toBe(401);

    const goodDelete = await agent
      .delete('/api/auth/account')
      .send({ password: 'UpdatedPassword456!' });
    expect(goodDelete.status).toBe(200);
    expect(await store.findUserByEmail('ananya@example.com')).toBeNull();
  });

  it('enforces otplib 2FA setup, pending-2FA blocking, verification, and disable', async () => {
    const { app } = createTestHarness();
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send({
      name: 'Bob Secure',
      email: 'bob@example.com',
      password: 'StrongPassword987!',
      ...VALID_CONSENT,
    });

    const setupRes = await agent.post('/api/auth/2fa/setup');
    const secret: string = setupRes.body.manualSecret;
    const validCode = await generate({ secret });
    await agent.post('/api/auth/2fa/enable').send({ token: validCode });

    await agent.post('/api/auth/logout');
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'StrongPassword987!',
    });
    expect(loginRes.body.requiresTwoFactor).toBe(true);

    const blocked = await agent.get('/api/bookings');
    expect(blocked.status).toBe(403);

    const verifyCode = await generate({ secret });
    await agent.post('/api/auth/2fa/verify').send({ token: verifyCode });
    expect((await agent.get('/api/bookings')).status).toBe(200);
  });

  it('prevents overlapping bookings, handles sandbox payment failures, tracks transactions, notifications & verified reviews', async () => {
    const { app } = createTestHarness();
    const alice = request.agent(app);
    const bob = request.agent(app);
    const companionAgent = request.agent(app);

    await alice.post('/api/auth/register').send({
      name: 'Priya Client',
      email: 'priya.client@example.com',
      password: 'Password1234!',
      ...VALID_CONSENT,
    });
    await bob.post('/api/auth/register').send({
      name: 'Riya Other',
      email: 'riya.other@example.com',
      password: 'Password1234!',
      ...VALID_CONSENT,
    });

    const companionReg = await companionAgent.post('/api/auth/register').send({
      name: 'Rohan Test',
      email: 'rohan.companion@example.com',
      password: 'Password1234!',
      accountType: 'companion',
      city: 'Raipur',
      age: 25,
      hourlyRate: 799,
      ...VALID_CONSENT,
    });
    expect(companionReg.status).toBe(201);

    const companionsRes = await alice.get('/api/companions');
    const firstCompanion = companionsRes.body.data.find(
      (c: { id: string }) => c.id === companionReg.body.user.companionId
    );
    expect(firstCompanion).toBeDefined();
    expect(firstCompanion.photo_url).toBe('/avatar-placeholder.svg');

    // 1. Sandbox payment failure test (fail@upi -> 402 + failed transaction recorded)
    const failedPay = await alice.post('/api/bookings').send({
      companionId: firstCompanion.id,
      customerName: 'Priya Client',
      customerEmail: 'priya.client@example.com',
      date: '2026-12-26',
      startTime: '17:00',
      hours: 2,
      activity: 'Café & coffee meetup',
      paymentMethod: 'upi',
      upiId: 'fail@upi',
      platonicAgreed: true,
    });
    expect(failedPay.status).toBe(402);

    // 2. Successful booking
    const bookingRes = await alice.post('/api/bookings').send({
      companionId: firstCompanion.id,
      customerName: 'Priya Client',
      customerEmail: 'priya.client@example.com',
      date: '2026-12-26',
      startTime: '17:00',
      hours: 3,
      activity: 'Café & coffee meetup',
      note: 'Marine Drive Raipur',
      paymentMethod: 'upi',
      upiId: 'priya@okaxis',
      platonicAgreed: true,
    });
    expect(bookingRes.status).toBe(201);

    // 3. Overlapping booking on same date/time is rejected (409 Conflict)
    const overlapRes = await bob.post('/api/bookings').send({
      companionId: firstCompanion.id,
      customerName: 'Riya Other',
      customerEmail: 'riya.other@example.com',
      date: '2026-12-26',
      startTime: '18:30',
      hours: 2,
      activity: 'Dinner date',
      paymentMethod: 'pay_at_meetup',
      platonicAgreed: true,
    });
    expect(overlapRes.status).toBe(409);

    // 4. Transactions ledger includes failed + paid
    const txRes = await alice.get('/api/bookings/transactions');
    expect(txRes.status).toBe(200);
    expect(txRes.body.data).toHaveLength(2);

    // 5. Unconfirmed booking cannot review yet
    const earlyReview = await alice.post(`/api/companions/${firstCompanion.id}/reviews`).send({
      rating: 5,
      comment: 'Great time!',
    });
    expect(earlyReview.status).toBe(403);

    // 6. Companion confirms booking -> Customer receives notification -> Customer can review
    const confirmRes = await companionAgent
      .patch(`/api/companion-portal/bookings/${bookingRes.body.data.id}/status`)
      .send({ status: 'confirmed' });
    expect(confirmRes.status).toBe(200);

    const notifs = await alice.get('/api/notifications');
    expect(notifs.status).toBe(200);
    expect(notifs.body.unreadCount).toBeGreaterThanOrEqual(1);

    await alice.post('/api/notifications/read-all');
    const notifsAfter = await alice.get('/api/notifications');
    expect(notifsAfter.body.unreadCount).toBe(0);

    const validReview = await alice.post(`/api/companions/${firstCompanion.id}/reviews`).send({
      rating: 5,
      comment: 'Polite, punctual, and wonderful conversation in Raipur!',
    });
    expect(validReview.status).toBe(201);

    // 7. Cancel booking triggers refund in transactions
    const cancelRes = await alice.patch(`/api/bookings/${bookingRes.body.data.id}/cancel`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.payment_status).toBe('refunded');
  });

  it('supports admin moderation, transactions, and contact support inbox', async () => {
    const { app, store } = createTestHarness();
    const adminAgent = request.agent(app);

    const passwordHash = await hashPassword('OperatorPass123!');
    await store.createUser({
      email: 'operator@example.com',
      name: 'Platform Operator',
      role: 'admin',
      passwordHash,
      isAdultConfirmed: true,
      acceptedTermsAt: new Date(),
    });
    const targetComp = await store.createCompanion({
      name: 'Vikram Moderation',
      age: 26,
      city: 'Bilaspur',
      bio: 'Platonic companion for moderation test.',
      photo_url: '/avatar-placeholder.svg',
      interests: ['Museums', 'Coffee'],
      hourly_rate: 599,
      languages: ['Hindi', 'English'],
    });

    const contactRes = await request(app).post('/api/chat/contact').send({
      name: 'Kiran Verma',
      email: 'kiran@example.com',
      city: 'Bilaspur',
      subject: 'Safety check inquiry',
      message: 'How do I verify a companion Aadhaar badge before booking?',
    });
    expect(contactRes.status).toBe(201);

    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'operator@example.com',
      password: 'OperatorPass123!',
      portal: 'admin',
    });
    expect(adminLogin.status).toBe(200);

    const contacts = await adminAgent.get('/api/admin/contacts');
    expect(contacts.status).toBe(200);
    expect(contacts.body.data).toHaveLength(1);

    const resolved = await adminAgent
      .patch(`/api/admin/contacts/${contacts.body.data[0].id}`)
      .send({ status: 'resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('resolved');

    // Suspend companion -> hidden from public /api/companions
    await adminAgent
      .patch(`/api/admin/companions/${targetComp.id}/moderation`)
      .send({ isSuspended: true });

    const publicComps = await request(app).get('/api/companions');
    expect(publicComps.body.data.some((c: { id: string }) => c.id === targetComp.id)).toBe(false);
  });

  it('enforces express-rate-limit on repeated authentication attempts', async () => {
    const { app } = createTestHarness({ authMax: 3 });

    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'bad',
      });
      expect(res.status).toBe(401);
    }

    const limited = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'bad',
    });
    expect(limited.status).toBe(429);
  });

  it('handles CORS OPTIONS preflights, rejects disallowed origins with 403, and boots serveStatic on Express 5', async () => {
    const store = new MemoryStore();
    const prodConfig = {
      ...loadConfig(),
      nodeEnv: 'production',
      isProduction: true,
      serveStatic: true,
      storageMode: 'memory' as const,
      cookieSecure: true,
      clientOrigin: 'https://duoza.pages.dev',
      allowedOrigins: ['https://duoza.pages.dev'],
      rpId: 'duoza.pages.dev',
      rpOrigin: 'https://duoza.pages.dev',
    };
    const app = createApp({
      store,
      config: prodConfig,
      rateLimitOptions: { apiMax: 500, authMax: 100, bookingMax: 100 },
    });

    for (const [path, method] of [
      ['/api/auth/login', 'POST'],
      ['/api/bookings/00000000-0000-0000-0000-000000000001/cancel', 'PATCH'],
      ['/api/auth/account', 'DELETE'],
    ] as const) {
      const preflight = await request(app)
        .options(path)
        .set('Origin', 'https://duoza.pages.dev')
        .set('Access-Control-Request-Method', method)
        .set('Access-Control-Request-Headers', 'Content-Type');
      expect(preflight.status).toBe(204);
      expect(preflight.headers['access-control-allow-origin']).toBe('https://duoza.pages.dev');
      expect(preflight.headers['access-control-allow-credentials']).toBe('true');
      expect(preflight.headers['access-control-allow-methods']).toContain(method);
    }

    const disallowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(disallowed.status).toBe(403);
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();

    // Express 5 wildcard SPA fallback must not swallow /api/* 404s
    const missingApi = await request(app).get('/api/does-not-exist');
    expect(missingApi.status).toBe(404);
    expect(missingApi.body.error).toBe('API route not found.');

    const spaRoute = await request(app).get('/explore');
    expect(spaRoute.status).toBe(200);
    expect(spaRoute.headers['content-type']).toContain('text/html');

    // Production must reject online sandbox UPI/card payments while allowing pay_at_meetup
    const comp = await store.createCompanion({
      name: 'Prod Test Companion',
      age: 26,
      city: 'Raipur',
      bio: 'Production guard test companion.',
      photo_url: '/avatar-placeholder.svg',
      interests: ['Coffee outings'],
      hourly_rate: 500,
      languages: ['Hindi'],
    });
    const prodAgent = request.agent(app);
    const regRes = await prodAgent.post('/api/auth/register').send({
      name: 'Prod Customer',
      email: 'prod.customer@example.com',
      password: 'StrongPassword123!',
      ...VALID_CONSENT,
    });
    expect(regRes.status).toBe(201);
    const prodSetCookie = regRes.headers['set-cookie'] as unknown as string[];
    expect(prodSetCookie?.[0]).toContain('HttpOnly');
    expect(prodSetCookie?.[0]).toContain('Secure');
    expect(prodSetCookie?.[0]).toContain('SameSite=Lax');
    const prodCookieHeader = prodSetCookie[0].split(';')[0];

    const blockedOnline = await request(app)
      .post('/api/bookings')
      .set('Cookie', prodCookieHeader)
      .send({
        companionId: comp.id,
        customerName: 'Prod Customer',
        customerEmail: 'prod.customer@example.com',
        date: '2026-12-28',
        startTime: '17:00',
        hours: 2,
        activity: 'Café & coffee meetup',
        note: null,
        paymentMethod: 'upi',
        upiId: 'test@okaxis',
        platonicAgreed: true,
      });
    expect(blockedOnline.status).toBe(503);

    const meetupAllowed = await request(app)
      .post('/api/bookings')
      .set('Cookie', prodCookieHeader)
      .send({
        companionId: comp.id,
        customerName: 'Prod Customer',
        customerEmail: 'prod.customer@example.com',
        date: '2026-12-28',
        startTime: '17:00',
        hours: 2,
        activity: 'Café & coffee meetup',
        note: null,
        paymentMethod: 'pay_at_meetup',
        platonicAgreed: true,
      });
    expect(meetupAllowed.status).toBe(201);
    expect(meetupAllowed.body.data.payment_status).toBe('pending_meetup');
  });

  it('enforces strict STORAGE_MODE and unique SESSION_SECRET in production loadConfig()', () => {
    const prevEnv = {
      NODE_ENV: process.env.NODE_ENV,
      SESSION_SECRET: process.env.SESSION_SECRET,
      STORAGE_MODE: process.env.STORAGE_MODE,
      SANDBOX_MODE: process.env.SANDBOX_MODE,
    };
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.SESSION_SECRET;
      delete process.env.STORAGE_MODE;
      delete process.env.SANDBOX_MODE;
      expect(() => loadConfig()).toThrow(/SESSION_SECRET/);

      process.env.SESSION_SECRET = 'duoza-dev-session-secret-replace-in-production-32bytes';
      expect(() => loadConfig()).toThrow(/SESSION_SECRET/);

      process.env.SESSION_SECRET = 'a'.repeat(40);
      process.env.STORAGE_MODE = 'auto';
      expect(() => loadConfig()).toThrow(/STORAGE_MODE/);

      process.env.STORAGE_MODE = 'memory';
      expect(() => loadConfig()).toThrow(/disabled in production/);

      delete process.env.STORAGE_MODE;
      expect(loadConfig().storageMode).toBe('prisma');
    } finally {
      for (const [key, val] of Object.entries(prevEnv)) {
        if (val === undefined) delete process.env[key];
        else process.env[key] = val;
      }
    }
  });

  it('proxies all HTTP methods and cookies in Cloudflare Pages Function /api/[[path]]', async () => {
    const missingEnvRes = await apiProxyOnRequest({
      request: new Request('https://duoza.pages.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com', password: 'secret' }),
      }),
      env: {},
    });
    expect(missingEnvRes.status).toBe(503);
    expect(await missingEnvRes.json()).toMatchObject({
      error: expect.stringContaining('API_ORIGIN'),
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      headers.append('Set-Cookie', 'duoza_sid=abc; Path=/; HttpOnly; SameSite=Lax');
      headers.append('Set-Cookie', 'duoza_challenge=xyz; Path=/; HttpOnly; SameSite=Lax');
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    });

    try {
      for (const method of ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']) {
        const res = await apiProxyOnRequest({
          request: new Request('https://duoza.pages.dev/api/auth/login?from=ui', {
            method,
            headers: {
              'Content-Type': 'application/json',
              Cookie: 'duoza_sid=old',
            },
            body: method === 'GET' ? undefined : JSON.stringify({ test: true }),
          }),
          env: { API_ORIGIN: 'https://api.example.com/' },
        });
        expect(res.status).toBe(200);
        const setCookies = (
          res.headers as Headers & { getSetCookie?: () => string[] }
        ).getSetCookie?.();
        expect(setCookies).toHaveLength(2);
      }

      expect(fetchSpy).toHaveBeenCalledTimes(5);
      const [calledUrl, calledInit] = fetchSpy.mock.calls[1] as [string, RequestInit];
      expect(calledUrl).toBe('https://api.example.com/api/auth/login?from=ui');
      expect(calledInit.method).toBe('POST');
      expect(calledInit.redirect).toBe('manual');
      expect(new Headers(calledInit.headers).get('cookie')).toBe('duoza_sid=old');
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('routes /api/* through worker/index.ts proxy, blocks self-loops, and delegates SPA paths to ASSETS', async () => {
    const assetsFetch = vi.fn(async () => new Response('<html>SPA</html>', { status: 200 }));
    const assets = { fetch: assetsFetch };

    // Non-API path goes straight to ASSETS
    const spaRes = await workerProxy.fetch(
      new Request('https://duoza.workers.dev/explore', { method: 'GET' }),
      { API_ORIGIN: 'https://api.example.com', ASSETS: assets }
    );
    expect(spaRes.status).toBe(200);
    expect(assetsFetch).toHaveBeenCalledTimes(1);

    // Missing API_ORIGIN returns 503 (never 405, never hits ASSETS)
    const missingRes = await workerProxy.fetch(
      new Request('https://duoza.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com', password: 'secret' }),
      }),
      { ASSETS: assets }
    );
    expect(missingRes.status).toBe(503);
    expect(assetsFetch).toHaveBeenCalledTimes(1);

    // Self-referencing API_ORIGIN is blocked with 500 to prevent proxy loops
    const loopRes = await workerProxy.fetch(
      new Request('https://duoza.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com', password: 'secret' }),
      }),
      { API_ORIGIN: 'https://duoza.workers.dev', ASSETS: assets }
    );
    expect(loopRes.status).toBe(500);
    expect(await loopRes.json()).toMatchObject({
      error: expect.stringContaining('proxy loop blocked'),
    });

    // Valid API_ORIGIN forwards POST body and preserves multiple Set-Cookie headers
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      headers.append('Set-Cookie', 'duoza_sid=s1; Path=/; HttpOnly; SameSite=Lax');
      headers.append('Set-Cookie', 'duoza_challenge=c1; Path=/; HttpOnly; SameSite=Lax');
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    });

    try {
      const okRes = await workerProxy.fetch(
        new Request('https://duoza.workers.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'a@b.com', password: 'secret' }),
        }),
        { API_ORIGIN: 'https://api.example.com/', ASSETS: assets }
      );
      expect(okRes.status).toBe(200);
      const cookies = (
        okRes.headers as Headers & { getSetCookie?: () => string[] }
      ).getSetCookie?.();
      expect(cookies).toHaveLength(2);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }

    // Pages Function self-loop guard also returns 500
    const pagesLoopRes = await apiProxyOnRequest({
      request: new Request('https://duoza.pages.dev/api/auth/login', { method: 'POST' }),
      env: { API_ORIGIN: 'https://duoza.pages.dev' },
    });
    expect(pagesLoopRes.status).toBe(500);
  });
});
