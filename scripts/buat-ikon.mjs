import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

/** Semua ukuran ikon berasal dari satu gambar: src/components/Lambang.astro. */
const lambang = readFileSync('src/components/Lambang.astro', 'utf8').match(/<svg[\s\S]*<\/svg>/)[0].replace('width={ukuran} height={ukuran} ', 'xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', '');
const penuh = lambang.replace(' rx="15"', '');
const isi = penuh.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<rect width="64"[^>]*>/, '');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#14213d"/><g transform="translate(32 32) scale(.86) translate(-32 -32)">${isi}</g></svg>`;
const png = (svg, ukuran) => sharp(Buffer.from(svg), { density: 72 * (ukuran / 64) * 2 }).resize(ukuran, ukuran).png().toBuffer();

mkdirSync('public/ikon', { recursive: true });
writeFileSync('public/ikon/ikon.svg', lambang);
writeFileSync('public/ikon/ikon-192.png', await png(lambang, 192));
writeFileSync('public/ikon/ikon-512.png', await png(lambang, 512));
writeFileSync('public/ikon/ikon-maskable-512.png', await png(maskable, 512));
writeFileSync('public/ikon/apple-touch-icon.png', await png(penuh, 180));
const kecil = await png(lambang, 32);
const kepala = Buffer.alloc(22);
kepala.writeUInt16LE(1, 2); kepala.writeUInt16LE(1, 4); kepala[6] = 32; kepala[7] = 32;
kepala.writeUInt16LE(1, 10); kepala.writeUInt16LE(32, 12); kepala.writeUInt32LE(kecil.length, 14); kepala.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([kepala, kecil]));
