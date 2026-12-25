import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Membuat BoxQu kosong untuk dipakai orang lain.  Pakai: node scripts/buat-template.mjs <folder-tujuan> */
const tujuan = process.argv[2];
if (!tujuan) { console.error('Tulis folder tujuannya.'); process.exit(1); }
const TEMPLATE = 'musa-cmyk/boxqu-template';
const buang = /^(data\/|docs\/gambar\/(laptop|tombol)|docs\/gambar\/potret\.py|scripts\/(template\/|buat-template)|README\.md|meta\/|\.github\/FUNDING)/;
const berkas = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).trim().split('\n').filter((b) => !buang.test(b));
const lama = execFileSync('git', ['-C', tujuan, 'ls-files'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
for (const b of lama) rmSync(join(tujuan, b), { force: true });
const tulis = (nama, isi) => { mkdirSync(dirname(join(tujuan, nama)), { recursive: true }); writeFileSync(join(tujuan, nama), typeof isi === 'string' ? isi : `${JSON.stringify(isi, null, 2)}\n`); };
for (const b of berkas) { mkdirSync(dirname(join(tujuan, b)), { recursive: true }); cpSync(b, join(tujuan, b)); }

const keTemplate = (nama) => tulis(nama, readFileSync(nama, 'utf8').replaceAll('github.com/musa-cmyk/boxqu', `github.com/${TEMPLATE}`));
for (const nama of ['NOTICE', 'src/situs.mjs']) keTemplate(nama);
tulis('README.md', readFileSync('scripts/template/README.md', 'utf8'));
tulis('pengaturan.json', { nama: 'BoxQu', repo: '', pemilik: '', tentang: '' });
tulis('data/rak.json', '[\n  { "id": "unggulan", "nama": "Unggulan" },\n  { "id": "alat", "nama": "Alat" },\n  { "id": "belajar", "nama": "Belajar" }\n]\n');
tulis('data/pendukung.json', '[]\n');
tulis('data/karya/.gitkeep', '');
tulis('data/ikon/.gitkeep', '');
tulis('meta/info.json', { schema: 1, announcements: [], donation: { saweria: 'https://saweria.co/pixeldev', trakteer: '', github: '', message: 'BoxQu gratis dan open source. Kalau terbantu, traktir kopi pembuatnya.' } });
console.log(`${berkas.length} berkas disalin ke ${tujuan}`);
