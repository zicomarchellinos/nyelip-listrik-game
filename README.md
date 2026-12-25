# NYELIP LISTRIK! Edisi Natal 🎄 Terobos Macet TB Simatupang ⚡

Game browser original **Edisi Natal** (25 Desember 2026): nyelip macet Jalan TB Simatupang, Jakarta, dari **Lebak Bulus** ke **Pasar Rebo** — khusus **motor listrik** saja. Tanpa knalpot, tanpa bensin, tapi pakai topi Santa.

Demo live: https://zmsg.my.id/nyelip-listrik/

## Cara main

- Pilih 1 dari 6 motor listrik fiktif (Voltara Nusa E1, Kilat Motorik K-7, SenjaVolt Retro E, ArusMax Tourer X, GesitWorks MiniVolt, PetirWorks Apex E-R), masing-masing dengan statistik Ngebut, Tarikan, Lincah, Baterai, dan Tahan senggol.
- Nyelip tipis di samping mobil/angkot/bus/truk buat **combo + regen baterai**.
- Sambar pickup kado **🎁⚡ SPKLU** buat ngecas +30%.
- Baterai habis atau bodi penyok total = game over. Sampai Pasar Rebo = menang.
- Skor tertinggi tersimpan di `localStorage`.
- **Login/register ChainlySSO**: tombol "Masuk dengan ChainlySSO" / "Daftar" di menu mengarah ke portal ChainlySSO (satu akun untuk semua aplikasi Chainly), lalu kembali dengan layar persetujuan akses. Main sebagai tamu tetap bisa.
- **Leaderboard Natal** 🏆: peringkat, nama, skor, jarak/checkpoint, motor, dan tanggal. Kalau login, skor otomatis masuk atas namamu saat game over/menang; kalau tamu, skor disimpan sebagai pending dan otomatis terkirim setelah login. Skor terbaikmu ditampilkan dan barismu disorot.
- Catatan jujur: leaderboard di demo live saat ini **per-perangkat** (localStorage, ada pembalap contoh fiktif) karena Firestore proyek Firebase yang ada menolak akses publik. Untuk leaderboard global, jalankan backend repo ini (`npm run dev`) di hosting: ada API `POST /api/auth/register`, `POST /api/auth/login`, `GET/POST /api/leaderboard` (SQLite, akun demo `demo@nyelip.id` / `nyelip-demo`).

Tema Natal: salju jatuh di menu & gameplay, pohon Natal + kado + untaian lampu di pinggir jalan, kendaraan macet pakai karangan bunga dan lampu hias, pengendara pakai topi Santa + syal, banner checkpoint dan layar menang/game over bertema Natal, dan suara lonceng synth WebAudio (arpeggio original). Semua motor tetap motor listrik, statistik tidak berubah.

Checkpoint rute: Lebak Bulus → Fatmawati → Cilandak → Ampera → Ragunan → Tanjung Barat → Lenteng Agung → Pasar Rebo.

## Kontrol

| Aksi | Keyboard | 🎮 Controller layar |
| --- | --- | --- |
| Belok | ← → atau A / D | Tahan ◀ KIRI / ▶ KANAN (kiri bawah) atau geser jari |
| Gas | ↑ atau W | Tahan ⚡ GAS hijau besar (kanan bawah) |
| Rem | ↓ atau S | Tahan 🛑 REM merah |
| Klakson | Spasi | 📣 KLAKSON |
| Jeda | P / Esc | ⏸ JEDA di tengah bawah |

Mode **layar penuh** lewat tombol ⛶ di bar atas / menu atau tombol **F** (di HP mencoba kunci landscape; iPhone yang tidak mendukung Fullscreen API dikasih petunjuk Tambah ke Layar Utama). Controller layar gaya gamepad muncul sebagai overlay saat main: kemudi di kiri, pedal di kanan, **multi-touch sejati** (belok + gas bisa ditahan barengan pakai dua jempol), getar halus saat ditekan/nabrak, dan tidak menutupi HUD. Default nyala di perangkat sentuh; tombol 🎮 di bar atas buat tampil/sembunyi (pilihan tersimpan di `localStorage`).

## Jalankan lokal

```bash
npm run dev
# buka http://localhost:5178
```

Tanpa dependensi dan tanpa CDN: HTML + CSS + JavaScript modular (`src/data.js`, `src/render.js`, `src/audio.js`, `src/account.js`, `src/game.js`), rendering canvas, suara synth WebAudio. Folder ini bisa disalin apa adanya ke hosting statis mana pun.

## Catatan

Semua merek/model kendaraan fiktif dan art digambar prosedural di canvas. Game ini terinspirasi konsep umum game nyelip macet Jakarta, dengan implementasi, nama, dan tampilan original.
