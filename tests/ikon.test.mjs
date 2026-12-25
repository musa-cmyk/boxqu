import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { tangani } from '../scripts/atur.mjs';
import { ambilIkon, lepasSudut, pilihIkon } from '../scripts/lib/ikon.mjs';
import { bukaKatalog } from '../scripts/lib/katalog.mjs';
import { selaraskan } from '../scripts/selaras.mjs';

const REPO = { id: 1, name: 'alfa', full_name: 'musa-cmyk/alfa', default_branch: 'main', private: false, fork: false, description: 'Deskripsi repo alfa yang baru.' };
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" rx="2" fill="#f00"/></svg>';
/** GitHub tiruan dari daftar { letak: isi }. */
const dari = (berkas, lain = {}) => async (m, j) => {
  if (m !== 'GET') return { status: 201 };
  if (j.startsWith('/users/')) return { status: 200, data: lain.daftar ?? [REPO] };
  if (j.includes('/git/trees/')) return lain.pohon ?? { status: 200, data: { tree: Object.keys(berkas).map((path) => ({ type: 'blob', path, sha: Buffer.from(path + berkas[path]).toString('hex') })) } };
  if (j.includes('/git/blobs/')) { const path = Object.keys(berkas).find((p) => j.endsWith(Buffer.from(p + berkas[p]).toString('hex'))); return { status: lain.blob ?? 200, data: { content: Buffer.from(berkas[path]).toString('base64') } }; }
  return { status: 404, data: null };
};
const ADAPTIF = '<adaptive-icon xmlns:android="x"><background android:drawable="@color/latar"/><foreground android:drawable="@drawable/ic_launcher_foreground"/></adaptive-icon>';
const VEKTOR = (warna) => `<vector xmlns:android="x" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="${warna}" android:pathData="M30,30h48v48h-48z"/></vector>`;
const android = (warna, latar = '#FF14213D') => ({ 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml': ADAPTIF, 'app/src/main/res/drawable/ic_launcher_foreground.xml': VEKTOR(warna), 'app/src/main/res/values/colors.xml': `<resources><color name="latar">${latar}</color></resources>` });

test('letak ikon yang dikenali dan yang dilewati', () => {
  const pilih = (...p) => pilihIkon(p.map((path) => ({ type: 'blob', path })))?.path ?? null;
  assert.equal(pilih('public/ikon-512.png', 'public/ikon.svg', 'public/favicon.svg'), 'public/ikon.svg');
  assert.equal(pilih('public/ikon-maskable-512.png', 'public/icon-512x512.png'), 'public/icon-512x512.png');
  assert.equal(pilih('node_modules/x/icon.svg', 'public/vite.svg', 'web/uji/icon.svg', 'res/drawable/ikon_awan.xml'), null);
});
test('ikon Android digambar ulang dan berubah saat warnanya berubah', async () => {
  const a = await ambilIkon(dari(android('#FFC6F432')), REPO);
  assert.equal(a.aksi, 'baru'); assert.match(a.isi.toString(), /#14213D.*#C6F432/s);
  const { data } = await sharp(a.isi).resize(20, 20).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([...data.subarray(0, 3)], [20, 33, 61]); assert.deepEqual([...data.subarray(630, 633)], [198, 244, 50]);
  assert.equal((await ambilIkon(dari(android('#FFC6F432')), REPO, a)).aksi, 'sama');
  assert.equal((await ambilIkon(dari(android('#FFC6F432', '#FFFF9FB5')), REPO, a)).aksi, 'baru');
});
test('ikon bawaan Android Studio dianggap belum ada', async () => {
  assert.equal((await ambilIkon(dari(android('#3DDC84')), REPO)).aksi, 'tidak-ada');
});
test('SVG berisi skrip dijadikan gambar biasa', async () => {
  const x = await ambilIkon(dari({ 'public/ikon.svg': SVG.replace('</svg>', '<script>alert(1)</script></svg>') }), REPO);
  assert.equal(x.akhiran, 'webp'); assert.equal(lepasSudut(SVG).includes('rx'), false);
});
test('gangguan tidak menghapus ikon', async () => {
  assert.equal((await ambilIkon(dari({}, { pohon: { status: 500 } }), REPO)).aksi, 'gangguan');
  assert.equal((await ambilIkon(dari({ 'public/ikon.svg': SVG }, { blob: 502 }), REPO)).aksi, 'gangguan');
  assert.equal((await ambilIkon(dari({}, { pohon: { status: 409 } }), REPO)).aksi, 'tidak-ada');
});

const siapkan = (ubah = {}) => { const dir = mkdtempSync(join(tmpdir(), 'boxqu-')); cpSync('tests/contoh', dir, { recursive: true }); const k = bukaKatalog(dir); k.hapus('beta', 'beta.svg'); const alfa = k.semua()[0]; k.simpan({ ...alfa, ...ubah }); return dir; };
const jalankan = async (dir, gh) => { const h = await selaraskan({ gh, dir, pemilik: 'musa-cmyk', repoIni: 'musa-cmyk/boxqu', hariIni: '2026-12-26' }); return { h, k: bukaKatalog(dir).semua()[0] }; };
test('karya tanpa ikon mendapat ikon, lalu ikut berganti saat repo berubah', async () => {
  const dir = siapkan();
  const { h, k } = await jalankan(dir, dari({ 'public/ikon.svg': SVG }));
  assert.deepEqual([h.segar, k.ikon, k.ikonAsal.jalur, k.penjelasan], [1, 'alfa.svg', 'public/ikon.svg', 'Contoh pertama.']);
  assert.equal((await jalankan(dir, dari({ 'public/ikon.svg': SVG }))).h.segar, 0);
  await jalankan(dir, dari({ 'public/ikon.svg': SVG.replace('#f00', '#00f') })); assert.match(readFileSync(join(dir, 'ikon/alfa.svg'), 'utf8'), /#00f/);
  await jalankan(dir, dari({})); assert.equal(existsSync(join(dir, 'ikon/alfa.svg')), true);
});
test('ikon yang dipasang pemilik sendiri tidak ditimpa', async () => {
  const dir = siapkan({ ikon: 'punyaku.png' }); assert.equal((await jalankan(dir, dari({ 'public/ikon.svg': SVG }))).k.ikon, 'punyaku.png');
});
test('penjelasan otomatis mengikuti repo sampai pemilik menulis sendiri', async () => {
  const dir = siapkan({ penjelasanOtomatis: true }); const gh = dari({});
  assert.equal((await jalankan(dir, gh)).k.penjelasan, 'Deskripsi repo alfa yang baru.');
  const isi = (body) => ({ action: 'created', issue: { number: 1, title: 'Atur: alfa' }, comment: { body }, repository: { full_name: 'musa-cmyk/boxqu', owner: { login: 'musa-cmyk' } }, sender: { login: 'musa-cmyk' } });
  await tangani({ kejadian: isi('/penjelasan Tulisanku sendiri.\n/ikon docs/logo.png'), gh, dir });
  const { k } = await jalankan(dir, gh); assert.deepEqual([k.penjelasan, k.ikonJalur], ['Tulisanku sendiri.', 'docs/logo.png']);
  assert.equal((await tangani({ kejadian: isi('/ikon ../../rahasia.png'), gh, dir })).aksi, 'keliru');
});
