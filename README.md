<p align="center"><a href="https://musa-cmyk.github.io/boxqu/"><img src="docs/gambar/banner.webp" width="100%" alt="BoxQu di laptop dan HP: rak berisi karya dan kardus yang masih tertutup"></a></p>

<p align="center"><a href="https://musa-cmyk.github.io/boxqu/"><img src="docs/gambar/tombol-buka.webp" height="46" alt="Buka aplikasi"></a></p>

# BoxQu

Kardus digital yang berisi semua karya musa-cmyk. Buka kardusnya, lihat rak-raknya, lalu ketuk satu karya untuk masuk ke reponya. Repo publik yang baru dibuat masuk ke rak dengan sendirinya.

Dibuat oleh **musa-cmyk · Ruang Digital** · [Dukung pengembangan](https://saweria.co/pixeldev) · [Lisensi GPL-3.0-or-later + NOTICE](#lisensi)

## Cara pakai

| 1. Ketuk kardusnya | 2. Tunggu isinya keluar | 3. Pilih karya di rak | 4. Atau cari langsung |
|:---:|:---:|:---:|:---:|
| <img src="docs/gambar/hp-1.webp" width="200" alt="Kardus tertutup dengan tombol Buka kardus"> | <img src="docs/gambar/hp-2.webp" width="200" alt="Kardus terbuka dan ikon karya melompat keluar"> | <img src="docs/gambar/hp-3.webp" width="200" alt="Rak Sekolah dan Alat harian berisi karya"> | <img src="docs/gambar/hp-4.webp" width="200" alt="Hasil pencarian kata foto"> |
| Tombol **Buka kardus** juga bisa | Ketuk sekali lagi untuk melewatinya | Ketuk kartunya untuk ke repo, atau tombolnya untuk membuka dan mengunduh | Cari nama atau kegunaannya |

Untuk menutup kardus lagi, ketuk logonya di kiri atas.

## Tampilan di laptop

<img src="docs/gambar/laptop-buka.webp" width="100%" alt="Animasi kardus terbuka di laptop, tema terang">

Tema gelap mengikuti pengaturan perangkat, dan bisa diganti lewat tombol di kanan atas.

<img src="docs/gambar/laptop-gelap.webp" width="100%" alt="Rak karya di laptop, tema gelap">

## Fitur

| Fitur | Keterangan |
|---|---|
| Rak karya | Setiap karya punya judul, penjelasan, dan tombol ke reponya |
| Bintang | Jumlah bintang GitHub tampil di samping ikon karya |
| Buka dan unduh | Tombol menuju situsnya, APK, atau pemasang Windows dari rilis resmi terbaru |
| Versi dan tanggal | Terisi sendiri dari rilis atau perubahan terakhir |
| Mengisi sendiri | Repo publik baru masuk rak "Baru masuk", diperiksa empat kali sehari |
| Ikon terbaru | Ikon diambil dari repo karyanya dan ikut berubah saat ikon di repo diganti |
| Hanya yang publik | Repo private tidak ditampilkan. Repo yang diubah menjadi private hilang pada pemeriksaan berikutnya |
| Tanpa internet | Kardus tetap bisa dibuka setelah pernah dikunjungi |
| Ramah gerakan | Animasi dimatikan bila perangkat meminta gerakan dikurangi |

## Memasang di HP atau laptop

- **Android (Chrome):** buka situsnya, ketuk menu titik tiga, lalu pilih **Tambahkan ke layar utama**.
- **iPhone (Safari):** ketuk **Bagikan**, lalu **Tambah ke Layar Utama**.
- **Laptop (Chrome atau Edge):** klik ikon pasang di ujung kanan kolom alamat.

## Untuk pengelola

**Karya baru.** Robot membuka issue berjudul `Atur: nama-repo` untuk setiap repo baru. Balas issue itu dari HP atau laptop:

```
/rak Alat harian
/penjelasan Tulis kegunaannya dalam satu atau dua kalimat.
```

**Karya lama.** Buat [issue baru](https://github.com/musa-cmyk/boxqu/issues/new?title=Atur:%20nama-repo), ganti `nama-repo` di judulnya, lalu tulis perintah di isinya. Hanya perintah dari pemilik repo yang dijalankan.

| Perintah | Hasil |
|---|---|
| `/rak Nama rak` | Memindahkan karya ke rak yang sudah ada |
| `/rak-baru Nama rak` | Membuat rak baru dan menaruh karya di sana |
| `/judul Judul` | Mengganti judul |
| `/penjelasan Isi` | Mengganti penjelasan |
| `/tautan https://...` | Mengganti alamat tombol Buka |
| `/tautan mati` | Menghilangkan semua tombol, misalnya untuk aplikasi khusus klien. `/tautan nyala` mengembalikannya |
| `/ikon docs/logo.png` | Memakai gambar tertentu dari repo karya. `/ikon otomatis` mengembalikannya ke pencarian otomatis |
| `/sembunyi` | Menyembunyikan karya. Tampilkan lagi dengan `/rak` |

Untuk menyusun beberapa karya sekaligus, buat issue berjudul `Atur: semua`, lalu tulis misalnya `/rak Alat harian: konverta, artiin`.

<details>
<summary><b>Pengaturan, pengumuman, dan pengembangan</b></summary>

- **Terbit pertama kali:** Settings → Pages → Source: **GitHub Actions**, lalu Actions → Terbitkan situs → Run workflow.
- **Memeriksa repo baru sekarang juga:** jalankan workflow yang sama.
- **Jadwal berhenti?** GitHub mematikan jadwal pada repo publik yang lama tanpa aktivitas. Buka tab Actions dan aktifkan lagi.
- **Pengumuman lonceng:** tambahkan di `meta/info.json`. Jenisnya `info`, `update`, atau `penting`.
- **Ikon karya:** robot mencari ikon aplikasi Android atau berkas seperti `public/ikon.svg` dan `icon-512.png` di repo karya. Ikon bawaan Android Studio dilewati. Tanpa ikon, yang tampil inisialnya.
- **Menjalankan di komputer:** `npm install`, lalu `npm run dev`. Uji dengan `npm test`.
- **Memperbarui template:** jalankan `node scripts/buat-template.mjs <folder boxqu-template>`, lalu unggah hasilnya.
- **Memperbarui gambar README:** jalankan `docs/gambar/potret.py` setiap kali tampilan berubah.

</details>

## Dukung proyek ini

BoxQu dan karya di dalamnya gratis serta tanpa iklan. Kalau terbantu, dukung pengembangannya lewat [Saweria](https://saweria.co/pixeldev).

## Lisensi

[GPL-3.0-or-later](LICENSE) dengan ketentuan atribusi di [NOTICE](NOTICE). Ikon karya mengikuti lisensi karyanya masing-masing.

Komponen pihak ketiga: [Anime.js](https://animejs.com) dan [Astro](https://astro.build) (MIT), [Lucide](https://lucide.dev) (ISC), Instrument Sans dan Big Shoulders Stencil (SIL OFL 1.1).
