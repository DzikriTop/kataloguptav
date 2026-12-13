import Link from 'next/link';
import { Camera, Speaker, Cpu, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';

const DIVISIONS = [
  {
    name: 'Dokumentasi',
    slug: 'dokumentasi',
    description:
      'Jasa fotografi, videografi acara sekolah, wisuda, profil perusahaan, live streaming dan Photobooth.',
    icon: Camera,
    badge: 'Media & Visual',
  },
  {
    name: 'Sound System',
    slug: 'sound-system',
    description:
      'Penyewaan perangkat audio profesional untuk seminar, pentas seni, upacara, dan rapat.',
    icon: Speaker,
    badge: 'Audio Engineering',
  },
  {
    name: 'Produk',
    slug: 'produk',
    description:
      'Merchandise kustom, perakitan perangkat elektronika terapan, dan produk kreatif siswa TAV.',
    icon: Cpu,
    badge: 'Karya & Manufaktur',
  },
  {
    name: 'AC & CCTV',
    slug: 'ac-cctv',
    description:
      'Layanan instalasi, perawatan berkala (cuci AC), serta pemasangan sistem keamanan CCTV.',
    icon: ShieldCheck,
    badge: 'Teknisi & Instalasi',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-orange-50/40 via-white to-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-700">
            <Sparkles className="h-3.5 w-3.5" />
            Layanan Profesional Internal &amp; Umum
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Solusi Teknologi, Audio Visual &amp; Teknisi dari{' '}
            <span className="text-orange-600">Unit Produksi TAV</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Pesan jasa dokumentasi, sewa sound system, produk kreatif elektronika, hingga perawatan
            AC &amp; CCTV secara mudah, transparan, dan terstandar industri.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="#divisi"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 sm:w-auto"
            >
              Jelajahi Katalog Layanan
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section id="divisi" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Divisi Utama Kami
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Pilih Layanan Sesuai Kebutuhan Anda
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-500">
            Tersedia untuk kegiatan internal warga sekolah maupun penyewaan oleh masyarakat umum dan
            instansi luar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DIVISIONS.map((div) => {
            const IconComponent = div.icon;
            return (
              <Link
                key={div.slug}
                href={`/divisi/${div.slug}`}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-orange-500 hover:shadow-xl hover:shadow-orange-500/5"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition-colors group-hover:bg-orange-600 group-hover:text-white">
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      {div.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-orange-600">
                    {div.name}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {div.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-orange-600">
                  Lihat Katalog
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}