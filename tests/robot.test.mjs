import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bacaPerintah, tangani } from '../scripts/atur.mjs';
import { buatJudul, bukaKatalog, rapikan, ringkasReadme } from '../scripts/lib/katalog.mjs';
import { selaraskan } from '../scripts/selaras.mjs';

const contoh = () => { const dir = mkdtempSync(join(tmpdir(), 'boxqu-')); cpSync('tests/contoh', dir, { recursive: true }); return dir; };
const repo = (id, name, lain = {}) => ({ id, name, full_name: `musa-cmyk/${name}`, private: false, fork: false, description: null, ...lain });
/** GitHub tiruan: daftar repo, status tiap repo, dan catatan semua permintaan tulis. */
function tiruan({ daftar, statusDaftar = 200, hilang = 404, readme }) {
  const tulis = [];
  const gh = async (metode, jalur, isi) => {
    if (metode !== 'GET') { tulis.push({ metode, jalur, isi }); return { status: 201, data: {} }; }
    if (jalur.startsWith('/users/')) return { status: statusDaftar, data: statusDaftar === 200 ? daftar : null };
    if (jalur.endsWith('/readme')) return readme ? { status: 200, data: { content: Buffer.from(readme).toString('base64') } } : { status: 404, data: null };
    return { status: hilang, data: null };
  };
  return { gh, tulis };
}
const jalankan = (dir, t) => selaraskan({ gh: t.gh, dir, pemilik: 'musa-cmyk', repoIni: 'musa-cmyk/boxqu', hariIni: '2026-12-26' });
const LENGKAP = [repo(1, 'alfa'), repo(2, 'beta')];

test('repo baru masuk rak Baru masuk dan pemilik dikirimi issue', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [...LENGKAP, repo(3, 'Gama', { description: 'Mencatat <b>jadwal</b> piket.' })] });
  const hasil = await jalankan(dir, t);
  assert.equal(hasil.baru.length, 1);
  const gama = bukaKatalog(dir).semua().find((k) => k.slug === 'gama');
  assert.deepEqual([gama.id, gama.rak, gama.judul, gama.penjelasan, gama.ditambahkan], [3, 'baru', 'Gama', 'Mencatat jadwal piket.', '2026-12-26']);
  assert.equal(t.tulis.length, 1); assert.equal(t.tulis[0].isi.title, 'Atur: Gama'); assert.match(t.tulis[0].isi.body, /Sekolah, Alat/);
  assert.equal((await jalankan(dir, t)).baru.length, 0); assert.equal(t.tulis.length, 1);
});
test('fork, BoxQu sendiri, dan repo private tidak masuk', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [...LENGKAP, repo(4, 'tiruan', { fork: true }), repo(5, 'BoxQu'), repo(6, 'rahasia', { private: true }), repo(7, 'musa-cmyk')] });
  assert.equal((await jalankan(dir, t)).baru.length, 0); assert.equal(bukaKatalog(dir).semua().length, 2);
});
test('gangguan atau daftar kosong tidak menghapus karya', async () => {
  for (const t of [tiruan({ daftar: [], statusDaftar: 500 }), tiruan({ daftar: [] }), tiruan({ daftar: [LENGKAP[0]], hilang: 503 })]) {
    const dir = contoh(); await jalankan(dir, t); assert.equal(bukaKatalog(dir).semua().length, 2);
  }
});
test('repo yang jadi private hilang dari data tanpa disebut di issue', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [LENGKAP[0]] });
  assert.equal((await jalankan(dir, t)).hilang, 1);
  assert.equal(existsSync(join(dir, 'karya/beta.json')), false); assert.equal(existsSync(join(dir, 'ikon/beta.svg')), false); assert.equal(t.tulis.length, 0);
});
test('repo berganti nama tetap di raknya', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [repo(1, 'alfa-jaya'), LENGKAP[1]] });
  const hasil = await jalankan(dir, t); assert.deepEqual([hasil.baru.length, hasil.hilang, hasil.berubah], [0, 0, 1 + 1]);
  const k = bukaKatalog(dir).semua().find((x) => x.id === 1);
  assert.deepEqual([k.slug, k.repo, k.judul, k.rak], ['alfa-jaya', 'musa-cmyk/alfa-jaya', 'Alfa', 'sekolah']);
});
test('tanpa deskripsi, penjelasan diambil dari README', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [...LENGKAP, repo(8, 'delta')], readme: '<p align="center"><img src="x"></p>\n\n# Delta\n\n[![b](u)](v)\n\n**Delta** membantu guru [menyusun](x) jadwal pelajaran tanpa bentrok.\n' });
  await jalankan(dir, t); assert.equal(bukaKatalog(dir).semua().find((k) => k.id === 8).penjelasan, 'Delta membantu guru menyusun jadwal pelajaran tanpa bentrok.');
});
test('nama repo dirapikan menjadi judul', () => {
  assert.deepEqual(['capy-journal', 'IQRAapp', 'lapor-tadz-', 'tb_putra'].map(buatJudul), ['Capy Journal', 'IQRAapp', 'Lapor Tadz', 'Tb Putra']);
});
test('teks panjang dipotong di akhir kalimat', () => {
  const a = `Kalimat pertama yang cukup panjang untuk dipakai. ${'kata '.repeat(60)}`;
  assert.equal(rapikan(a), 'Kalimat pertama yang cukup panjang untuk dipakai.');
  assert.ok(rapikan('kata '.repeat(80)).length <= 180); assert.equal(ringkasReadme('# Judul saja'), '');
});

