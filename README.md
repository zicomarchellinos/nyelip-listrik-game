# Chainly Games 🎄🎮 Super App Game Chainly

Halaman utama **Chainly Games** (v6.5.0): tampilan super-app mobile (sapaan + dompet/poin, carousel unggulan, menu cepat, hadiah & misi harian, baris Populer/Lanjut Main/Favorit/Edisi Natal/Terbaru/Online, filter sticky + urutan, bottom navigation) dengan **19 game** — 🏁 **ChainlyRacing** (unggulan), 🎅🏃 **Santa Stumble Party** (balapan rintangan party 16 pembalap, 3 ronde kualifikasi, online kode room peer-to-peer atau lawan bot, 4 map berputar (Kampung Natal/Pabrik Mainan/Kutub Utara/final Pohon Natal Raksasa), karakter + aksesori, spectate, pause, rematch, joystick analog floating, kualitas grafis adaptif biar ringan di HP, di `stumble/`) dan 12 Mini Games Santa (🎁 Santa Maze, 🦌 Santa Terbang, 🔮 Santa Pinball, 📚 Lawan Kata Natal, 🧩 Santa Puzzle Match, 🦌 Rusa Snake, 🧱 Santa Breaker, 🎯 Tangkap Hadiah, 🃏 Memory Card Natal, 🚀 Santa Space Shooter, 🏃 Santa Runner, ♟️ Catur Santa vs Elf). Ada pencarian, filter kategori (Balap/Arcade/Puzzle/Aksi/Strategi/Pinball/Kata/Online/Favorit), ⭐ favorit, "terakhir dimainkan", skor terbaik per game, tab bar mobile (Beranda/Game/Leaderboard/Profil), login ChainlySSO, **background animasi Santa Claus jalan-jalan membagikan hadiah** ke rumah-rumah (diikuti rusa & elf, bisa dimatikan lewat tombol 🎅), **profil bisa diklik** (panel profil + aplikasi terhubung + skor saya), **status sinkron ChainlySSO** real-time antar-aplikasi di browser yang sama, musik Natal public domain, FPS+koneksi, tombol Cek Versi, **Play-to-Earn DEMO di semua 19 game** (selesai main dapat saldo Rp demo + poin masuk dompet `src/wallet.js`, anti-farming cooldown 6 reward penuh/jam/game, skor>0 + durasi minimum), **panel dompet** (riwayat transaksi, tabel reward per game, tukar poin 100=Rp1.000), **tarik saldo game ke saldo demo ChainlyBank** (verifikasi PIN bank, struk+ref, mutasi & notifikasi muncul di ChainlyBank, atomik+idempotent) dan **isi saldo game dari ChainlyBank**, serta **pilihan kategori Semua Game bisa di-hide/unhide** (tersimpan), **Tentang Aplikasi** dan **Riwayat Versi** lengkap yang bisa dicari (Cek Versi menampilkan "Apa yang baru" sebelum update). Semua saldo demo localStorage satu browser, bukan uang asli/crypto — semua dalam satu link. Game baru v6.4–6.5: 🎡 **ChainlySpin** (`spin/`, roda hadiah 3 spin gratis/hari + slots Natal taruhan saldo demo, jackpot demo, bukan uang asli/judi uang nyata), 🎨 **ChainlyDraw** (`draw/`, menggambar bebas + stiker + template + galeri PNG), 🖍️ **ChainlyColor** (`color/`, mewarnai tap-to-fill 5 gambar), 👻 **ChainlyHorror** (`horror/`, rumah berhantu senter cari kunci, jumpscare ringan bisa dimatikan), 🔫 **ChainlyFPS** (`fps/`, FPS mini 3D raycasting gelombang robot salju). Deep-link: `#racing`, `spin/`, `draw/`, `color/`, `horror/`, `fps/`, `minigames/#maze`, `#terbang`, `#pinball`, `#kata`, `#match`, `#snake`, `#breaker`, `#tangkap`, `#memory`, `#shooter`, `#runner`, `#catur`, `stumble/`.

## ChainlyRacing 🎄🏁⚡

Game browser original, khusus **motor listrik** saja — tanpa knalpot, tanpa bensin. Nyelip macet, charge turbo dari slipstream, lawan 7 rival AI, hindari razia polisi.

Demo live: https://zmsg.my.id/nyelip-listrik/

> Catatan versi 1.5.0 (25 Des 2026): game berganti nama jadi **ChainlyRacing** (sebelumnya NYELIP LISTRIK; URL demo & nama repo tetap sama biar link lama tidak putus) dan Mode Survival Open Map **dihapus** atas permintaan pemilik — game kini fokus mode balap. Kode survival diarsipkan di luar bundle live dan tidak dimuat lagi. Loading screen Natal: salju, pohon berhiaskan lampu, Santa melintas, progress + tips.

## Mode balap

- 🏍️ **Balap Bebas** — kejar skor & combo, dapat Rp dari jarak + nyelip.
- 🏁 **Turnamen 8 Pembalap** — lawan 7 rival AI (Raka Volt, Sinta Kilat, Bimo Arus, Dewi Senja, Fajar Gesit, Nadia Petir, Galih Tourer) dengan rubber-banding adil, posisi live 1–8 + bar posisi, podium di finis, hadiah Rp + poin kejuaraan tersimpan.
- ⏱️ **Time Trial + Ghost** — ghost transparan dari rekor terbaikmu sendiri per rute, delta waktu live, lalu lintas lebih sepi.
- 🎯 **Tantangan Harian** — deterministik dari tanggal (target waktu / combo / finis bersih / nyelip), hadiah Rp150.000, sekali per hari.

