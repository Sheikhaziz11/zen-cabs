export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type BookingSource = 'phone' | 'whatsapp' | 'website' | 'other';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type PaymentMethod = 'cash' | 'upi' | 'bank_transfer' | 'card' | 'other';

export type Booking = {
  id: string;
  booking_id: string;
  customer_name: string;
  customer_phone: string;
  booking_date: string; // YYYY-MM-DD
  booking_time: string | null;
  pickup_location: string;
  drop_location: string;
  car_type: string;
  vehicle_name: string | null;
  trip_details: string | null;
  price: number;
  booking_status: BookingStatus;
  booking_source: BookingSource;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  created_at: string;
  updated_at: string;
};

export type BookingInput = Omit<Booking, 'id' | 'booking_id' | 'created_at' | 'updated_at'>;

export const CAR_TYPES = ['Hatchback', 'Sedan', 'SUV', 'Innova', 'Tempo Traveller', 'Urbania', 'Other'] as const;

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const SOURCE_LABELS: Record<BookingSource, string> = {
  phone: 'Phone Call',
  whatsapp: 'WhatsApp',
  website: 'Website',
  other: 'Other',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  partial: 'Partially Paid',
  paid: 'Paid',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
  bank_transfer: 'Bank Transfer',
  card: 'Card',
  other: 'Other',
};

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_7_days'
  | 'this_month'
  | 'last_month'
  | 'custom'
  | 'all';

export type BookingFilters = {
  search: string;
  datePreset: DateRangePreset;
  dateFrom?: string;
  dateTo?: string;
  status: BookingStatus | 'all';
  carType: string | 'all';
  source: BookingSource | 'all';
  payment: PaymentStatus | 'all';
};

export const DEFAULT_FILTERS: BookingFilters = {
  search: '',
  datePreset: 'all',
  status: 'all',
  carType: 'all',
  source: 'all',
  payment: 'all',
};
