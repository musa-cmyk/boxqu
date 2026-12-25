import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buatGitHub } from './lib/github.mjs';
import { RAK_BARU, buatIdRak, buatSlug, bukaKatalog, rapikan } from './lib/katalog.mjs';

const aman = (teks) => String(teks).replace(/@/g, '@\u200b').replace(/</g, '&lt;').replace(/!\[/g, '!\\[');

/** Setiap baris yang diawali garis miring adalah satu perintah. Isi blok kode dan kutipan tidak ikut dibaca. */
export function bacaPerintah(isi) {
  return String(isi ?? '').replace(/```[\s\S]*?(```|$)/g, '').split(/\r?\n/).flatMap((baris) => {
    const cocok = baris.trim().match(/^\/(rak-baru|rak|judul|penjelasan|sembunyi)(?:\s+(.*))?$/i);
    return cocok ? [{ nama: cocok[1].toLowerCase(), teks: rapikan(cocok[2], 240) }] : [];
  });
}

export async function tangani({ kejadian, gh, dir }) {
  const { action, issue, comment, repository, sender } = kejadian;
  if (sender?.login !== repository.owner.login || issue?.pull_request) return { aksi: 'abaikan' };
  const slug = issue.title.match(/^Atur:\s*(\S+)\s*$/i)?.[1];
  const perintah = bacaPerintah(action === 'created' && comment ? comment.body : action === 'opened' ? issue.body : '');
  if (!slug || !perintah.length) return { aksi: 'abaikan' };
  const pusat = `/repos/${repository.full_name}/issues/${issue.number}`;
  const balas = (isi) => gh('POST', `${pusat}/comments`, { body: isi });
  const katalog = bukaKatalog(dir);
  const karya = katalog.semua().find((k) => k.slug === buatSlug(slug));
  if (!karya) { await balas(`Karya **${aman(slug)}** tidak ada di BoxQu. Nama yang bisa dipakai: ${katalog.semua().map((k) => `\`${k.slug}\``).join(', ')}.`); return { aksi: 'tidak-ada' }; }

  const hasil = [];
  const keliru = [];
  let rakBaru = null;
  for (const { nama, teks } of perintah) {
    if (nama === 'sembunyi') { karya.sembunyi = true; hasil.push('disembunyikan dari rak'); continue; }
    if (!teks) { keliru.push(`\`/${nama}\` belum diisi.`); continue; }
    if (nama === 'judul') { karya.judul = rapikan(teks, 40); hasil.push(`judul: ${karya.judul}`); }
    if (nama === 'penjelasan') { karya.penjelasan = rapikan(teks); hasil.push('penjelasan diganti'); }
    if (nama === 'rak-baru') {
      if (!buatIdRak(teks) || buatIdRak(teks) === RAK_BARU) { keliru.push(`Nama rak "${aman(teks)}" tidak bisa dipakai.`); continue; }
      rakBaru = rapikan(teks, 40); karya.rak = buatIdRak(rakBaru); delete karya.sembunyi; hasil.push(`rak: ${rakBaru} (baru)`);
    }
    if (nama === 'rak') {
      const rak = katalog.rak().find((r) => r.id === buatIdRak(teks));
      if (!rak) { keliru.push(`Rak "${aman(teks)}" belum ada. Rak yang ada: ${katalog.rak().map((r) => r.nama).join(', ')}. Untuk membuat rak baru, tulis \`/rak-baru ${aman(teks)}\`.`); continue; }
      karya.rak = rak.id; delete karya.sembunyi; rakBaru = null; hasil.push(`rak: ${rak.nama}`);
    }
  }
  if (keliru.length) { await balas(`Belum ada yang diubah.\n\n${keliru.join('\n')}`); return { aksi: 'keliru' }; }
  if (rakBaru) katalog.tambahRak(rakBaru);
  katalog.simpan(karya);
  return { aksi: 'terbit', pesan: `**${aman(karya.judul)}** diperbarui: ${aman(hasil.join('; '))}. Tampil di situs beberapa menit lagi.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kejadian = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const gh = buatGitHub({ token: process.env.GITHUB_TOKEN });
  const pusat = `/repos/${kejadian.repository.full_name}/issues/${kejadian.issue.number}`;
  if (process.argv[2] === 'selesai') {
    await gh('POST', `${pusat}/comments`, { body: process.env.PESAN });
    await gh('PATCH', pusat, { state: 'closed', state_reason: 'completed' });
  } else if (process.argv[2] === 'gagal') {
    await gh('POST', `${pusat}/comments`, { body: `Perintah belum berhasil disimpan. Ulangi beberapa menit lagi. [Lihat catatannya](${process.env.CATATAN}).` });
  } else {
    const { aksi, pesan = '' } = await tangani({ kejadian, gh, dir: 'data' });
    console.log(aksi);
    appendFileSync(process.env.GITHUB_OUTPUT, `terbit=${aksi === 'terbit'}\npesan=${pesan.replace(/[\r\n]+/g, ' ')}\n`);
  }
}
