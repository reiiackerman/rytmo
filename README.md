# RYTMO

RYTMO adalah aplikasi web musik bergaya gelap yang menggabungkan pencarian katalog publik YouTube Music dengan pemutaran melalui YouTube embedded player resmi.

## Yang sudah tersedia

- UI responsif untuk desktop dan HP.
- Pencarian katalog publik dengan `ytmusicapi` (tab Lagu dan Video).
- Informasi judul, artis, album, durasi, dan thumbnail dari hasil pencarian.
- Pemutar bawaan RYTMO: tombol putar/jeda, seek, volume, lagu sebelumnya/berikutnya, dan lanjut otomatis, dibangun di atas YouTube IFrame Player API resmi.
- Tombol buka video langsung di YouTube.
- Koleksi favorit yang disimpan di browser perangkat tersebut.
- Backend FastAPI dan proxy Vite sudah terhubung.
- Tidak membutuhkan Google Cloud Console atau Google API key untuk pencarian ini.

## Jalankan di GitHub Codespaces

Pastikan Codespace memakai image yang menyediakan Node.js, npm, dan Python 3.10 atau lebih baru.

1. Buka terminal pada folder utama repository.
2. Jalankan satu perintah setup:

   ```bash
   npm run setup
   ```

3. Setelah instalasi selesai, jalankan frontend dan backend bersamaan:

   ```bash
   npm run dev
   ```

4. Buka tab **Ports** di Codespaces dan buka port **5173**. Port **8000** dipakai backend dan tidak perlu dibuka ke publik.

Endpoint backend:

- `GET /api/health`
- `GET /api/search?q=yoasobi&filter=songs&limit=20`
- `GET /api/search?q=yoasobi&filter=videos&limit=20`

Dokumentasi FastAPI tersedia di `http://localhost:8000/docs` ketika backend berjalan.

## Build frontend

```bash
npm run build
```

Build ini hanya menghasilkan aset frontend di `dist/`. Backend Python tetap perlu dijalankan sebagai layanan terpisah saat aplikasi digunakan. Vercel static hosting saja tidak menjalankan FastAPI; untuk deployment publik, host backend Python pada layanan yang mendukung aplikasi ASGI dan atur alamat proxy/API frontend.

## Jadikan aplikasi Android (Capacitor)

Aplikasi native hanyalah web RYTMO yang dibungkus Capacitor. Backend FastAPI **tidak ikut** di dalam APK, jadi HP harus bisa menjangkau alamat publik backend (`VITE_API_BASE`).

### Opsi A: build di GitHub Actions (paling mudah)

1. Jalankan backend (`npm run dev`), lalu `npm run api:url` untuk mendapatkan alamat publik port 8000.
2. Di GitHub: **Actions → Build Android APK → Run workflow**, isi `api_base` dengan alamat tersebut (atau simpan sebagai secret `VITE_API_BASE`).
3. Unduh artifact `rytmo-debug-apk`, pasang `app-debug.apk` di HP.

### Opsi B: build langsung di Codespaces

```bash
npm install
npm run android:setup-sdk        # sekali saja: JDK 21 + Android SDK 36
VITE_API_BASE=$(bash scripts/api-url.sh) npm run android:apk
```

APK ada di `android/app/build/outputs/apk/debug/app-debug.apk`. Unduh lewat Explorer Codespaces.

Catatan: Codespaces berhenti saat idle, jadi untuk dipakai sehari-hari deploy backend ke layanan yang mendukung ASGI dan arahkan `VITE_API_BASE` ke sana. Build iOS butuh macOS/Xcode dan tidak bisa dilakukan di Codespaces.

## Cara kerja pencarian dan pemutaran

- Backend menjalankan `ytmusicapi` untuk meminta metadata dari katalog publik YouTube Music.
- Frontend menampilkan hasil pencarian.
- Saat pengguna memilih hasil, RYTMO memuat video ID tersebut ke player YouTube resmi dan langsung memutarnya. Kontrol RYTMO memanggil IFrame Player API; video tetap tampil di panel pemutar.
- Hasil pencarian metadata **bukan** URL audio. Proyek ini tidak mengekstrak stream audio, mengunduh video/audio, menghapus iklan, atau menyembunyikan video (pemutar audio-only).
- Beberapa video tidak mengizinkan embedding, dibatasi wilayah, atau tidak dapat diputar. Gunakan tombol **Buka di YouTube** pada hasil tersebut.

## Catatan penting mengenai YouTube dan `ytmusicapi`

`ytmusicapi` adalah library komunitas tidak resmi yang mengemulasikan request web YouTube Music. Proyek tersebut tidak didukung atau disahkan Google dan dapat berubah sewaktu-waktu. Penggunaan library ini tidak otomatis berarti seluruh penggunaan aplikasi mematuhi Terms of Service YouTube. Tinjau persyaratan yang berlaku sebelum menjalankan layanan secara publik. Pemutaran pada aplikasi ini menggunakan YouTube embedded player standar; branding, kontrol, iklan, dan pembatasan YouTube tetap dipertahankan.

## Lisensi

Kode RYTMO dalam repository ini dilisensikan di bawah **GNU GPL v3.0**. Lihat file `LICENSE`.

`ytmusicapi` adalah dependency pihak ketiga yang didistribusikan terpisah melalui PyPI dan memiliki lisensi MIT. Lihat `THIRD_PARTY_NOTICES.md`; saat dependency didistribusikan ulang, pertahankan pemberitahuan lisensi dari paket upstream.
