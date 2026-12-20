export type ChallengeType =
  | 'WEBAUTHN_REGISTER'
  | 'WEBAUTHN_AUTH'
  | 'TOTP_SETUP'
  | 'GOOGLE_OAUTH'
  | 'PASSWORD_RESET';

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type UserRole = 'user' | 'companion' | 'admin';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type PaymentMethod = 'upi' | 'card' | 'pay_at_meetup';

export type PaymentStatus = 'paid' | 'pending_meetup' | 'failed' | 'refunded';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companionId: string | null;
  passwordHash: string | null;
  googleId: string | null;
  avatarUrl: string | null;
  isAdultConfirmed: boolean;
  acceptedTermsAt: Date | null;
  twoFactorEnabled: boolean;
  twoFactorSecret: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companionId: string | null;
  avatarUrl: string | null;
  isAdultConfirmed: boolean;
  hasPassword: boolean;
  hasGoogle: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  tokenHash: string;
  userId: string;
  twoFactorVerified: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: Date;
  createdAt: Date;
}

export interface PublicSession {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface PasskeyRecord {
  id: string;
  credentialId: string;
  publicKey: Uint8Array;
  counter: number;
  deviceType: string;
  backedUp: boolean;
  transports: string[];
  name: string;
  userId: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface PublicPasskey {
  id: string;
  name: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface ChallengeRecord {
  id: string;
  token: string;
  challenge: string;
  type: ChallengeType;
  userId: string | null;
  metadata: Record<string, unknown> | null;
  expiresAt: Date;
  createdAt: Date;
}

export interface CompanionRecord {
  id: string;
  name: string;
  age: number;
  city: string;
  bio: string;
  photo_url: string;
  interests: string[];
  hourly_rate: number;
  rating: number;
  reviews_count: number;
  languages: string[];
  available_days: string[];
  available_hours: string;
  is_available: boolean;
  is_suspended: boolean;
  verification_status: VerificationStatus;
  id_doc_type?: string | null;
  id_doc_last4?: string | null;
}

export interface ReviewRecord {
  id: string;
  companion_id: string;
  user_id?: string | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface BookingRecord {
  id: string;
  companion_id: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  date: string;
  start_time: string;
  hours: number;
  activity: string;
  note: string | null;
  total_price: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  status: BookingStatus;
  created_at: string;
}

export interface ChatMessageRecord {
  id: string;
  companion_id: string;
  user_id: string;
  sender_role: UserRole;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface ChatThreadSummary {
  companion_id: string;
  companion_name: string;
  user_id: string;
  customer_name: string;
  last_message: string;
  last_message_at: string;
  message_count: number;
}

export interface SafetyReportRecord {
  id: string;
  reporter_id: string | null;
  companion_id: string;
  reason: string;
  details: string;
  status: ReportStatus;
  created_at: string;
}

export interface UserBlockRecord {
  id: string;
  user_id: string;
  companion_id: string;
  created_at: string;
}

export interface TransactionRecord {
  id: string;
  booking_id: string | null;
  user_id: string;
  companion_id: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  failure_reason: string | null;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  city: string | null;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  created_at: string;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    companionId: user.companionId,
    avatarUrl: user.avatarUrl,
    isAdultConfirmed: user.isAdultConfirmed,
    hasPassword: Boolean(user.passwordHash),
    hasGoogle: Boolean(user.googleId),
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toPublicPasskey(pk: PasskeyRecord): PublicPasskey {
  return {
    id: pk.id,
    name: pk.name,
    deviceType: pk.deviceType,
    backedUp: pk.backedUp,
    createdAt: pk.createdAt.toISOString(),
    lastUsedAt: pk.lastUsedAt ? pk.lastUsedAt.toISOString() : null,
  };
}
