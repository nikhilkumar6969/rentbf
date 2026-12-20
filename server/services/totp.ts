import { generateSecret, generateURI, verify } from 'otplib';
import QRCode from 'qrcode';

export interface TotpEnrollment {
  secret: string;
  otpauthUri: string;
  qrCodeDataUrl: string;
}

/**
 * Generate a new Base32 TOTP secret, otpauth URI, and QR code data URL via otplib.
 */
export async function createTotpEnrollment(email: string, issuer = 'DUOZA'): Promise<TotpEnrollment> {
  const secret = generateSecret();
  const otpauthUri = generateURI({
    issuer,
    label: email,
    secret,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  return { secret, otpauthUri, qrCodeDataUrl };
}

/**
 * Verify a 6-digit TOTP token using otplib with +/- 30s clock-skew tolerance.
 */
export async function verifyTotpToken(secret: string, rawToken: string): Promise<boolean> {
  const token = rawToken.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(token)) {
    return false;
  }

  try {
    const result = await verify({
      secret,
      token,
      epochTolerance: 30,
    });
    return result.valid;
  } catch {
    return false;
  }
}
