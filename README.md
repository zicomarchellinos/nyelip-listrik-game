# NYELIP LISTRIK! Terobos Macet TB Simatupang ⚡

Game browser original: nyelip macet Jalan TB Simatupang, Jakarta, dari **Lebak Bulus** ke **Pasar Rebo** — khusus **motor listrik** saja. Tanpa knalpot, tanpa bensin.

Demo live: https://zmsg.my.id/nyelip-listrik/

## Cara main

- Pilih 1 dari 6 motor listrik fiktif (Voltara Nusa E1, Kilat Motorik K-7, SenjaVolt Retro E, ArusMax Tourer X, GesitWorks MiniVolt, PetirWorks Apex E-R), masing-masing dengan statistik Ngebut, Tarikan, Lincah, Baterai, dan Tahan senggol.
- Nyelip tipis di samping mobil/angkot/bus/truk buat **combo + regen baterai**.
- Sambar pickup **⚡ SPKLU** buat ngecas +30%.
- Baterai habis atau bodi penyok total = game over. Sampai Pasar Rebo = menang.
- Skor tertinggi tersimpan di `localStorage`.

Checkpoint rute: Lebak Bulus → Fatmawati → Cilandak → Ampera → Ragunan → Tanjung Barat → Lenteng Agung → Pasar Rebo.

## Kontrol

| Aksi | Keyboard | Sentuh |
| --- | --- | --- |
| Belok | ← → atau A / D | Tombol ◀ ▶ atau geser jari |
| Gas | ↑ atau W | Tombol GAS |
| Rem | ↓ atau S | Tombol REM |
| Klakson | Spasi | Tombol 📣 |
| Jeda | P / Esc | Tombol ⏸ |

## Jalankan lokal

```bash
npm run dev
# buka http://localhost:5178
```

Tanpa dependensi dan tanpa CDN: HTML + CSS + JavaScript modular (`src/data.js`, `src/render.js`, `src/audio.js`, `src/game.js`), rendering canvas, suara synth WebAudio. Folder ini bisa disalin apa adanya ke hosting statis mana pun.

## Catatan

Semua merek/model kendaraan fiktif dan art digambar prosedural di canvas. Game ini terinspirasi konsep umum game nyelip macet Jakarta, dengan implementasi, nama, dan tampilan original.
