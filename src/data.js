// Semua merek/model di bawah fiktif, dibuat untuk game ini.
export const VEHICLES = [
  { id:'nusa', name:'Voltara Nusa E1', tag:'Motor listrik harian. Senyap, irit, tetap berani nyelip.', color:'#0b6bff', accent:'#b6ff3c', jacket:'#123a8f', helmet:'#f5f7ff',
    stats:{ top:6, torque:6, agility:8, battery:7, tough:6 } },
  { id:'k7', name:'Kilat Motorik K-7', tag:'Tarikan galak dari lampu merah. Helm wajib kencang.', color:'#ffcf00', accent:'#111827', jacket:'#b45309', helmet:'#111827',
    stats:{ top:8, torque:9, agility:7, battery:5, tough:5 } },
  { id:'senja', name:'SenjaVolt Retro E', tag:'Gaya klasik, bunyi nol. Cocok foto di pinggir jalan.', color:'#f97316', accent:'#fff7ed', jacket:'#7c2d12', helmet:'#ffedd5',
    stats:{ top:5, torque:5, agility:7, battery:8, tough:7 } },
  { id:'tourer', name:'ArusMax Tourer X', tag:'Baterai badak buat yang rumahnya jauh dari SPKLU.', color:'#0f766e', accent:'#99f6e4', jacket:'#134e4a', helmet:'#ecfdf5',
    stats:{ top:7, torque:6, agility:5, battery:10, tough:9 } },
  { id:'mini', name:'GesitWorks MiniVolt', tag:'Kecil-kecil cabai rawit. Celah angkot pun masuk.', color:'#db2777', accent:'#fce7f3', jacket:'#831843', helmet:'#fff1f2',
    stats:{ top:5, torque:7, agility:10, battery:6, tough:4 } },
  { id:'apex', name:'PetirWorks Apex E-R', tag:'Sport listrik. Ngebut iya, mikir baterai belakangan.', color:'#7c3aed', accent:'#c4b5fd', jacket:'#2e1065', helmet:'#ede9fe',
    stats:{ top:10, torque:10, agility:6, battery:4, tough:5 } },
];

export const CHECKPOINTS = [
  { at: 0,    name: 'Lebak Bulus' },
  { at: 900,  name: 'Fatmawati' },
  { at: 1800, name: 'Cilandak' },
  { at: 2700, name: 'Ampera' },
  { at: 3600, name: 'Ragunan' },
  { at: 4500, name: 'Tanjung Barat' },
  { at: 5400, name: 'Lenteng Agung' },
  { at: 6300, name: 'Pasar Rebo' },
];
export const ROUTE_METERS = 6300;

export const TRAFFIC_TYPES = [
  { kind:'car',   label:'',        w:0.62, colors:['#e5e7eb','#93c5fd','#fca5a5','#fde68a','#a7f3d0','#c4b5fd','#f9a8d4'] },
  { kind:'angkot',label:'ANGKOT',  w:0.66, colors:['#22c55e','#16a34a','#65a30d'] },
  { kind:'box',   label:'BOX',     w:0.72, colors:['#f8fafc','#e2e8f0','#fef3c7'] },
  { kind:'bus',   label:'BUS KOTA',w:0.86, colors:['#38bdf8','#2563eb','#0ea5e9'] },
  { kind:'truck', label:'TRUK',    w:0.88, colors:['#f97316','#dc2626','#78716c'] },
];

export const BILLBOARDS = ['SELAMAT NATAL! 🎄','SPKLU 500 m →','HO HO HO! 🎅','NGECAS DULU?','SENYAP ITU KEREN','JAGA JARAK!','TB SIMATUPANG','KADO ⚡ DI DEPAN'];
export const NEAR_MISS_TEXT = ['NYELIP! 🎄','TIPIS BANGET!','HO HO HO! 🎅','REGEN +2%','HAMPIR KENA!','KADO BUATMU! 🎁'];

