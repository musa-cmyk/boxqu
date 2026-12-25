/** Bintang, versi, tanggal, dan tombol tiap karya. Semuanya dibaca dari GitHub. */
const wib = (iso) => new Date(new Date(iso).getTime() + 7 * 3600000).toISOString().slice(0, 10);
const aman = (url) => { try { const u = new URL(url); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };

/** Berkas unduhan terbaik. Nama tanpa angka versi didahulukan karena link-nya selalu menuju rilis terbaru. */
export function pilihBerkas(aset, pola, repo) {
  const cocok = (aset ?? []).filter((a) => pola.test(a.name));
  const tetap = cocok.find((a) => !/\d/.test(a.name));
  if (tetap) return `https://github.com/${repo}/releases/latest/download/${encodeURIComponent(tetap.name)}`;
  return (cocok.find((a) => /universal/i.test(a.name)) ?? cocok[0])?.browser_download_url ?? null;
}
export const bacaVersi = (tag) => String(tag ?? '').match(/\d+(?:\.\d+)+/)?.[0] ?? null;

/** Bila satu bagian gagal dibaca karena gangguan, nilai terakhirnya dipertahankan. */
export async function bacaStatistik(gh, repo, lama = {}) {
  const [pemilik, nama] = repo.full_name.split('/');
  const hasil = { bintang: repo.stargazers_count ?? 0, web: repo.has_pages ? `https://${pemilik.toLowerCase()}.github.io/${nama}/` : aman(repo.homepage) };
  const rilis = await gh('GET', `/repos/${repo.full_name}/releases/latest`);
  if (rilis.status !== 200 && rilis.status !== 404) return { ...lama, ...hasil };
  const r = rilis.status === 200 ? rilis.data : null;
  hasil.versi = bacaVersi(r?.tag_name);
  hasil.apk = pilihBerkas(r?.assets, /\.apk$/i, repo.full_name);
  hasil.windows = pilihBerkas(r?.assets, /\.(exe|msi)$/i, repo.full_name);
  if (r?.published_at) return { ...hasil, tanggal: wib(r.published_at) };
  // Tanpa rilis resmi: tanggal perubahan terakhir yang bukan dari robot.
  const { status, data } = await gh('GET', `/repos/${repo.full_name}/commits?per_page=50`);
  const terakhir = status === 200 && Array.isArray(data) ? data.find((c) => c.author?.type !== 'Bot') ?? data[0] : null;
  return { ...hasil, tanggal: terakhir ? wib(terakhir.commit.committer.date) : lama.tanggal ?? null };
}
