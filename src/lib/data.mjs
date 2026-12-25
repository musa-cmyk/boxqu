import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAK_BARU, bukaKatalog } from '../../scripts/lib/katalog.mjs';

const katalog = bukaKatalog('data');

/** Isi ikon siap tempel, atau inisial bila karya belum punya ikon. */
function bacaIkon({ ikon, judul }) {
  const jalur = ikon && join('data/ikon', ikon);
  if (!jalur || !existsSync(jalur)) return { inisial: judul.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join('') };
  const jenis = ikon.endsWith('.svg') ? 'image/svg+xml' : ikon.endsWith('.webp') ? 'image/webp' : 'image/png';
  return { gambar: `data:${jenis};base64,${readFileSync(jalur).toString('base64')}` };
}

export const karya = katalog.semua().filter((k) => !k.sembunyi).map((k) => ({ ...k, ...bacaIkon(k), alamat: `https://github.com/${k.repo}` }));
const dikenal = katalog.rak();
const yatim = karya.filter((k) => k.rak === RAK_BARU || !dikenal.some((r) => r.id === k.rak));
export const rak = [{ id: RAK_BARU, nama: 'Baru masuk', isi: yatim }, ...dikenal.map((r) => ({ ...r, isi: karya.filter((k) => k.rak === r.id) }))].filter((r) => r.isi.length);
