/** Satu-satunya tempat identitas situs. Ubah di sini saja. */
const situs = {
  nama: 'BoxQu',
  slogan: 'Satu kardus berisi semua karya musa-cmyk. Buka, pilih raknya, lalu masuk ke reponya.',
  repo: 'musa-cmyk/boxqu',
  asal: 'https://musa-cmyk.github.io',
  dasar: '/boxqu/',
  pembuat: 'musa-cmyk',
  brand: 'Ruang Digital',
  saweria: 'https://saweria.co/pixeldev',
  ajakanSetelah: 10,
  terang: '#ffffff',
  gelap: '#101a30',
};
situs.alamat = situs.asal + situs.dasar;
situs.github = `https://github.com/${situs.repo}`;
situs.atribusi = `Dibuat oleh ${situs.pembuat} · ${situs.brand}`;
export default situs;
