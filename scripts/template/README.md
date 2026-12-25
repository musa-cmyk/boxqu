<p align="center"><img src="docs/gambar/banner.webp" width="100%" alt="Contoh BoxQu di laptop dan HP"></p>

# BoxQu Template

Kardus digital untuk semua karyamu di GitHub. Setelah dipasang, robotnya mengisi rak dengan repo publikmu sendiri, lengkap dengan bintang, versi terbaru, dan tombol unduh. Gratis, tanpa server, dan berjalan di akunmu.

BoxQu dibuat oleh **musa-cmyk · Ruang Digital** · [Dukung pembuatnya](https://saweria.co/pixeldev) · [Lisensi GPL-3.0-or-later + NOTICE](#lisensi)

Gambar di halaman ini berasal dari BoxQu milik pembuatnya.

| 1. Kardus tertutup | 2. Isinya keluar | 3. Tersusun di rak | 4. Bisa dicari |
|:---:|:---:|:---:|:---:|
| <img src="docs/gambar/hp-1.webp" width="200" alt="Kardus tertutup"> | <img src="docs/gambar/hp-2.webp" width="200" alt="Kardus terbuka dan ikon karya melompat keluar"> | <img src="docs/gambar/hp-3.webp" width="200" alt="Rak berisi karya"> | <img src="docs/gambar/hp-4.webp" width="200" alt="Hasil pencarian"> |

## Memasang

Kamu perlu akun GitHub. Tidak ada kode yang harus diubah.

1. Tekan **Use this template → Create a new repository**. Beri nama, misalnya `boxqu`, dan pilih **Public**. Jangan memakai nama yang berakhiran `-template`.
2. Di repo barumu, buka **Settings → Pages → Source**, lalu pilih **GitHub Actions**.
3. Buka tab **Actions → Terbitkan situs → Run workflow**.
4. Tunggu sampai bertanda centang hijau. Kardusmu ada di `https://nama-akun.github.io/nama-repo/`.

Percobaan pertama bisa bertanda gagal bila Pages belum diaktifkan. Ulangi langkah 3 setelah langkah 2 selesai.

## Menyusun rak

Robot mengirim issue saat menemukan repo baru. Balas issue itu dari HP atau laptop. Hanya perintah dari pemilik repo yang dijalankan.

**Beberapa karya sekaligus**, di issue berjudul `Atur: semua`:

```
/rak Alat: nama-repo, repo-lain
/rak-baru Tugas kuliah: repo-tiga
/sembunyi repo-percobaan
```

**Satu karya**, di issue berjudul `Atur: nama-repo`:

| Perintah | Hasil |
|---|---|
| `/rak Nama rak` | Memindahkan karya ke rak yang sudah ada |
| `/rak-baru Nama rak` | Membuat rak baru dan menaruh karya di sana |
| `/judul Judul` | Mengganti judul |
| `/penjelasan Isi` | Mengganti penjelasan |
| `/tautan https://...` | Mengganti alamat tombol Buka |
| `/tautan mati` | Menghilangkan semua tombol. `/tautan nyala` mengembalikannya |
| `/sembunyi` | Menyembunyikan karya. Tampilkan lagi dengan `/rak` |

## Yang bisa diganti

- **Nama:** isi `nama` dan `pemilik` di `pengaturan.json`. Kalau dikosongkan, namanya BoxQu dan pemiliknya nama akunmu.
- **Ikon karya:** simpan gambarnya di `data/ikon/`, lalu tulis nama berkasnya di `data/karya/<nama>.json`. Tanpa ikon, yang tampil inisialnya.
- **Pengumuman lonceng:** tulis di `meta/info.json`.

Hanya repo publik yang ditampilkan. Fork tidak ikut masuk. Robot memeriksa sekali sehari.

## Lisensi

[GPL-3.0-or-later](LICENSE) dengan ketentuan atribusi di [NOTICE](NOTICE): nama pembuat BoxQu dan tautan ke repo aslinya wajib tetap ada di halaman Tentang. Karya di dalam kardusmu tetap milikmu dan mengikuti lisensinya sendiri.

Komponen pihak ketiga: [Anime.js](https://animejs.com) dan [Astro](https://astro.build) (MIT), [Lucide](https://lucide.dev) (ISC), Instrument Sans dan Big Shoulders Stencil (SIL OFL 1.1).
