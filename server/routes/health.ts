import { Router } from 'express';
import type { AppConfig } from '../config';
import type { GoogleOAuthProvider } from '../services/googleOAuth';
import type { AppStore } from '../services/store';

export function createHealthRouter(
  store: AppStore,
  config: AppConfig,
  googleOAuth: GoogleOAuthProvider
) {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      storage: store.mode,
      googleOAuthConfigured: googleOAuth.isConfigured(),
      rpId: config.rpId,
      cookieSecure: config.cookieSecure,
    });
  });

  return router;
}
