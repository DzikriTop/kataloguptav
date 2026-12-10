import type { Metadata } from 'next';
   import './globals.css';

   export const metadata: Metadata = {
     title: 'Unit Produksi TAV - Layanan & Katalog',
     description: 'Sistem Katalog dan Booking Layanan Teknik Audio Video (TAV)',
   };

   export default function RootLayout({
     children,
   }: {
     children: React.ReactNode;
   }) {
     return (
       <html lang="id" className="scroll-smooth">
         <body>{children}</body>
       </html>
     );
   }