// ---------- Update mode balap v1.5: rute, rival, cuaca, upgrade, kustomisasi ----------
export const ROUTES = [
  { id:'simatupang', name:'TB Simatupang', emoji:'🎄', desc:'Lebak Bulus → Pasar Rebo. Rute klasik Edisi Natal, macet campur angkot & bus.',
    meters:6300, density:1, difficulty:'Sedang', scene:'natal',
    checkpoints:CHECKPOINTS,
    billboards:BILLBOARDS, mix:{car:3,angkot:2,box:1,bus:1,truck:1} },
  { id:'sudirman', name:'Sudirman–Thamrin', emoji:'🏙️', desc:'Bundaran HI → Blok M. Gedung tinggi, jalur busway oranye, bus kota di mana-mana.',
    meters:5200, density:1.15, difficulty:'Sedang', scene:'sudirman',
    checkpoints:[{at:0,name:'Bundaran HI'},{at:900,name:'Dukuh Atas'},{at:1800,name:'Setiabudi'},{at:2700,name:'Karet'},{at:3600,name:'Semanggi'},{at:4500,name:'Senayan'},{at:5200,name:'Blok M'}],
    billboards:['SUDIRMAN','BUSWAY →','JAKARTA KEREN','NGECAS DULU?','SENYAP ITU KEREN','THAMRIN','SPKLU 500 m →','JAGA JARAK!'],
    mix:{car:4,angkot:1,box:1,bus:3,truck:0} },
  { id:'antasari', name:'Antasari', emoji:'🌉', desc:'Blok M → Cipete. Di bawah flyover panjang, pilar-pilar beton, celah sempit.',
    meters:5800, density:1.05, difficulty:'Sulit', scene:'antasari',
    checkpoints:[{at:0,name:'Blok M'},{at:1000,name:'Panglima Polim'},{at:2000,name:'Ampera Antasari'},{at:3000,name:'Cipete'},{at:4000,name:'Fatmawati Antasari'},{at:5000,name:'TB Simatupang'},{at:5800,name:'Cilandak'}],
    billboards:['ANTASARI','FLYOVER →','NYELIP TIPIS','SPKLU 500 m →','SENYAP ITU KEREN','JAGA JARAK!','CIPETE','NGECAS DULU?'],
    mix:{car:4,angkot:2,box:2,bus:0,truck:1} },
  { id:'jagorawi', name:'Tol Jagorawi', emoji:'🛣️', desc:'Cawang → Bogor. Jalan tol lebar, gerbang tol, kecepatan tinggi, baterai boros!',
    meters:9000, density:0.8, difficulty:'Sedang', scene:'jagorawi',
    checkpoints:[{at:0,name:'Cawang'},{at:1500,name:'Cililitan'},{at:3000,name:'TMII'},{at:4500,name:'Cibubur'},{at:6000,name:'Cimanggis'},{at:7500,name:'Sentul'},{at:9000,name:'Bogor'}],
    billboards:['JAGORAWI','BOGOR 20 KM','GERBANG TOL →','SPKLU REST AREA','SENYAP ITU KEREN','JAGA JARAK!','SENTUL','NGECAS DULU?'],
    mix:{car:5,angkot:0,box:2,bus:2,truck:2} },
  { id:'pantura', name:'Pantura', emoji:'🚛', desc:'Cikampek → Cirebon. Pesisir utara, truk-truk besar, angin laut, rute terpanjang.',
    meters:11000, density:0.9, difficulty:'Sulit', scene:'pantura',
    checkpoints:[{at:0,name:'Cikampek'},{at:1800,name:'Subang'},{at:3600,name:'Pamanukan'},{at:5400,name:'Indramayu'},{at:7200,name:'Kandanghaur'},{at:9000,name:'Arjawinangun'},{at:11000,name:'Cirebon'}],
    billboards:['PANTURA','CIREBON →','AWAS TRUK!','SPKLU 500 m →','SENYAP ITU KEREN','JAGA JARAK!','INDRAMAYU','NGECAS DULU?'],
    mix:{car:2,angkot:1,box:3,bus:2,truck:5} },
  { id:'puncak', name:'Jalur Puncak', emoji:'⛰️', desc:'Bogor → Puncak Pass. Tanjakan, kebun teh hijau, kabut turun, rem harus sehat.',
    meters:7500, density:0.85, difficulty:'Sulit', scene:'puncak',
    checkpoints:[{at:0,name:'Bogor'},{at:1200,name:'Ciawi'},{at:2400,name:'Cisarua'},{at:3600,name:'Tugu'},{at:4800,name:'Kebun Teh'},{at:6200,name:'Masjid Attaawun'},{at:7500,name:'Puncak Pass'}],
    billboards:['PUNCAK','KEBUN TEH','AWAS KABUT!','SPKLU 500 m →','SENYAP ITU KEREN','JAGA JARAK!','CISARUA','NGECAS DULU?'],
    mix:{car:4,angkot:2,box:1,bus:1,truck:1} },
];

