import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buatGitHub } from './lib/github.mjs';
import { RAK_BARU, buatJudul, buatSlug, bukaKatalog, rapikan, ringkasReadme } from './lib/katalog.mjs';

/** Semua repo publik milik pemilik. null bila daftarnya tidak lengkap, supaya tidak ada karya yang terhapus karena gangguan. */
export async function ambilRepo(gh, pemilik) {
  const semua = [];
  for (let hal = 1; hal <= 20; hal += 1) {
    const { status, data } = await gh('GET', `/users/${pemilik}/repos?type=owner&sort=created&direction=asc&per_page=100&page=${hal}`);
    if (status !== 200 || !Array.isArray(data)) return null;
    semua.push(...data);
    if (data.length < 100) return semua.length ? semua : null;
  }
  return null;
}

const pesanBaru = (karya, rak) => [
  `[${karya.judul}](https://github.com/${karya.repo}) sudah tampil di rak **Baru masuk**. Balas issue ini untuk menaruhnya di rak yang tepat, misalnya:`, '',
  '```', `/rak ${rak[0]?.nama ?? 'Sekolah'}`, '/penjelasan Tulis kegunaannya dalam satu atau dua kalimat.', '```', '',
  `Rak yang ada: ${rak.map((r) => r.nama).join(', ')}.`, '',
  'Perintah lain: `/rak-baru Nama rak`, `/judul Judul baru`, `/sembunyi`.',
].join('\n');

/** Menyamakan data dengan daftar repo publik. */
export async function selaraskan({ gh, dir, pemilik, repoIni, hariIni }) {
  const daftar = await ambilRepo(gh, pemilik);
  if (!daftar) return { gangguan: true, baru: [], hilang: 0, berubah: 0 };
  const katalog = bukaKatalog(dir);
  const lewati = new Set([repoIni.toLowerCase(), `${pemilik}/${pemilik}`.toLowerCase(), `${pemilik}/.github`.toLowerCase()]);
  const publik = daftar.filter((r) => !r.private && !r.fork && !lewati.has(r.full_name.toLowerCase()));
  const hasil = { gangguan: false, baru: [], hilang: 0, berubah: 0 };
  const cocok = new Set();

  for (const karya of katalog.semua()) {
    const repo = publik.find((r) => r.id === karya.id) ?? (karya.id === null ? publik.find((r) => r.full_name.toLowerCase() === karya.repo.toLowerCase()) : undefined);
    if (repo) {
      cocok.add(repo.id);
      if (karya.id !== repo.id || karya.repo !== repo.full_name) {
        const slug = buatSlug(repo.full_name);
        if (slug !== karya.slug && !katalog.ada(slug)) { katalog.hapus(karya.slug); karya.slug = slug; }
        katalog.simpan({ ...karya, id: repo.id, repo: repo.full_name });
        hasil.berubah += 1;
      }
      continue;
    }
    // Hanya dihapus bila GitHub memastikan repo itu tidak publik lagi.
    const { status, data } = await gh('GET', karya.id ? `/repositories/${karya.id}` : `/repos/${karya.repo}`);
    if (status === 404 || status === 451 || (status === 200 && data?.private)) { katalog.hapus(karya.slug, karya.ikon); hasil.hilang += 1; }
  }

  let urutan = Math.max(0, ...katalog.semua().map((k) => k.urutan));
  for (const repo of publik) {
    const slug = buatSlug(repo.full_name);
    if (cocok.has(repo.id) || katalog.ada(slug)) continue;
    let penjelasan = rapikan(repo.description);
    if (!penjelasan) {
      const { status, data } = await gh('GET', `/repos/${repo.full_name}/readme`);
      if (status === 200 && data?.content) penjelasan = ringkasReadme(Buffer.from(data.content, 'base64').toString('utf8'));
    }
    urutan += 1;
    const karya = { slug, id: repo.id, repo: repo.full_name, judul: buatJudul(repo.name), penjelasan: penjelasan || 'Belum ada penjelasan.', platform: [], rak: RAK_BARU, ikon: null, urutan, ditambahkan: hariIni };
    katalog.simpan(karya);
    hasil.baru.push(karya);
    await gh('POST', `/repos/${repoIni}/issues`, { title: `Atur: ${repo.name}`, body: pesanBaru(karya, katalog.rak()), assignees: [pemilik] });
  }
  return hasil;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repoIni = process.env.GITHUB_REPOSITORY;
  const hasil = await selaraskan({ gh: buatGitHub({ token: process.env.GITHUB_TOKEN }), dir: 'data', pemilik: repoIni.split('/')[0], repoIni, hariIni: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) });
  if (hasil.gangguan) console.log('::warning::Daftar repo belum bisa dibaca. Data terakhir tetap dipakai.');
  console.log(`Baru: ${hasil.baru.length}, hilang: ${hasil.hilang}, diperbarui: ${hasil.berubah}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `berubah=${hasil.baru.length + hasil.hilang + hasil.berubah > 0}\n`);
}
