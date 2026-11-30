import type { MetadataRoute } from 'next';

/** Instalacja jako aplikacja (komputer i telefon): przeglądarka pokaże „Zainstaluj”. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Biznes bez dramatów · Finanse',
    short_name: 'BBD Finanse',
    description: 'Umowy, raty, koszty, VAT, PIT i ZUS w jednym miejscu.',
    start_url: '/aplikacja',
    scope: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#1E293B',
    lang: 'pl',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