export const RACE_MODES = [
  { id:'bebas', emoji:'🏍️', name:'Balap Bebas', desc:'Nyelip santai, kejar skor & combo. Dapat Rp dari jarak + nyelip.' },
  { id:'turnamen', emoji:'🏁', name:'Turnamen 8 Pembalap', desc:'Lawan 7 rival AI. Posisi live 1–8, podium & poin kejuaraan di finis!' },
  { id:'timetrial', emoji:'⏱️', name:'Time Trial + Ghost', desc:'Lawan ghost rekor terbaikmu sendiri di rute ini. Delta waktu live.' },
  { id:'harian', emoji:'🎯', name:'Tantangan Harian', desc:'Satu tantangan baru tiap hari. Selesaikan buat bonus Rp besar.' },
];

export const RIVALS = [
  { name:'Raka Volt', color:'#ef4444', helmet:'#111827', jacket:'#7f1d1d', skill:0.97 },
  { name:'Sinta Kilat', color:'#f59e0b', helmet:'#fff7ed', jacket:'#78350f', skill:0.95 },
  { name:'Bimo Arus', color:'#06b6d4', helmet:'#ecfeff', jacket:'#164e63', skill:0.93 },
  { name:'Dewi Senja', color:'#ec4899', helmet:'#fdf2f8', jacket:'#831843', skill:0.91 },
  { name:'Fajar Gesit', color:'#22c55e', helmet:'#f0fdf4', jacket:'#14532d', skill:0.89 },
  { name:'Nadia Petir', color:'#8b5cf6', helmet:'#ede9fe', jacket:'#4c1d95', skill:0.87 },
  { name:'Galih Tourer', color:'#f97316', helmet:'#fff7ed', jacket:'#7c2d12', skill:0.85 },
];

export const WEATHERS = [
  { id:'acak', emoji:'🎲', name:'Acak', grip:1 },
  { id:'cerah', emoji:'☀️', name:'Cerah', grip:1 },
  { id:'natal', emoji:'🎄', name:'Salju Natal', grip:0.88 },
  { id:'hujan', emoji:'🌧️', name:'Hujan', grip:0.7 },
  { id:'malam', emoji:'🌙', name:'Malam', grip:0.95 },
  { id:'kabut', emoji:'🌫️', name:'Kabut', grip:0.9 },
];

export const UPGRADES = [
  { id:'battery', emoji:'🔋', name:'Baterai', desc:'Kapasitas & efisiensi naik, drain lebih irit tiap level.' },
  { id:'motor', emoji:'⚡', name:'Motor', desc:'Top speed & tarikan naik tiap level.' },
  { id:'tires', emoji:'🛞', name:'Ban', desc:'Grip & kelincahan belok naik, vital pas hujan.' },
  { id:'brake', emoji:'🛑', name:'Rem', desc:'Pengereman makin pakem tiap level.' },
];
export const UPGRADE_COSTS = [0, 75000, 150000, 300000, 500000]; // index = level tujuan-1.. biaya naik ke Lv2..5

export const CUSTOM_COLORS = ['#0b6bff','#c81e2b','#0e7a3d','#f5b301','#7c3aed','#db2777','#0f766e','#111827','#f8fafc','#f97316'];
export const DECALS = [
  { id:'petir', emoji:'⚡', name:'Petir' },
  { id:'bintang', emoji:'⭐', name:'Bintang' },
  { id:'garland', emoji:'🎄', name:'Garland Natal' },
  { id:'api', emoji:'🔥', name:'Api' },
  { id:'hati', emoji:'💙', name:'Hati' },
];
export const HORNS = [
  { id:'klasik', name:'Klasik 📣' },
  { id:'lonceng', name:'Lonceng Natal 🔔' },
  { id:'petir', name:'Petir ⚡' },
];

