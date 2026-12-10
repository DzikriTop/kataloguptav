import { createClient } from '@/lib/supabase/client';

/**
 * Menghapus seluruh riwayat booking terkait suatu produk terlebih dahulu,
 * kemudian menghapus data produk dari tabel `products`.
 */
export async function deleteProductWithHistory(
  productId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();

  try {
    const { error: bookingError } = await supabase
      .from('bookings')
      .delete()
      .eq('product_id', productId);

    if (bookingError) {
      return {
        ok: false,
        error: 'Gagal menghapus riwayat booking terkait: ' + bookingError.message,
      };
    }

    const { error: productError } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (productError) {
      return {
        ok: false,
        error: 'Gagal menghapus produk: ' + productError.message,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus data.',
    };
  }
}