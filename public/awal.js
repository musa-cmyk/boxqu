/** Dijalankan sebelum halaman digambar: tema supaya tidak berkedip, dan kardus tertutup hanya bila JavaScript berjalan. */
(() => {
  const akar = document.documentElement;
  const baca = (k) => { try { return JSON.parse(localStorage.getItem(`boxqu:${k}`)); } catch { return null; } };
  const gelap = matchMedia('(prefers-color-scheme: dark)');
  const pasang = () => {
    const tema = baca('tema') ?? (gelap.matches ? 'gelap' : 'terang');
    akar.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'gelap' ? '#101a30' : '#ffffff');
  };
  pasang();
  gelap.addEventListener('change', pasang);
  addEventListener('storage', pasang);
  addEventListener('tema', pasang);
  if (!('beranda' in document.currentScript.dataset)) return;
  akar.dataset.kardus = location.hash === '#rak' ? 'buka' : 'tutup';
  // Kalau skrip kardus gagal dimuat, rak langsung ditampilkan.
  const jaga = () => { if (!('siap' in akar.dataset)) akar.dataset.kardus = 'buka'; };
  addEventListener('error', (e) => { if (e.target?.tagName === 'SCRIPT') jaga(); }, true);
  setTimeout(jaga, 6000);
})();