// ---------- Kategori kendaraan pemain ----------
export const VEHICLE_CATEGORIES = [
  { id:'motor', emoji:'🏍️', name:'Motor', desc:'Motor listrik lincah buat nyelip.' },
  { id:'mobil', emoji:'🚗', name:'Mobil', desc:'Lebar & kuat, tapi nyelip lebih susah.' },
  { id:'sepeda', emoji:'🚲', name:'Sepeda', desc:'Pelan tapi super lincah, pakai stamina.' },
  { id:'santa', emoji:'🎅', name:'Kendaraan Santa', desc:'Kereta luncur melayang di atas macet saat turbo!' },
  { id:'rusa', emoji:'🦌', name:'Rusa', desc:'Rusa kutub lincah, turbo = lompat gallop.' },
];
export const EXTRA_VEHICLES = [
  { id:'citycar', cat:'mobil', name:'Voltara City EV', tag:'Hatchback listrik mungil. Tetap lebih lebar dari motor.', color:'#0b6bff', accent:'#b6ff3c', jacket:'#123a8f', helmet:'#f5f7ff', width:1.9,
    stats:{ top:7, torque:7, agility:4, battery:8, tough:9 } },
  { id:'suv', cat:'mobil', name:'ArusMax SUV X', tag:'SUV listrik gagah. Senggol sekali, lawan yang mikir.', color:'#0f766e', accent:'#99f6e4', jacket:'#134e4a', helmet:'#ecfdf5', width:2.2,
    stats:{ top:8, torque:8, agility:3, battery:9, tough:10 } },
  { id:'pickup', cat:'mobil', name:'GesitWorks Pickup E', tag:'Pickup listrik buat angkut kado Natal sekalian.', color:'#f97316', accent:'#fff7ed', jacket:'#7c2d12', helmet:'#ffedd5', width:2.1,
    stats:{ top:7, torque:9, agility:3, battery:7, tough:10 } },
  { id:'sepedakota', cat:'sepeda', name:'Sepeda Kota Senja', tag:'Kayuh santai, celah sekecil apa pun masuk.', color:'#db2777', accent:'#fce7f3', jacket:'#831843', helmet:'#fff1f2', width:0.55,
    stats:{ top:3, torque:4, agility:10, battery:9, tough:3 } },
  { id:'sepedagunung', cat:'sepeda', name:'Sepeda Gunung Kilat', tag:'Ban tebal, kaki atlet. Stamina badak.', color:'#16a34a', accent:'#dcfce7', jacket:'#14532d', helmet:'#f0fdf4', width:0.6,
    stats:{ top:4, torque:5, agility:9, battery:10, tough:4 } },
  { id:'sepedalipat', cat:'sepeda', name:'Sepeda Lipat MiniVolt', tag:'Kecil-kecil cabai rawit versi kayuh.', color:'#f5b301', accent:'#fff7ed', jacket:'#78350f', helmet:'#111827', width:0.5,
    stats:{ top:3, torque:6, agility:11, battery:7, tough:3 } },
  { id:'sleigh', cat:'santa', name:'Kereta Luncur Santa', tag:'Meluncur rendah di atas aspal. Turbo = melayang di atas macet!', color:'#c81e2b', accent:'#f5b301', jacket:'#7f1220', helmet:'#ffffff', width:1.5,
    stats:{ top:8, torque:8, agility:7, battery:8, tough:7 } },
  { id:'sleigh-turbo', cat:'santa', name:'Sleigh Turbo Kutub', tag:'Versi sport dari bengkel Kutub Utara. Loncengnya nyaring.', color:'#0e7a3d', accent:'#ffd32a', jacket:'#7f1220', helmet:'#ffffff', width:1.4,
    stats:{ top:10, torque:9, agility:6, battery:6, tough:6 } },
  { id:'rusa-rudolph', cat:'rusa', name:'Rusa Hidung Merah', tag:'Hidung menyala, tanduk megah. Turbo = lompat gallop!', color:'#92400e', accent:'#ef4444', jacket:'#7f1220', helmet:'#ffffff', width:0.9,
    stats:{ top:7, torque:8, agility:9, battery:8, tough:6 } },
  { id:'rusa-salju', cat:'rusa', name:'Rusa Salju Arktik', tag:'Bulu putih bersih, lari senyap di atas salju.', color:'#e2e8f0', accent:'#38bdf8', jacket:'#0b1f4a', helmet:'#ffffff', width:0.9,
    stats:{ top:8, torque:7, agility:10, battery:7, tough:5 } },
];
export const ALL_VEHICLES = [
  ...VEHICLES.map((v) => ({ ...v, cat: 'motor', width: 1 })),
  ...EXTRA_VEHICLES,
];
export const ENERGY_LABEL = { motor: 'BATERAI', mobil: 'BATERAI', sepeda: 'STAMINA', santa: 'SIHIR NATAL', rusa: 'ENERGI RUSA' };
