import { createTimeline, stagger } from 'animejs';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const akar = document.documentElement;
const gudang = $('#gudang');
const isi = $('#isi');
const kardus = $('#kardus');
const cari = $('#cari');
const diam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const tampak = (e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
let gerak = null;

function atur(keadaan) {
  akar.dataset.kardus = keadaan;
  isi.inert = keadaan !== 'buka';
  gudang.inert = keadaan === 'buka';
}

/** Lakban lepas, tutup terbuka, ikon melompat ke rak, lalu kardus mengecil menjadi logo. */
function susunGerak() {
  const m = kardus.getBoundingClientRect();
  const logo = $('#tutup svg').getBoundingClientRect();
  const x = m.left + m.width / 2;
  const mulut = m.top + m.height * .42;
  const gambar = $$('.gambar').filter(tampak);
  const papan = $$('.papan').filter(tampak);
  const kartu = $$('.kartu, .rating, .rak h2').filter(tampak);
  const posisi = gambar.map((e) => { const r = e.getBoundingClientRect(); return { dx: x - r.left - r.width / 2, dy: mulut - r.top - r.height / 2 }; });
  const jeda = Math.min(62, 620 / Math.max(1, gambar.length));
  const akhir = 1000 + gambar.length * jeda;
  const t = createTimeline({ autoplay: false, defaults: { ease: 'out(4)' } });
  t.add('#ajakan', { opacity: [1, 0], translateY: [0, 14], duration: 240 }, 0)
    .add('.kanan>.lakban', { scaleY: [1, 0], duration: 200, ease: 'inOut(3)' }, 60)
    .add('.tutup>.lakban', { scaleX: [1, 0], duration: 360, ease: 'inOut(3)' }, 180)
    .add('.depan>.tutup', { rotateX: [90, -128], duration: 760, ease: 'outBack(1.3)' }, 480)
    .add('.belakang>.tutup', { rotateX: [90, -112], duration: 760, ease: 'outBack(1.3)' }, 550)
    .add('.kanan>.tutup', { rotateX: [91.5, -122], duration: 700, ease: 'outBack(1.3)' }, 690)
    .add('.kiri>.tutup', { rotateX: [91.5, -118], duration: 700, ease: 'outBack(1.3)' }, 740);
  if (papan.length) t.add(papan, { scaleX: [0, 1], duration: 520, delay: stagger(22) }, 1120);
  gambar.forEach((e, i) => {
    const { dx, dy } = posisi[i];
    const saat = 1000 + i * jeda;
    t.add(e, { opacity: [0, 1], duration: 90, ease: 'linear' }, saat)
      .add(e, { translateX: [dx, 0], duration: 820, ease: 'inOut(2.4)' }, saat)
      .add(e, { translateY: [{ from: dy, to: dy - m.height * .42, duration: 300, ease: 'out(3)' }, { to: 0, duration: 520, ease: 'inOut(2.6)' }] }, saat)
      .add(e, { scale: [.3, 1], rotate: [(i % 2 ? 1 : -1) * 16, 0], duration: 820, ease: 'out(3)' }, saat);
  });
  t.add('.bayang', { opacity: [1, 0], duration: 280 }, akhir)
    .add(kardus, { translateX: [0, logo.left + logo.width / 2 - x], translateY: [0, logo.top + logo.height / 2 - m.top - m.height / 2], scale: [1, .13], duration: 640, ease: 'inOut(3)' }, akhir)
    .add(kardus, { opacity: [1, 0], duration: 120, ease: 'linear' }, akhir + 560)
    .add('#tutup', { opacity: [0, 1], duration: 160, ease: 'linear' }, akhir + 540)
    .add('.alat, #cari', { opacity: [0, 1], duration: 300 }, akhir + 420);
  if (kartu.length) t.add(kartu, { opacity: [0, 1], translateY: [-10, 0], duration: 380, delay: stagger(28) }, akhir + 300);
  return t;
}

function selesai(keadaan, fokus) {
  gerak?.revert();
  gerak = null;
  atur(keadaan);
  $(fokus).focus({ preventScroll: true });
  if (keadaan === 'buka') dispatchEvent(new Event('kardus-terbuka'));
}

function buka() {
  if (gerak) { gerak.complete(); return; }
  if (akar.dataset.kardus === 'buka') return;
  scrollTo(0, 0);
  history.replaceState(null, '', '#rak');
  if (diam()) { selesai('buka', '#tutup'); return; }
  akar.dataset.kardus = 'gerak';
  gerak = susunGerak();
  gerak.then(() => selesai('buka', '#tutup'));
  gerak.play();
}

function tutup() {
  if (gerak || akar.dataset.kardus !== 'buka') return;
  cari.value = '';
  saring();
  history.replaceState(null, '', location.pathname);
  scrollTo(0, 0);
  if (diam()) { selesai('tutup', '#buka'); return; }
  akar.dataset.kardus = 'gerak';
  gudang.inert = false;
  isi.inert = true;
  gerak = susunGerak();
  gerak.seek(gerak.duration);
  gerak.speed = 2.1;
  gerak.reverse();
  gerak.then(() => selesai('tutup', '#buka'));
}

function saring() {
  const kata = cari.value.trim().toLowerCase().split(/\s+/);
  let jumlah = 0;
  for (const r of $$('.rak')) {
    let ada = 0;
    for (const k of r.querySelectorAll('.karya')) {
      k.hidden = !kata.every((w) => k.dataset.cari.includes(w));
      if (!k.hidden) ada += 1;
    }
    r.hidden = !ada;
    jumlah += ada;
  }
  $('#kosong').hidden = jumlah > 0;
}

atur(akar.dataset.kardus === 'buka' ? 'buka' : 'tutup');
$('#buka').addEventListener('click', (e) => { e.stopPropagation(); buka(); });
kardus.addEventListener('click', (e) => { e.stopPropagation(); buka(); });
gudang.addEventListener('click', () => gerak?.complete());
$('#tutup').addEventListener('click', tutup);
cari.addEventListener('input', saring);
let lebar = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lebar) gerak?.complete(); lebar = innerWidth; });
akar.dataset.siap = '';
