import situs from '../situs.mjs';

const ikon = (nama, ukuran, purpose) => ({ src: `${situs.dasar}ikon/${nama}.png`, sizes: `${ukuran}x${ukuran}`, type: 'image/png', purpose });
export const GET = () => new Response(JSON.stringify({
  id: situs.dasar, name: situs.nama, short_name: situs.nama, description: situs.slogan, lang: 'id',
  start_url: situs.dasar, scope: situs.dasar, display: 'standalone', background_color: '#14213d', theme_color: '#14213d',
  icons: [ikon('ikon-192', 192, 'any'), ikon('ikon-512', 512, 'any'), ikon('ikon-maskable-512', 512, 'maskable')],
  shortcuts: [{ name: 'Langsung ke rak', url: `${situs.dasar}#rak`, icons: [{ src: `${situs.dasar}ikon/ikon-192.png`, sizes: '192x192' }] }],
}), { headers: { 'Content-Type': 'application/manifest+json' } });
