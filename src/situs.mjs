import { readFileSync } from 'node:fs';

/** Identitas situs. Yang dikosongkan di pengaturan.json diisi dari repo tempat situs ini berada. */
const atur = JSON.parse(readFileSync('pengaturan.json', 'utf8'));
const repo = atur.repo || process.env.GITHUB_REPOSITORY || 'nama-kamu/boxqu';
const [akun, namaRepo] = repo.split('/');
const situs = {
  nama: atur.nama || 'BoxQu',
  repo,
  akun,
  pemilik: atur.pemilik || akun,
  tentang: atur.tentang || '',
  asal: `https://${akun.toLowerCase()}.github.io`,
  dasar: namaRepo.toLowerCase() === `${akun}.github.io`.toLowerCase() ? '/' : `/${namaRepo}/`,
  // Pembuat BoxQu. Wajib tetap tampil di halaman Tentang (lihat NOTICE).
  pembuat: 'musa-cmyk',
  brand: 'Ruang Digital',
  web: 'https://ruangdigital-id.vercel.app/',
  asli: 'https://github.com/musa-cmyk/boxqu',
  saweria: 'https://saweria.co/pixeldev',
  ajakanSetelah: 10,
  terang: '#ffffff',
};
situs.slogan = `Satu kardus berisi semua karya ${situs.pemilik}. Buka, lalu pilih raknya.`;
situs.alamat = situs.asal + situs.dasar;
situs.github = `https://github.com/${repo}`;
situs.milikPembuat = akun.toLowerCase() === situs.pembuat;
situs.atribusi = `Dibuat oleh ${situs.pembuat} · ${situs.brand}`;
export default situs;
