import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// Menjalankan pengecekan sesi Supabase pada setiap request ke route admin
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

// Batasi middleware hanya ke /admin dan seluruh sub-halamannya
export const config = {
  matcher: ['/admin/:path*'],
};