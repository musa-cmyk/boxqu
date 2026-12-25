import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buatGitHub } from './lib/github.mjs';
import { RAK_BARU, buatIdRak, buatSlug, bukaKatalog, rapikan } from './lib/katalog.mjs';

const aman = (teks) => String(teks).replace(/@/g, '@\u200b').replace(/</g, '&lt;').replace(/!\[/g, '!\\[');

/** Setiap baris yang diawali garis miring adalah satu perintah. Isi blok kode dan kutipan tidak ikut dibaca. */
export function bacaPerintah(isi) {
  return String(isi ?? '').replace(/```[\s\S]*?(```|$)/g, '').split(/\r?\n/).flatMap((baris) => {
    const cocok = baris.trim().match(/^\/(rak-baru|rak|judul|penjelasan|tautan|ikon|sembunyi)(?:\s+(.*))?$/i);
    return cocok ? [{ nama: cocok[1].toLowerCase(), teks: rapikan(cocok[2], 2000) }] : [];
  });
}
const daftarNama = (teks) => teks.split(/[\s,]+/).filter(Boolean);

export async function tangani({ kejadian, gh, dir }) {
  const { action, issue, comment, repository, sender } = kejadian;
  if (sender?.login !== repository.owner.login || issue?.pull_request) return { aksi: 'abaikan' };
  const tujuan = issue.title.match(/^Atur:\s*(\S+)\s*$/i)?.[1];
  const perintah = bacaPerintah(action === 'created' && comment ? comment.body : action === 'opened' ? issue.body : '');
  if (!tujuan || !perintah.length) return { aksi: 'abaikan' };
  const balas = (isi) => gh('POST', `/repos/${repository.full_name}/issues/${issue.number}/comments`, { body: isi });
  const katalog = bukaKatalog(dir);
  const semua = new Map(katalog.semua().map((k) => [k.slug, k]));
  const banyak = tujuan.toLowerCase() === 'semua';
  const hasil = [];
  const keliru = [];
  const rakBaru = new Map();
  const berubah = new Set();
  const cari = (nama) => { const k = semua.get(buatSlug(nama)); if (!k) keliru.push(`Karya "${aman(nama)}" tidak ada di BoxQu.`); return k ? [k] : []; };

  if (!banyak && !semua.has(buatSlug(tujuan))) {
    await balas(`Karya **${aman(tujuan)}** tidak ada di BoxQu. Nama yang bisa dipakai: ${[...semua.keys()].map((s) => `\`${s}\``).join(', ')}.`);
    return { aksi: 'tidak-ada' };
  }
  for (const { nama, teks: asli } of perintah) {
    let teks = asli;
    let sasaran = banyak ? [] : [semua.get(buatSlug(tujuan))];
    if (banyak) {
      const pisah = asli.lastIndexOf(':');
      if (nama === 'sembunyi') sasaran = daftarNama(asli).flatMap(cari);
      else if (['rak', 'rak-baru'].includes(nama) && pisah > 0) { sasaran = daftarNama(asli.slice(pisah + 1)).flatMap(cari); teks = asli.slice(0, pisah).trim(); }
      else { keliru.push(['rak', 'rak-baru'].includes(nama) ? `Tulis nama karyanya setelah titik dua, misalnya \`/${nama} Alat: nama-repo\`.` : `\`/${nama}\` hanya bisa dipakai di issue berjudul \`Atur: nama-repo\`.`); continue; }
      if (!sasaran.length) { if (!keliru.length) keliru.push(`\`/${nama}\` belum menyebut nama karya.`); continue; }
    }
    const sebut = banyak ? `${sasaran.map((k) => k.judul).join(', ')} ` : '';
    const ubah = (isi, catatan) => { for (const k of sasaran) { isi(k); berubah.add(k); } hasil.push(sebut + catatan); };
    if (nama === 'sembunyi') { ubah((k) => { k.sembunyi = true; }, 'disembunyikan dari rak'); continue; }
    if (!teks) { keliru.push(`\`/${nama}\` belum diisi.`); continue; }
    if (nama === 'judul') ubah((k) => { k.judul = rapikan(teks, 40); }, `judul: ${rapikan(teks, 40)}`);
    if (nama === 'penjelasan') ubah((k) => { k.penjelasan = rapikan(teks); delete k.penjelasanOtomatis; }, 'penjelasan diganti');
    if (nama === 'tautan') {
      if (/^(mati|nyala)$/i.test(teks)) { const mati = /^mati$/i.test(teks); ubah((k) => { if (mati) k.tombol = false; else { delete k.tombol; delete k.web; } }, `tombol ${mati ? 'dimatikan' : 'dinyalakan'}`); continue; }
      let alamat; try { alamat = new URL(teks); } catch { /* ditangani di bawah */ }
      if (alamat?.protocol !== 'https:') { keliru.push('Alamat harus diawali `https://`, atau tulis `/tautan mati`.'); continue; }
      ubah((k) => { delete k.tombol; k.web = alamat.href; }, `tombol Buka: ${alamat.href}`);
    }
    if (nama === 'ikon') {
      const otomatis = /^otomatis$/i.test(teks);
      if (!otomatis && (!/^[\w./ @-]+\.(svg|png|webp|jpe?g)$/i.test(teks) || teks.includes('..'))) { keliru.push('Tulis letak gambarnya di repo, misalnya `/ikon docs/logo.png`, atau `/ikon otomatis`.'); continue; }
      ubah((k) => { if (otomatis) { delete k.ikonJalur; k.ikonSementara = true; } else k.ikonJalur = teks.replace(/^\/+/, ''); delete k.ikonAsal; }, otomatis ? 'ikon dicari otomatis' : `ikon dari ${teks}`);
    }
    if (nama === 'rak-baru') {
      const id = buatIdRak(teks);
      if (!id || id === RAK_BARU) { keliru.push(`Nama rak "${aman(teks)}" tidak bisa dipakai.`); continue; }
      rakBaru.set(id, rapikan(teks, 40));
      ubah((k) => { k.rak = buatIdRak(rapikan(teks, 40)); delete k.sembunyi; }, `ke rak baru ${rapikan(teks, 40)}`);
    }
    if (nama === 'rak') {
      const rak = katalog.rak().find((r) => r.id === buatIdRak(teks)) ?? (rakBaru.has(buatIdRak(teks)) ? { id: buatIdRak(teks), nama: rakBaru.get(buatIdRak(teks)) } : null);
      if (!rak) { keliru.push(`Rak "${aman(teks)}" belum ada. Rak yang ada: ${katalog.rak().map((r) => r.nama).join(', ')}. Untuk membuat rak baru, pakai \`/rak-baru ${aman(teks)}\`.`); continue; }
      ubah((k) => { k.rak = rak.id; delete k.sembunyi; }, `ke rak ${rak.nama}`);
    }
  }
  if (keliru.length) { await balas(`Belum ada yang diubah.\n\n${[...new Set(keliru)].map((k) => `- ${k}`).join('\n')}`); return { aksi: 'keliru' }; }
  for (const nama of rakBaru.values()) katalog.tambahRak(nama);
  for (const k of berubah) katalog.simpan(k);
  return { aksi: 'terbit', pesan: `${banyak ? '' : `**${aman(semua.get(buatSlug(tujuan)).judul)}** diperbarui: `}${aman(hasil.join('; '))}. Tampil di situs beberapa menit lagi.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kejadian = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const gh = buatGitHub({ token: process.env.GITHUB_TOKEN });
  const pusat = `/repos/${kejadian.repository.full_name}/issues/${kejadian.issue.number}`;
  if (process.argv[2] === 'selesai') {
    await gh('POST', `${pusat}/comments`, { body: process.env.PESAN });
    if (!/^Atur:\s*semua\s*$/i.test(kejadian.issue.title)) await gh('PATCH', pusat, { state: 'closed', state_reason: 'completed' });
  } else if (process.argv[2] === 'gagal') {
    await gh('POST', `${pusat}/comments`, { body: `Perintah belum berhasil disimpan. Ulangi beberapa menit lagi. [Lihat catatannya](${process.env.CATATAN}).` });
  } else {
    const { aksi, pesan = '' } = await tangani({ kejadian, gh, dir: 'data' });
    console.log(aksi);
    appendFileSync(process.env.GITHUB_OUTPUT, `terbit=${aksi === 'terbit'}\npesan=${pesan.replace(/[\r\n]+/g, ' ')}\n`);
  }
}
