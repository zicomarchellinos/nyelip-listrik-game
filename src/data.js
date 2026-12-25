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
