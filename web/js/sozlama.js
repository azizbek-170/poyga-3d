// ───────────── SOZLAMALAR ─────────────
// O'yinni o'zgartirmoqchi bo'lsangiz, shu fayldan boshlang.

export const SOZLAMA = {
  aylanalar: 3,
  yolEni: 9,                    // yo'l o'rtasidan chetigacha, metr
  chegara: 19,                  // yo'l o'rtasidan to'siqqacha, metr
  nitroSarfi: 30,               // foiz/soniya
  nitroKuchi: 1.3,              // eng katta tezlik necha barobar oshadi
  tortishish: 18,               // og'irlik kuchi: kichik son = sakraganda uzoqroq uchadi
  musiqa: .55,                  // musiqa balandligi (0 — o'chiq)
};

// tezlik — eng katta tezlik (metr/soniya), kuch — tezlanish, burilish — radian/soniya, ushlash — yo'lga yopishish
export const MASHINALAR = [
  { nom: 'BO\'RON',  tur: 'sport',   rang: '#e23b2e', tezlik: 64, kuch: 17, burilish: 1.45, ushlash: 5.5, izoh: 'eng tez, lekin burilishi og\'irroq' },
  { nom: 'YO\'LBARS', tur: 'klassik', rang: '#ff9a1f', tezlik: 61, kuch: 20, burilish: 1.6, ushlash: 6.2, izoh: 'hamma tomoni teng' },
  { nom: 'CHAQMOQ',  tur: 'jip',     rang: '#2f8fe0', tezlik: 58, kuch: 25, burilish: 1.8, ushlash: 7.2, izoh: 'tez joyidan uzadi, oson buriladi' },
];
// Blender modelining o'lchamlari: g'ildirak radiusi, markazdan yonga (iz) va oldinga-orqaga (oq), metr
export const OLCHOV = {
  sport: { gildirak: .41, iz: .93, oq: [-1.45, 1.42] },
  klassik: { gildirak: .42, iz: .9, oq: [-1.48, 1.45] },
  jip: { gildirak: .52, iz: .95, oq: [-1.35, 1.35] },
};
export const RAQIB_RANGLARI = ['#8a5bd6', '#35b36b', '#f0f0f0'];

// Raqiblar tezligi: 1 = to'liq kuch
export const DARAJALAR = [
  { nom: 'OSON', kuch: .84, ochko: 1 },
  { nom: 'O\'RTA', kuch: .92, ochko: 1.5 },
  { nom: 'QIYIN', kuch: 1, ochko: 2 },
];
export const OCHKO = [100, 60, 30, 10];    // 1-, 2-, 3-, 4-o'rin

// nuqtalar — trassa shakli [x, z]. Birinchi nuqta start chizig'i, mashinalar −z tomonga yuradi.
// tepalik — yo'lning balandligi, tog' — atrofdagi yerning balandligi, sirpanish — kichik son = sirpanchiq
export const TRASSALAR = [
  { nom: 'SHAHAR', tur: 'shahar', osmon: '#f4a07a', yer: ['#5f7a55', '#6d8a5e'], yol: '#4a4a55', chet: ['#e23b2e', '#f5f5f5'],
    tepalik: 0, tog: 0, sirpanish: 1, yorug: 1,
    zenit: '#4a5a9a', quyosh: [-.75, .34, -.55], nur: '#ffc08a',
    nuqtalar: [[0,40],[0,-90],[0,-210],[50,-290],[150,-300],[220,-240],[230,-140],[290,-70],[390,-50],[440,30],[410,130],[310,160],[220,130],[150,170],[130,260],[60,290],[8,240],[0,150]] },
  { nom: 'CHO\'L', tur: 'chol', osmon: '#8fd0ea', yer: ['#e0b56a', '#d09a50'], yol: '#6e5a4c', chet: ['#f5f5f5', '#c8642e'],
    tepalik: 6, tog: 26, sirpanish: .85, yorug: 1.15,
    zenit: '#2f7fc8', quyosh: [-.5, .8, .4], nur: '#fff0d0',
    nuqtalar: [[0,40],[0,-120],[-30,-260],[-120,-340],[-240,-320],[-300,-220],[-270,-110],[-330,-10],[-440,40],[-460,150],[-370,220],[-260,190],[-170,230],[-110,310],[-30,290],[0,190]] },
  { nom: 'QORLI TOG\'', tur: 'qor', osmon: '#a9bfe0', yer: ['#eef4fa', '#cddbe8'], yol: '#5c6675', chet: ['#2f6fd0', '#f5f5f5'],
    tepalik: 12, tog: 95, sirpanish: .6, yorug: .95,
    zenit: '#5f86c4', quyosh: [.6, .42, .5], nur: '#ffe8d4',
    nuqtalar: [[0,40],[0,-100],[50,-210],[160,-230],[220,-150],[190,-50],[240,40],[340,20],[400,-80],[500,-90],[550,10],[510,130],[400,190],[290,170],[190,220],[100,290],[20,250],[0,150]] },
];

// Film uslublari (N tugmasi). Raqam uslub.js dagi shader bilan bog'langan.
export const USLUBLAR = [{ nom: 'TABIIY' }, { nom: 'KINO' }, { nom: 'ANIME' }, { nom: 'ESKI KINO' }, { nom: 'TERMO' }, { nom: 'CHIZMA' }, { nom: 'PIKSEL' }];
