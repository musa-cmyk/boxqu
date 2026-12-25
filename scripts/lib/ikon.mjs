import { createHash } from 'node:crypto';
import sharp from 'sharp';

/** Mencari ikon aplikasi di sebuah repo dan mengubahnya menjadi gambar siap tampil di rak. */
const LEWATI = /(^|\/)(node_modules|vendor|dist|build|test|tests|uji|contoh|examples?)\//i;
const UTAMA = [
  /(^|\/)(ikon|icon|app-?icon)\.svg$/i,
  /(^|\/)[\w-]+-(ikon|icon)\.svg$/i,
  /\/res\/mipmap-anydpi(-v\d+)?\/ic_launcher\.xml$/,
  /(^|\/)(ikon|icon|app-?icon|android-chrome)[-_]?(512|1024)(x\d+)?\.(png|webp)$/i,
  /(^|\/)[\w-]+-(ikon|icon)[-_]?512(x\d+)?\.(png|webp)$/i,
  /(^|\/)(ikon|icon|app-?icon|android-chrome)[-_]?(180|192|256)(x\d+)?\.(png|webp)$/i,
  /\/res\/mipmap-xxxhdpi\/ic_launcher\.(png|webp)$/,
  /(^|\/)(ikon|icon|app-?icon|apple-touch-icon|ic_launcher-playstore)\.(png|webp)$/i,
];
/** Ikon bawaan Android Studio: robot hijau yang belum diganti pembuatnya. */
const BAWAAN = /#(FF)?3DDC84|M31,63\.928c0,0/i;
const sidik = (...bagian) => createHash('sha256').update(bagian.join('|')).digest('hex').slice(0, 16);

export function pilihIkon(pohon) {
  const berkas = pohon.filter((b) => b.type === 'blob' && !LEWATI.test(`/${b.path}`) && !/maskable|monochrome|favicon/i.test(b.path));
  for (const pola of UTAMA) {
    const cocok = berkas.filter((b) => pola.test(b.path)).sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path));
    if (cocok.length) return cocok[0];
  }
  return null;
}

/** Pembaca XML kecil, cukup untuk berkas gambar Android. */
export function bacaXml(teks) {
  const akar = { tag: '', atr: {}, anak: [], teks: '' };
  const tumpuk = [akar];
  for (const [, tutup, tag, atr, tunggal, isi] of teks.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>([^<]*)/g)) {
    if (tutup) { if (tumpuk.length > 1) tumpuk.pop(); continue; }
    const simpul = { tag, atr: Object.fromEntries([...atr.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].replace('android:', ''), m[2] ?? m[3]])), anak: [], teks: isi.trim() };
    tumpuk.at(-1).anak.push(simpul);
    if (!tunggal) tumpuk.push(simpul);
  }
  return akar.anak[0] ?? null;
}
const angka = (n, bawaan = 0) => { const a = Number.parseFloat(n); return Number.isFinite(a) ? a : bawaan; };
const lolos = (t) => String(t).replace(/[^\w\s.,+-]/g, '');

