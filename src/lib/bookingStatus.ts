import type { Booking } from '@/types';

export const BOOKING_STATUS_STYLES: Record<Booking['status'], string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200/80',
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  completed: 'bg-stone-100 text-stone-700 border-stone-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200/80',
};
