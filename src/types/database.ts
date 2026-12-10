export type DivisionType = 'Dokumentasi' | 'Sound System' | 'Produk' | 'AC & CCTV';
export type BookingStatus = 'pending' | 'paid' | 'confirmed' | 'completed' | 'cancelled';

export interface Product {
  id: string;
  name: string;
  slug: string;
  division: DivisionType;
  description: string | null;
  price: number;
  duration_info: string | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_code: string;
  product_id: string;
  customer_name: string;
  customer_type: 'Internal Sekolah' | 'Eksternal / Umum';
  customer_phone: string;
  customer_email: string | null;
  booking_date: string;
  time_slot: string;
  notes: string | null;
  total_price: number;
  payment_proof_url: string | null;
  status: BookingStatus;
  created_at: string;
  products?: {
    name: string;
    division: DivisionType;
    duration_info: string | null;
  };
}