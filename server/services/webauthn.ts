import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import type { AppConfig } from '../config';
import type { PasskeyRecord, UserRecord } from '../types';

export async function buildRegistrationOptions(
  user: UserRecord,
  existingPasskeys: PasskeyRecord[],
  config: AppConfig
) {
  return generateRegistrationOptions({
    rpName: config.rpName,
    rpID: config.rpId,
    userName: user.email,
    userID: Buffer.from(user.id, 'utf8'),
    userDisplayName: user.name,
    attestationType: 'none',
    excludeCredentials: existingPasskeys.map((pk) => ({
      id: pk.credentialId,
      transports: pk.transports as AuthenticatorTransport[],
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  });
}

export async function verifyPasskeyRegistrationResponse(
  response: RegistrationResponseJSON,
  expectedChallenge: string,
  config: AppConfig
) {
  return verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: config.rpOrigin,
    expectedRPID: config.rpId,
    requireUserVerification: false,
  });
}

export async function buildAuthenticationOptions(
  allowPasskeys: PasskeyRecord[] | undefined,
  config: AppConfig
) {
  return generateAuthenticationOptions({
    rpID: config.rpId,
    userVerification: 'preferred',
    ...(allowPasskeys && allowPasskeys.length > 0
      ? {
          allowCredentials: allowPasskeys.map((pk) => ({
            id: pk.credentialId,
            transports: pk.transports as AuthenticatorTransport[],
          })),
        }
      : {}),
  });
}

export async function verifyPasskeyAuthenticationResponse(
  response: AuthenticationResponseJSON,
  expectedChallenge: string,
  passkey: PasskeyRecord,
  config: AppConfig
) {
  return verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: config.rpOrigin,
    expectedRPID: config.rpId,
    requireUserVerification: false,
    credential: {
      id: passkey.credentialId,
      publicKey: passkey.publicKey,
      counter: passkey.counter,
      transports: passkey.transports as AuthenticatorTransport[],
    },
  });
}
