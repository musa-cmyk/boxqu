/** Penyimpanan di perangkat pengunjung. Aman bila browser mematikannya. */
export const simpanan = {
  baca(kunci, bawaan) { try { return JSON.parse(localStorage.getItem(`boxqu:${kunci}`)) ?? bawaan; } catch { return bawaan; } },
  tulis(kunci, nilai) { try { localStorage.setItem(`boxqu:${kunci}`, JSON.stringify(nilai)); } catch { /* penyimpanan dimatikan */ } },
};
