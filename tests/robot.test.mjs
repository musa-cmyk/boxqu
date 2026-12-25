import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bacaPerintah, tangani } from '../scripts/atur.mjs';
import { buatJudul, bukaKatalog, rapikan, ringkasReadme } from '../scripts/lib/katalog.mjs';
import { bacaStatistik, pilihBerkas } from '../scripts/lib/statistik.mjs';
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

const banyak = (isi) => atur(isi, { issue: { number: 9, title: 'Atur: semua', body: '' } });
test('banyak karya disusun dalam satu balasan', async () => {
  const { dir, hasil } = await banyak('/rak-baru Kreatif: alfa, beta\n/sembunyi beta');
  assert.equal(hasil.aksi, 'terbit');
  const [a, b] = bukaKatalog(dir).semua(); assert.deepEqual([a.rak, b.rak, b.sembunyi], ['kreatif', 'kreatif', true]);
});
test('susunan dengan nama karya salah tidak mengubah apa pun', async () => {
  const { hasil, karya, t } = await banyak('/rak Alat harian: alfa, tidak-ada');
  assert.equal(hasil.aksi, 'keliru'); assert.equal(karya.rak, 'sekolah'); assert.match(t.tulis[0].isi.body, /tidak-ada/);
  assert.equal((await banyak('/judul Baru: alfa')).hasil.aksi, 'keliru'); assert.equal((await banyak('/rak Alat harian')).hasil.aksi, 'keliru');
});
test('lebih dari tiga repo baru cukup satu issue', async () => {
  const dir = contoh(); const t = tiruan({ daftar: [...LENGKAP, ...[11, 12, 13, 14].map((i) => repo(i, `r${i}`))] });
  await jalankan(dir, t); assert.deepEqual(t.tulis.map((x) => x.isi.title), ['Atur: semua']);
});
test('tautan hanya menerima https dan bisa dimatikan', async () => {
  assert.equal((await atur('/tautan https://contoh.id/app')).karya.web, 'https://contoh.id/app');
  assert.equal((await atur('/tautan mati')).karya.tombol, false);
  for (const buruk of ['javascript:alert(1)', 'http://contoh.id', 'contoh']) assert.equal((await atur(`/tautan ${buruk}`)).hasil.aksi, 'keliru');
});
test('berkas unduhan yang dipilih', () => {
  const a = (...n) => n.map((name) => ({ name, browser_download_url: `u/${name}` }));
  assert.equal(pilihBerkas(a('Ambilin-HP-armv7-52.apk', 'Ambilin.apk'), /\.apk$/, 'm/ambilin'), 'https://github.com/m/ambilin/releases/latest/download/Ambilin.apk');
  assert.equal(pilihBerkas(a('X-armv7-1.apk', 'X-universal-1.apk'), /\.apk$/, 'm/x'), 'u/X-universal-1.apk');
  assert.equal(pilihBerkas(a('update.json'), /\.apk$/, 'm/x'), null);
});
test('statistik: rilis, tanpa rilis, dan gangguan', async () => {
  const r = repo(1, 'alfa', { stargazers_count: 7, has_pages: true });
  const dari = (jawab) => async (m, j) => jawab[Object.keys(jawab).find((k) => j.includes(k))];
  const rilis = await bacaStatistik(dari({ releases: { status: 200, data: { tag_name: 'v1.8-build10', published_at: '2026-12-25T18:00:00Z', assets: [] } } }), r);
  assert.deepEqual([rilis.bintang, rilis.versi, rilis.tanggal, rilis.web], [7, '1.8', '2026-12-26', 'https://musa-cmyk.github.io/alfa/']);
  const commit = (type, date) => ({ author: { type }, commit: { committer: { date } } });
  const tanpa = await bacaStatistik(dari({ releases: { status: 404 }, commits: { status: 200, data: [commit('Bot', '2026-12-25T01:00:00Z'), commit('User', '2026-12-20T01:00:00Z')] } }), { ...r, has_pages: false, homepage: 'javascript:alert(1)' });
  assert.deepEqual([tanpa.versi, tanpa.tanggal, tanpa.web], [null, '2026-12-20', null]);
  const ganggu = await bacaStatistik(dari({ releases: { status: 500 } }), r, { versi: '1.7', apk: 'https://x/y.apk', tanggal: '2026-12-01' });
  assert.deepEqual([ganggu.versi, ganggu.apk, ganggu.bintang], ['1.7', 'https://x/y.apk', 7]);
});
