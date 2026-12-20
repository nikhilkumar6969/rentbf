import { OAuth2Client } from 'google-auth-library';
import type { AppConfig } from '../config';

export interface GoogleUserProfile {
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}

export interface GoogleOAuthProvider {
  isConfigured(): boolean;
  getAuthorizationUrl(state: string): string;
  exchangeCodeForProfile(code: string): Promise<GoogleUserProfile>;
}

export function createGoogleOAuthProvider(config: AppConfig): GoogleOAuthProvider {
  const configured = Boolean(config.googleClientId && config.googleClientSecret);

  const client = configured
    ? new OAuth2Client(config.googleClientId, config.googleClientSecret, config.googleRedirectUri)
    : null;

  return {
    isConfigured() {
      return configured;
    },

    getAuthorizationUrl(state: string): string {
      if (!client) {
        throw new Error('Google OAuth is not configured.');
      }
      return client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'select_account',
        scope: ['openid', 'email', 'profile'],
        state,
      });
    },

    async exchangeCodeForProfile(code: string): Promise<GoogleUserProfile> {
      if (!client) {
        throw new Error('Google OAuth is not configured.');
      }
      const { tokens } = await client.getToken(code);
      if (!tokens.id_token) {
        throw new Error('Google OAuth response did not include an ID token.');
      }

      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: config.googleClientId,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.sub || !payload.email) {
        throw new Error('Google ID token is missing required user claims.');
      }

      return {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name || payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
        emailVerified: Boolean(payload.email_verified),
      };
    },
  };
}