## 6 rute

| Rute | Jarak | Ciri khas |
| --- | --- | --- |
| 🎄 TB Simatupang | 6,3 km | Lebak Bulus → Pasar Rebo, Edisi Natal |
| 🏙️ Sudirman–Thamrin | 5,2 km | Gedung tinggi, jalur busway oranye, banyak bus |
| 🌉 Antasari | 5,8 km | Pilar flyover, celah sempit |
| 🛣️ Tol Jagorawi | 9,0 km | Cawang → Bogor, gerbang tol, ngebut |
| 🚛 Pantura | 11,0 km | Pesisir, truk besar, rute terpanjang |
| ⛰️ Jalur Puncak | 7,5 km | Kebun teh, tanjakan, kabut |

Tiap rute punya checkpoint, billboard, campuran lalu lintas, dan pemandangan sendiri. Rekor waktu per rute tersimpan.

## Fitur balap

- ⚡ **Turbo & slipstream**: nempel di belakang kendaraan (slipstream) atau nyelip tipis buat charge meter turbo; tahan **Shift** / tombol 🚀 TURBO buat boost (speed lines, baterai lebih boros).
- 🌦️ **Cuaca**: Acak / ☀️ Cerah / 🎄 Salju Natal / 🌧️ Hujan (jalan licin, rem & belok berkurang, pantulan lampu) / 🌙 Malam (lampu depan) / 🌫️ Kabut (jarak pandang turun).
- 🔧 **Garasi — Upgrade**: Baterai, Motor, Ban, Rem level 1–5 pakai Rp hasil balapan; stat beneran berubah di gameplay dan di kartu motor. Dompet Rp tersimpan di profil balap (saldo lama termigrasi sekali).
- 🎨 **Kustomisasi**: warna motor/helm/jaket, stiker punggung (⚡⭐🎄🔥💙), 3 suara klakson synth; preview langsung, tersimpan per perangkat, nama rider mengikuti ChainlySSO bila login.
- 🚔 **Polisi & razia**: titik razia di 30/60/85% rute — lewat di atas 95 km/j, nabrak, atau nyelip super bahaya di atas 108 km/j menaikkan bintang wanted ⭐; polisi mengejar dengan sirene, tertangkap = denda Rp + penalti 10 detik, kabur bersih = bintang turun.
- 📊 **FPS + koneksi**: indikator real-time di topbar (FPS + ms, hijau ≥50 / kuning 30–49 / merah <30) dan status internet 🌐 Online/📴 Offline (+ effectiveType/downlink bila tersedia, ping same-origin tiap 10 detik). Tombol 📊 buat tampil/sembunyi, preferensi tersimpan.
- 🎄 Edisi Natal tetap ada sebagai cuaca/rute TB Simatupang: salju, pohon Natal, kado SPKLU, topi Santa, lonceng synth original.

## Dasar permainan

- Pilih 1 dari 6 motor listrik fiktif (Voltara Nusa E1, Kilat Motorik K-7, SenjaVolt Retro E, ArusMax Tourer X, GesitWorks MiniVolt, PetirWorks Apex E-R) — statistik Ngebut, Tarikan, Lincah, Baterai, Tahan senggol.
- Nyelip tipis = combo + regen baterai + charge turbo. Sambar 🎁⚡ SPKLU buat ngecas +30%.
- Baterai habis / bodi penyok total = game over. Sampai tujuan = finis + bonus.
- **Login/register ChainlySSO** (satu akun semua aplikasi Chainly) + **Leaderboard** per-perangkat di demo live (pembalap contoh fiktif; entri mode lama disembunyikan). Backend repo (`npm run dev`) menyediakan API auth + leaderboard SQLite buat hosting global (akun demo `demo@nyelip.id` / `nyelip-demo`).

## Kontrol

| Aksi | Keyboard | 🎮 Controller layar |
| --- | --- | --- |
| Belok | ← → atau A / D | Tahan ◀ KIRI / ▶ KANAN atau geser jari |
| Gas | ↑ atau W | Tahan ⚡ GAS |
| Rem | ↓ atau S | Tahan 🛑 REM |
| Turbo | Tahan Shift | Tahan 🚀 TURBO |
| Klakson | Spasi | 📣 KLAKSON |
| Jeda | P / Esc | ⏸ JEDA |
| Layar penuh | F | ⛶ di topbar |
| FPS & koneksi | — | 📊 di topbar |

Controller layar multi-touch sejati (belok + gas + turbo barengan dua jempol), tampil otomatis di HP, bisa disembunyikan tombol 🎮. Landscape HP didukung (HUD & controller ramping, mobil tetap kelihatan).

## Jalan lokal

```bash
npm run dev   # server.mjs, port 5178
```

Struktur modular: `index.html`, `styles.css`, `src/data.js` (motor/rute/rival/cuaca/upgrade), `src/game.js`, `src/render.js`, `src/audio.js`, `src/account.js`. Tanpa dependensi/CDN.

## Musik Natal (v2.1.0)

🎵 Tombol musik di bar atas: **We Wish You a Merry Christmas** & **Jingle Bells** — melodi public domain, aransemen synth WebAudio original (`src/music.js`, tanpa file audio eksternal). Play/pause, lagu berikutnya, volume, preferensi tersimpan dan dipakai bersama Mini Games Santa.