/** Menggambar ulang ikon adaptif Android sebagai SVG 72×72, yaitu bagian yang terlihat di layar HP. */
export async function gambarAdaptif({ xml, baca, warna }) {
  let nomor = 0;
  const pakaiWarna = (c) => {
    if (!c) return null;
    if (c.startsWith('@')) { const nama = c.split('/').at(-1); return c.startsWith('@android:') ? { isi: nama === 'black' ? '#000' : '#fff', buram: nama === 'transparent' ? 0 : 1 } : pakaiWarna(warna[nama]); }
    let h = c.slice(1).replace(/[^\da-f]/gi, '');
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('');
    if (h.length === 8) return { isi: `#${h.slice(2)}`, buram: Number.parseInt(h.slice(0, 2), 16) / 255 };
    return h.length === 6 ? { isi: `#${h}`, buram: 1 } : null;
  };
  const cat = (jenis, c, alfa = 1) => { const w = pakaiWarna(c); return w ? `${jenis}="${w.isi}"${w.buram * alfa < 1 ? ` ${jenis}-opacity="${(w.buram * alfa).toFixed(3)}"` : ''}` : `${jenis}="none"`; };
  const gradasi = (g, kotak) => {
    const id = `g${nomor += 1}`;
    const henti = g.anak.filter((i) => i.tag === 'item').map((i) => [i.atr.offset, i.atr.color]);
    if (!henti.length) for (const [o, c] of [[0, g.atr.startColor], [.5, g.atr.centerColor], [1, g.atr.endColor]]) if (c) henti.push([o, c]);
    const isi = henti.map(([o, c]) => { const w = pakaiWarna(c) ?? { isi: '#000', buram: 0 }; return `<stop offset="${angka(o)}" stop-color="${w.isi}" stop-opacity="${w.buram.toFixed(3)}"/>`; }).join('');
    if (g.atr.type === 'radial') return { id, def: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${angka(g.atr.centerX, 54)}" cy="${angka(g.atr.centerY, 54)}" r="${angka(g.atr.gradientRadius, 54)}">${isi}</radialGradient>` };
    let [x1, y1, x2, y2] = [g.atr.startX, g.atr.startY, g.atr.endX, g.atr.endY].map((n) => angka(n));
    if (kotak) { const s = angka(g.atr.angle) * Math.PI / 180; [x1, y1, x2, y2] = [54 - 54 * Math.cos(s), 54 + 54 * Math.sin(s), 54 + 54 * Math.cos(s), 54 - 54 * Math.sin(s)].map((n) => Number(n.toFixed(2))); }
    return { id, def: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${isi}</linearGradient>` };
  };
  const vektor = (simpul) => simpul.anak.map((n) => {
    const a = n.atr;
    if (n.tag === 'group') return `<g transform="translate(${angka(a.translateX) + angka(a.pivotX)} ${angka(a.translateY) + angka(a.pivotY)}) rotate(${angka(a.rotation)}) scale(${angka(a.scaleX, 1)} ${angka(a.scaleY, 1)}) translate(${-angka(a.pivotX)} ${-angka(a.pivotY)})">${vektor(n)}</g>`;
    if (n.tag !== 'path' || !a.pathData) return '';
    let def = '';
    const isian = (jenis, nilai, alfa) => { const g = n.anak.find((x) => x.tag === 'aapt:attr' && x.atr.name === `android:${jenis}Color`)?.anak[0]; if (!g) return cat(jenis, nilai, angka(alfa, 1)); const r = gradasi(g); def += r.def; return `${jenis}="url(#${r.id})"`; };
    const isi = isian('fill', a.fillColor, a.fillAlpha);
    const garis = a.strokeWidth ? ` ${isian('stroke', a.strokeColor, a.strokeAlpha)} stroke-width="${angka(a.strokeWidth)}" stroke-linecap="${lolos(a.strokeLineCap ?? 'butt')}" stroke-linejoin="${lolos(a.strokeLineJoin ?? 'miter')}"` : '';
    return `${def}<path d="${lolos(a.pathData)}" ${isi}${garis}${/evenOdd/i.test(a.fillType) ? ' fill-rule="evenodd"' : ''}/>`;
  }).join('');
  const lapisan = async (rujukan, dalam = 0) => {
    if (!rujukan || dalam > 4) return '';
    if (rujukan.startsWith('#') || /^@(android:)?color\//.test(rujukan)) return `<rect width="108" height="108" ${cat('fill', rujukan)}/>`;
    const berkas = await baca(rujukan);
    if (!berkas) return '';
    if (!berkas.xml) return `<image width="108" height="108" href="data:image/webp;base64,${(await sharp(berkas.isi).resize(256, 256, { fit: 'inside' }).webp({ quality: 86 }).toBuffer()).toString('base64')}"/>`;
    const x = bacaXml(berkas.xml);
    if (!x) return '';
    if (x.tag === 'vector') { const [w, h] = [angka(x.atr.viewportWidth, 108), angka(x.atr.viewportHeight, 108)]; return `<g transform="scale(${108 / w} ${108 / h})">${vektor(x)}</g>`; }
    if (x.tag === 'shape') { const g = x.anak.find((n) => n.tag === 'gradient'); if (g) { const r = gradasi(g, true); return `${r.def}<rect width="108" height="108" fill="url(#${r.id})"/>`; } return `<rect width="108" height="108" ${cat('fill', x.anak.find((n) => n.tag === 'solid')?.atr.color)}/>`; }
    if (x.tag === 'bitmap') return lapisan(x.atr.src, dalam + 1);
    if (x.tag === 'inset') { const i = /%/.test(x.atr.inset ?? '') ? angka(x.atr.inset) / 100 : angka(x.atr.inset) / 108; const s = 1 - 2 * i; return `<g transform="translate(${108 * i} ${108 * i}) scale(${s})">${await lapisan(x.atr.drawable, dalam + 1)}</g>`; }
    if (x.tag === 'layer-list') { let o = ''; for (const n of x.anak) { const s = n.atr.width ? angka(n.atr.width) / 108 : 1; const geser = 54 * (1 - s); o += `<g transform="translate(${geser} ${geser}) scale(${s})">${n.atr.drawable ? await lapisan(n.atr.drawable, dalam + 1) : ''}</g>`; } return o; }
    return '';
  };
  const ikon = bacaXml(xml);
  if (ikon?.tag !== 'adaptive-icon') return null;
  const lapis = async (tag) => { const n = ikon.anak.find((a) => a.tag === tag); return n ? lapisan(n.atr.drawable) : ''; };
  const [latar, depan] = [await lapis('background'), await lapis('foreground')];
  return depan ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72">${latar || '<rect width="108" height="108" fill="#fff"/>'}${depan}</svg>\n` : null;
}

/** Sudut bulat bawaan ikon dilepas, karena rak sudah membulatkan sudutnya sendiri. */
export function lepasSudut(svg) {
  const [, , w, h] = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? '').split(/[\s,]+/);
  if (!w) return svg;
  return svg.replace(/<rect\b[^>]*>/g, (r) => (r.includes(` width="${w}"`) && r.includes(` height="${h}"`) ? r.replace(/\sr[xy]="[^"]*"/g, '') : r));
}

const kecilkan = async (isi) => ({ akhiran: 'webp', isi: await sharp(isi, { density: 200 }).resize(192, 192, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).webp({ quality: 86 }).toBuffer() });

/**
 * Mengambil ikon bila sumbernya berubah.
 * { aksi: 'baru', jalur, sidik, akhiran, isi } | { aksi: 'sama' } | { aksi: 'tidak-ada' } | { aksi: 'gangguan' }
 */
export async function ambilIkon(gh, repo, lama = null, jalurTetap = null) {
  const { status, data } = await gh('GET', `/repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch ?? 'HEAD')}?recursive=1`);
  if (status === 404 || status === 409) return { aksi: 'tidak-ada' };
  if (status !== 200 || !Array.isArray(data?.tree)) return { aksi: 'gangguan' };
  const pohon = data.tree;
  const sumber = jalurTetap ? pohon.find((b) => b.path === jalurTetap) : pilihIkon(pohon);
  if (!sumber) return { aksi: 'tidak-ada' };
  const unduh = async (b) => { const r = await gh('GET', `/repos/${repo.full_name}/git/blobs/${b.sha}`); if (r.status !== 200 || !r.data?.content) throw new Error('blob'); return Buffer.from(r.data.content, 'base64'); };
  try {
    if (!sumber.path.endsWith('.xml')) {
      const tanda = sidik(sumber.path, sumber.sha);
      if (lama?.sidik === tanda) return { aksi: 'sama' };
      const isi = await unduh(sumber);
      const svg = sumber.path.endsWith('.svg') ? isi.toString('utf8') : null;
      // SVG yang kecil dan bersih dipakai apa adanya supaya tetap tajam.
      const hasil = svg && isi.length < 40000 && !/<script|\son\w+\s*=|javascript:|<foreignObject|<!ENTITY/i.test(svg) ? { akhiran: 'svg', isi: Buffer.from(lepasSudut(svg)) } : await kecilkan(isi);
      return { aksi: 'baru', jalur: sumber.path, sidik: tanda, ...hasil };
    }
    const res = sumber.path.replace(/mipmap-anydpi[^/]*\/.*$/, '');
    const milikRes = pohon.filter((b) => b.type === 'blob' && b.path.startsWith(res));
    const terkait = milikRes.filter((b) => /\/(ic_launcher\.xml|ic_launcher_(background|foreground)[^/]*)$/.test(b.path) || /\/values\/[^/]*\.xml$/.test(b.path));
    const tanda = sidik(sumber.path, sumber.sha, ...terkait.map((b) => b.path + b.sha));
    if (lama?.sidik === tanda) return { aksi: 'sama' };
    const warna = {};
    for (const b of milikRes.filter((x) => /\/values\/[^/]*\.xml$/.test(x.path) && (x.size ?? 0) < 60000)) for (const m of (await unduh(b)).toString('utf8').matchAll(/<color\s+name="([\w.]+)"\s*>\s*(#[\da-f]+|@[\w:/.]+)\s*<\/color>/gi)) warna[m[1]] = m[2];
    let bawaan = false;
    const urut = ['xxxhdpi', 'xxhdpi', 'xhdpi', 'hdpi', 'nodpi'];
    const baca = async (rujukan) => {
      const [, jenis, nama] = rujukan.match(/^@(drawable|mipmap)\/([\w.]+)$/) ?? [];
      if (!nama) return null;
      const calon = milikRes.filter((b) => new RegExp(`^${jenis}(-[\\w-]+)?/${nama.replace('.', '\\.')}\\.(xml|png|webp|jpe?g)$`).test(b.path.slice(res.length)) && !/-night/.test(b.path)).sort((a, b) => (b.path.endsWith('.xml') - a.path.endsWith('.xml')) || ((urut.findIndex((u) => a.path.includes(`-${u}/`)) + 9) % 9) - ((urut.findIndex((u) => b.path.includes(`-${u}/`)) + 9) % 9));
      if (!calon.length) return null;
      const isi = await unduh(calon[0]);
      if (!calon[0].path.endsWith('.xml')) return { isi };
      const xml = isi.toString('utf8');
      if (BAWAAN.test(xml)) bawaan = true;
      return { xml };
    };
    const svg = await gambarAdaptif({ xml: (await unduh(sumber)).toString('utf8'), baca, warna });
    if (!svg || bawaan) return { aksi: 'tidak-ada' };
    return { aksi: 'baru', jalur: sumber.path, sidik: tanda, akhiran: 'svg', isi: Buffer.from(svg) };
  } catch {
    return { aksi: 'gangguan' };
  }
}
