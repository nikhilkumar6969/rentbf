export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type PaymentMethod = 'upi' | 'card' | 'pay_at_meetup';

export type PaymentStatus = 'paid' | 'pending_meetup' | 'failed' | 'refunded';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export interface Companion {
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

export interface CompanionAvailability {
  is_available: boolean;
  available_days: string[];
  available_hours: string;
  bookedSlots: {
    start_time: string;
    hours: number;
    status: Booking['status'];
  }[];
}

export interface Review {
  id: string;
  companion_id: string;
  user_id?: string | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Booking {
  id: string;
  companion_id: string;
  user_id?: string | null;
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
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
}

export type UserRole = 'user' | 'companion' | 'admin';

export interface AuthUser {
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

export interface AuthState {
  authenticated: boolean;
  requiresTwoFactor: boolean;
  user: AuthUser | null;
  sessionCount: number;
  passkeysCount: number;
  googleOAuthConfigured: boolean;
}

export interface PublicSession {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface PasskeySummary {
  id: string;
  name: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface TotpSetupData {
  otpauthUri: string;
  qrCodeDataUrl: string;
  manualSecret: string;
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

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  city: string | null;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  created_at: string;
}

export interface ChatMessage {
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

export interface SafetyReport {
  id: string;
  reporter_id: string | null;
  companion_id: string;
  reason: string;
  details: string;
  status: ReportStatus;
  created_at: string;
}

export interface UserBlock {
  id: string;
  user_id: string;
  companion_id: string;
  created_at: string;
}

export type Page =
  | 'home'
  | 'explore'
  | 'companion'
  | 'bookings'
  | 'auth'
  | 'security'
  | 'companion-portal'
  | 'admin'
  | 'terms'
  | 'privacy'
  | 'safety'
  | 'contact'
  | 'not-found';