const kejadian = (isi, lain = {}) => ({ action: 'created', issue: { number: 9, title: 'Atur: alfa', body: '' }, comment: { id: 1, body: isi }, repository: { full_name: 'musa-cmyk/boxqu', owner: { login: 'musa-cmyk' } }, sender: { login: 'musa-cmyk' }, ...lain });
const atur = async (isi, lain) => { const dir = contoh(); const t = tiruan({}); const hasil = await tangani({ kejadian: kejadian(isi, lain), gh: t.gh, dir }); return { dir, t, hasil, karya: bukaKatalog(dir).semua().find((k) => k.slug === 'alfa') }; };

test('pemilik memindahkan rak dan mengganti penjelasan sekaligus', async () => {
  const { hasil, karya } = await atur('/rak alat harian\n/penjelasan Mencatat hal baru.');
  assert.equal(hasil.aksi, 'terbit'); assert.deepEqual([karya.rak, karya.penjelasan], ['alat-harian', 'Mencatat hal baru.']);
});
test('perintah dari orang lain diabaikan', async () => {
  const { hasil, karya, t } = await atur('/rak Alat harian', { sender: { login: 'orang-lain' } });
  assert.equal(hasil.aksi, 'abaikan'); assert.equal(karya.rak, 'sekolah'); assert.equal(t.tulis.length, 0);
});
test('rak yang tidak dikenal tidak mengubah apa pun', async () => {
  const { hasil, karya, t } = await atur('/judul Baru\n/rak Dapur');
  assert.equal(hasil.aksi, 'keliru'); assert.deepEqual([karya.judul, karya.rak], ['Alfa', 'sekolah']); assert.match(t.tulis[0].isi.body, /rak-baru Dapur/);
});
test('rak baru dibuat dari perintah', async () => {
  const { dir, karya } = await atur('/rak-baru Media & video');
  assert.equal(karya.rak, 'media-video'); assert.deepEqual(JSON.parse(readFileSync(join(dir, 'rak.json'), 'utf8')).at(-1), { id: 'media-video', nama: 'Media & video' });
});
test('sembunyi lalu tampil lagi lewat /rak', async () => {
  const { karya } = await atur('/sembunyi'); assert.equal(karya.sembunyi, true);
  const { karya: lagi } = await atur('/sembunyi\n/rak Sekolah'); assert.equal(lagi.sembunyi, undefined);
});
test('contoh di dalam blok kode tidak dijalankan', () => {
  assert.deepEqual(bacaPerintah('```\n/rak Sekolah\n```\n> /sembunyi\nhalo'), []);
});
