import { simpanan } from './simpanan.js';

const { dasar, ajakan: batas } = document.body.dataset;
const ENAM_JAM = 6 * 3600000;
const $ = (id) => document.getElementById(id);
const elemen = (tag, isi, kelas) => Object.assign(document.createElement(tag), { textContent: isi, className: kelas ?? '' });

// Lonceng
const panel = $('panel-info');
const urutkan = (info) => [...(info?.announcements ?? [])].sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false) || b.date.localeCompare(a.date));
let info = simpanan.baca('info', null);

function gambarInfo() {
  const semua = urutkan(info);
  const dibaca = simpanan.baca('dibaca', []);
  const baru = semua.filter((i) => !dibaca.includes(i.id)).length;
  $('lencana').hidden = !baru;
  $('lencana').textContent = baru;
  $('lonceng').setAttribute('aria-label', baru ? `Pemberitahuan, ${baru} belum dibaca` : 'Pemberitahuan');
  if (!semua.length) return;
  $('daftar-info').replaceChildren(...semua.map((i) => {
    const kotak = elemen('article', '');
    const waktu = elemen('time', new Date(`${i.date}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' }));
    kotak.append(elemen('h3', i.title), elemen('p', i.body), waktu);
    if (/^https:\/\//.test(i.url ?? '')) kotak.append(Object.assign(elemen('a', 'Buka'), { href: i.url }));
    return kotak;
  }));
}
function bukaPanel() {
  panel.showModal();
  simpanan.tulis('dibaca', urutkan(info).map((i) => i.id));
  $('lencana').hidden = true;
}
async function ambilInfo(paksa = false) {
  if (!paksa && info && Date.now() - simpanan.baca('diperiksa', 0) < ENAM_JAM) return;
  try {
    const balasan = await fetch(`${dasar}meta/info.json`, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
    if (!balasan.ok) return;
    info = await balasan.json();
    simpanan.tulis('info', info);
    simpanan.tulis('diperiksa', Date.now());
  } catch { /* offline: pakai data terakhir */ }
}
$('lonceng').addEventListener('click', bukaPanel);
$('periksa-info').addEventListener('click', async (e) => { e.currentTarget.disabled = true; await ambilInfo(true); gambarInfo(); $('periksa-info').disabled = false; });
panel.addEventListener('click', (e) => { if (e.target === panel || e.target.closest('[data-tutup]')) panel.close(); });
gambarInfo();
ambilInfo().then(() => {
  gambarInfo();
  if (urutkan(info).some((i) => i.type === 'penting' && !simpanan.baca('dibaca', []).includes(i.id))) {
    if (document.documentElement.dataset.kardus === 'tutup') addEventListener('kardus-terbuka', bukaPanel, { once: true });
    else bukaPanel();
  }
});

// Tema
function namaiTema() {
  const teks = document.documentElement.dataset.tema === 'gelap' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
  $('tema').title = teks;
  $('tema').setAttribute('aria-label', teks);
}
namaiTema();
$('tema').addEventListener('click', () => {
  const tema = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  simpanan.tulis('tema', tema);
  dispatchEvent(new Event('tema'));
  document.documentElement.dataset.tema = tema;
  namaiTema();
});

// Ajakan dukung: sekali setelah sejumlah karya dibuka
const kotakAjakan = $('ajakan-dukung');
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-buka]')) return;
  simpanan.tulis('dibuka', simpanan.baca('dibuka', 0) + 1);
});
if (simpanan.baca('dibuka', 0) >= Number(batas) && Date.now() >= simpanan.baca('ajakan-lagi', 0)) kotakAjakan.hidden = false;
kotakAjakan.addEventListener('click', (e) => {
  const pilihan = e.target.closest('[data-pilih]')?.dataset.pilih;
  if (!pilihan) return;
  simpanan.tulis('ajakan-lagi', pilihan === 'nanti' ? Date.now() + 30 * 86400000 : Number.MAX_SAFE_INTEGER);
  kotakAjakan.hidden = true;
});

// Pasang sebagai aplikasi
let undangan;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); undangan = e; $('pasang').hidden = false; });
addEventListener('appinstalled', () => { $('pasang').hidden = true; });
$('pasang').addEventListener('click', () => undangan?.prompt());
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(`${dasar}sw.js`, { scope: dasar }).catch(() => {});
