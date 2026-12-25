import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const RAK_BARU = 'baru';
export const buatSlug = (repo) => String(repo).split('/').at(-1).toLowerCase().replace(/[^a-z0-9._-]/g, '-').replace(/^\.+/, '');
export const buatIdRak = (nama) => nama.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Nama repo menjadi judul: "capy-journal" jadi "Capy Journal". Nama yang sudah berhuruf besar dibiarkan. */
export function buatJudul(nama) {
  const kata = nama.replace(/[-_.]+/g, ' ').trim() || nama;
  return /[A-Z]/.test(kata) ? kata : kata.replace(/(^|\s)\S/g, (h) => h.toUpperCase());
}

/** Teks polos satu baris. Kalau terlalu panjang, dipotong di akhir kalimat supaya tidak menggantung. */
export function rapikan(teks, batas = 180) {
  const isi = String(teks ?? '').replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (isi.length <= batas) return isi;
  const kalimat = isi.slice(0, batas + 1).match(/^.*[.!?](?=\s)/)?.[0];
  if (kalimat && kalimat.length >= 30) return kalimat;
  return `${isi.slice(0, batas - 1).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`;
}

/** Paragraf pertama README yang berupa kalimat, tanpa gambar, lencana, tabel, dan tanda markdown. */
export function ringkasReadme(md) {
  const bersih = String(md ?? '').replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\[?!\[[^\]]*\]\([^)]*\)(?:\]\([^)]*\))?/g, '');
  for (const bagian of bersih.split(/\n\s*\n/)) {
    const p = bagian.trim();
    if (/^(#|\||[-*+] |\d+\. |>)/.test(p)) continue;
    const teks = rapikan(p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|`)/g, ''));
    if (teks.length >= 30) return teks;
  }
  return '';
}

export function bukaKatalog(dir = 'data') {
  const berkas = (slug) => join(dir, 'karya', `${slug}.json`);
  const jalurRak = join(dir, 'rak.json');
  const jalurStatistik = join(dir, 'statistik.json');
  return {
    semua: () => (existsSync(join(dir, 'karya')) ? readdirSync(join(dir, 'karya')) : []).filter((b) => b.endsWith('.json')).sort().map((b) => ({ slug: b.slice(0, -5), ...JSON.parse(readFileSync(join(dir, 'karya', b), 'utf8')) })).sort((a, b) => a.urutan - b.urutan),
    simpan({ slug, ...isi }) { mkdirSync(join(dir, 'karya'), { recursive: true }); writeFileSync(berkas(slug), `${JSON.stringify(isi, null, 2)}\n`); },
    hapus(slug, ikon) { rmSync(berkas(slug), { force: true }); if (ikon) rmSync(join(dir, 'ikon', ikon), { force: true }); },
    statistik: () => (existsSync(jalurStatistik) ? JSON.parse(readFileSync(jalurStatistik, 'utf8')) : {}),
    simpanStatistik(isi) { writeFileSync(jalurStatistik, `${JSON.stringify(isi, null, 2)}\n`); },
    simpanIkon(nama, isi, lama) { mkdirSync(join(dir, 'ikon'), { recursive: true }); if (lama && lama !== nama) rmSync(join(dir, 'ikon', lama), { force: true }); writeFileSync(join(dir, 'ikon', nama), isi); },
    ada: (slug) => existsSync(berkas(slug)),
    rak: () => JSON.parse(readFileSync(jalurRak, 'utf8')),
    tambahRak(nama) {
      const semua = this.rak();
      const id = buatIdRak(nama);
      if (!id || id === RAK_BARU) return null;
      const ada = semua.find((r) => r.id === id);
      if (ada) return ada;
      const baru = { id, nama };
      writeFileSync(jalurRak, `[\n${[...semua, baru].map((r) => `  ${JSON.stringify(r).replace(/":"/g, '": "').replace(/","/g, '", "').replace(/^\{/, '{ ').replace(/\}$/, ' }')}`).join(',\n')}\n]\n`);
      return baru;
    },
  };
}
