# NYELIP LISTRIK! Edisi Natal 🎄 Balapan TB Simatupang + Survival Open Map Indonesia 🗺️⚡

Game browser original **Edisi Natal** (25 Desember 2026) dengan dua mode: **Mode Balap** nyelip macet Jalan TB Simatupang, Jakarta, dari **Lebak Bulus** ke **Pasar Rebo**, dan **Mode Survival — Open Map Indonesia** buat jalan-jalan keliling kepulauan. Khusus **motor listrik** saja. Tanpa knalpot, tanpa bensin, tapi pakai topi Santa.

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

## Mode Survival — Open Map Indonesia ala Open-World 🗺️⭐

Pilih **Mode Survival** di menu, pilih motor listrikmu, lalu **MULAI SURVIVAL**. Kamu mulai di Jakarta dan bebas menjelajah peta stilasi Indonesia (Sumatra, Jawa, Kalimantan, Sulawesi, Papua, Bali–Nusa Tenggara, Maluku, dan pulau kecil lain) dengan kamera mengikuti pemain + minimap.

- **Jalan kaki** keliling kota/desa, atau **naik motor listrik** buat perjalanan jauh. Motor tidak bisa menyeberang laut: turun dulu, berenang (stamina terkuras), motor tertinggal di pantai — minimap menandai posisinya.
- Jaga empat bar: **❤️ nyawa, 🍜 lapar, 🏃 stamina, ⚡ baterai motor**. Lapar habis = nyawa terkuras; baterai habis = motor mati.
- Pickup tersebar dan respawn: **🍜 warung** (+lapar), **⚡ SPKLU** (+baterai), **✚ P3K** (+nyawa).
- **Siklus siang–malam** (1 hari = 3 menit): malam gelap, hewan liar 🐗 memburu; zona badai ⛈️ bergerak menguras stamina/nyawa; lalu lintas di jalan antar-kota bisa menyenggolmu.
- Misi jelajah: kunjungi **15 kota** (Medan, Padang, Palembang, Jakarta, Bandung, Semarang, Surabaya, Denpasar, Pontianak, Balikpapan, Banjarmasin, Makassar, Manado, Jayapura, Kupang) — kota baru memberi bonus skor + pemulihan, HUD menunjukkan kota terdekat berikutnya.
- Skor = hari bertahan + jarak jelajah + pickup + kota; skor tertinggi survival tersimpan di `localStorage`, dan kalau login ChainlySSO skor masuk leaderboard yang sama (label `Survival Hari X · N kota`).

### Ala open-world (baru)

- **Wanted ⭐ 1–5** di kanan atas: naik kalau nyuri kendaraan, nabrak kendaraan/pejalan/properti, atau mukulin warga. **Polisi patroli** (label POLISI, lampu merah-biru, sirene) mengejar, menyeruduk, dan mengisi meter **DITANGKAP** kalau kamu lambat di dekat mereka → **TERTANGKAP**: denda Rp, bebas di kantor polisi terdekat, wanted reset. Bintang turun perlahan kalau kabur jauh/sembunyi dekat bangunan. Nyawa habis → **PINGSAN**: dirawat di RS terdekat, bayar biaya, lanjut main.
- **Masuk kendaraan apa pun**: mobil, angkot, bus, truk, motor warga — terparkir maupun yang sedang jalan (sopirnya kabur/marah). Fisika per tipe (kecepatan/handling/bensin/kerusakan + asap), klakson, lampu malam. Motor listrik sendiri tetap ada.
- **NPC pejalan kaki** jalan-jalan di kota, kabur kalau kamu ngebut/klakson, bisa dipukul 👊 (pusing 💫) atau disemprot air 💦 — kartun, tidak grafis, tapi wanted naik.
- **Uang Rp + ekonomi**: mulai Rp150.000, dapat dari misi & pickup 💸; belanja otomatis saat berdiri di **warung 🍜** (makan Rp15.000), **bengkel + SPKLU 🔧** (servis/cas Rp25.000), **toko 🛒** (armor Rp50.000 / minuman stamina Rp10.000). Tiap kota punya kantor polisi 🚔, RS 🏥, warung, bengkel, toko, bangunan blok, jalan kota, lampu jalan.
- **Misi** penanda kuning: 📦 antar paket, 🧍 antar penumpang (butuh kendaraan), 🏁 balapan checkpoint, 🛍️ ambil barang — ada timer, hadiah Rp + bonus cepat, banner + jingle saat selesai.
- **Radar bundar** kanan atas: utara (N), panah pemain, blip misi kuning, polisi biru/merah berkedip, warung/SPKLU/RS/kantor polisi/toko, kota. HUD juga menampilkan uang, jam, armor, dan info kendaraan.
- Hujan 🌧️ sesekali bikin jalan licin; progres (uang, misi selesai, kota, hari terbaik) tersimpan di `localStorage`. Akhiri survival dari menu jeda buat menyimpan skor ke leaderboard.

| Aksi survival | Keyboard | 🎮 Controller layar |
| --- | --- | --- |
| Jalan / berkendara | WASD atau panah | D-pad kiri bawah |
| Lari | Tahan Shift | Tahan 🏃 LARI |
| Masuk/keluar kendaraan | E | 🚗 MASUK / KELUAR |
| Pukul 👊 | F | 👊 PUKUL |
| Semprot air 💦 | G | 💦 AIR |
| Klakson | H / Spasi | 📣 KLAKSON |
| Jeda | P / Esc | ⏸ JEDA |


## Kontrol Mode Balap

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

Tanpa dependensi dan tanpa CDN: HTML + CSS + JavaScript modular (`src/data.js`, `src/render.js`, `src/audio.js`, `src/account.js`, `src/survival.js`, `src/game.js`), rendering canvas, suara synth WebAudio. Folder ini bisa disalin apa adanya ke hosting statis mana pun.

## Catatan

Semua merek/model kendaraan fiktif dan art digambar prosedural di canvas. Game ini terinspirasi konsep umum game nyelip macet Jakarta, dengan implementasi, nama, dan tampilan original.
