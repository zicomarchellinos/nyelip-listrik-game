# 🎅 Mini Games Santa — Chainly Games

Dua belas mini game tema Santa Claus dalam satu link yang sama dengan Chainly Games
(`https://zmsg.my.id/nyelip-listrik/minigames/`), tombol kembali ke `../`.

1. **Santa Maze** — labirin salju, kumpulkan hadiah/kue, hindari 4 penjaga ber-AI beda, Bintang Natal untuk memburu balik. Panah/WASD, D-pad, swipe.
2. **Santa Terbang** — ketuk/Spasi mengepakkan kereta rusa melewati pohon Natal & cerobong, medali skor.
3. **Santa Pinball** — flipper ←/→ atau tombol layar, tahan-lepas LUNCUR/Spasi, bumper ornamen, target hadiah → multibola.
4. **Lawan Kata Natal** — 80 pasang lawan kata Bahasa Indonesia, timer, streak combo, level, nyawa.
5. **Santa Puzzle Match** (`games2.js`) — match-3 ornamen 8×8, combo berantai, target & langkah, petunjuk, acak otomatis bila buntu.
6. **Rusa Snake** — kereta hadiah makin panjang, bintang emas bonus, mode dinding/tembus (T), D-pad/swipe.
7. **Santa Breaker** — brick breaker bola salju, power-up papan lebar/multibola/laser/nyawa, level pola balok.
8. **Tangkap Hadiah** — 60 detik menangkap hadiah/kue/bintang, hindari batu bara & bom, combo.
9. **Memory Card Natal** — pasangan kartu DOM, papan 4×3 → 6×5, skor langkah+waktu.
10. **Santa Space Shooter** — gelombang meteor/awan badai, power-up perisai/tembakan ganda/nyawa, Boss Awan Badai tiap 5 gelombang.
11. **Santa Runner** — endless runner atap bersalju, lompat ganda & meluncur, koin/hadiah, jarak.
12. **Catur Santa vs Elf** — aturan lengkap (rokade, en passant, promosi, skak/skakmat/remis), AI minimax alpha-beta 3 kesulitan, undo, bidak tertangkap.

Semua original (mekanik terinspirasi genre klasik, tanpa aset/nama berlisensi),
canvas + JavaScript tanpa dependensi, skor terbaik di localStorage,
indikator FPS & koneksi, suara synth + mute, fullscreen, ringan di HP.

Tes: `node minigames/smoke-minigames.mjs http://localhost:8791/minigames/`
(serve folder game dulu, mis. `python3 -m http.server 8791`).
