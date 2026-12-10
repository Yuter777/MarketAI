/**
 * BURA PROMO — barcha matnlar, vaqtlar va sozlamalar shu faylda.
 *
 * - Vaqtlar soniyada.
 * - Matnda [kvadrat qavs] ichidagi so'z ajratib ko'rsatiladi
 *   (oq panelda — qizil, stol ustida — sariq).
 * - O'zgartirgach: Studio o'zi yangilanadi; videoni qayta olish uchun `npm run render`.
 */

/** Video formati: Instagram Reels (9:16). */
export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

/**
 * Sahnalar: boshlanish va tugash vaqti (soniya). Ketma-ket bo'lishi shart:
 * har bir sahna oldingisi tugagan joydan boshlanadi. Video uzunligi = oxirgi sahnaning `end`i.
 */
export const SCENES = {
  hook: { start: 0, end: 3 }, // 1. Kartalar sochilib tushadi + savol
  deal: { start: 3, end: 7 }, // 2. Tarqatish, kozir ochiladi
  play: { start: 7, end: 13 }, // 3. O'yin: urish, ochko sanagichi
  bura: { start: 13, end: 17 }, // 4. "BURA!" portlashi
  benefits: { start: 17, end: 21 }, // 5. Afzalliklar
  cta: { start: 21, end: 25 }, // 6. Ikonka, tugma, username
} as const;

/** Sahnalar orasidagi silliq o'tish (soniya). Keyingi sahna o'z vaqtida boshlanadi, oldingisi shu vaqt ichida eriydi. */
export const TRANSITION_SECONDS = 0.4;

/** Ekrandagi barcha yozuvlar. */
export const TEXTS = {
  hook: "[Bura] o'ynashni bilasizmi? 😏",
  deal: "Eng sevimli karta o'yini — endi [telefoningizda]",
  dealTrumpLabel: 'Kozir',
  play: {
    caption: "Ur, ol va [ochko] to'pla!", // bo'sh qoldirilsa ("") chiqmaydi
    scoreLabel: 'ochko',
    opponentName: 'Aziz',
  },
  bura: {
    title: 'BURA!',
    subtitle: "4 ta [kozir] qo'lingizda!",
  },
  benefits: [
    { icon: '✅', text: 'Bepul' },
    { icon: '✅', text: 'Internetsiz' },
    { icon: '✅', text: "Kompyuterga qarshi o'yna" },
  ],
  cta: {
    appName: 'Bura',
    tagline: "Karta o'yini",
    button: 'Play Marketda yuklab oling',
    username: 'USERNAME', // Instagram nomingiz, @ belgisisiz
  },
} as const;

/**
 * Sahna ichidagi lahzalar: sahna boshidan necha soniya keyin.
 * (Masalan `hook.textIn: 0.4` — matn sahna boshlangach 0,4 soniyada chiqadi.)
 */
export const BEATS = {
  hook: { textIn: 0.4 },
  deal: { dealFrom: 0.3, dealGap: 0.17, trumpAt: 1.75, revealAt: 1.95, textIn: 0.9 },
  play: {
    captionIn: 0.15,
    // har bir yurish: raqib yuradi (lead), siz urasiz (beat), kartalar olinadi (take)
    tricks: [
      { lead: 0.35, beat: 1.3, take: 2.35 },
      { lead: 3.0, beat: 3.75, take: 4.7 },
    ],
  },
  bura: { dealFrom: 0.05, flipFrom: 0.55, boomAt: 1.65, subtitleIn: 2.25 },
  benefits: { firstIn: 0.35, gap: 0.8 },
  cta: { iconIn: 0.05, nameIn: 0.35, buttonIn: 0.75, usernameIn: 1.15 },
} as const;

/**
 * Videodagi kartalar (o'yindagi kartalarning o'zi).
 * Yozilishi: qiymat + mast — 6 7 8 9 J Q K 10 A va ♠ ♣ ♦ ♥.
 * Ochkolar o'yindagidek hisoblanadi: A=11, 10=10, K=4, Q=3, J=2.
 */
export const CARDS = {
  /** 1-sahnada sochiladigan kartalar ("back" — orqasi bilan). */
  hook: ['A♥', 'back', 'A♠', '10♦', 'K♣', 'back', 'Q♥', 'A♦', 'J♠', '10♥', 'back', 'K♠', 'A♣', '10♣', 'Q♦'],
  /** Kozir (koloda tagida ochiladi). */
  trump: '9♥',
  /** Sizning qo'lingiz (2–3-sahna). */
  hand: ['A♠', '10♥', 'K♣', '7♦'],
  /** 3-sahnadagi yurishlar: raqib kartasi va siz uradigan karta (qo'lingizda bo'lishi kerak). */
  tricks: [
    { opponent: 'K♠', you: 'A♠', label: 'Urdi!' },
    { opponent: '10♦', you: '10♥', label: 'Kozir!' },
  ],
  /** 4-sahna: to'rtta kozir — BURA. */
  bura: ['Q♥', 'A♥', '10♥', 'K♥'],
} as const;

/**
 * Karta ovozlari (ixtiyoriy). Fayllarni `public/sfx/` papkasiga qo'ying — bor fayllar o'zi qo'shiladi,
 * yo'qlari o'tkazib yuboriladi. Musiqa yo'q (uni Instagram'da qo'shasiz).
 * `at` — sahna boshidan soniya.
 */
export const SFX = {
  enabled: true,
  volume: 0.8,
  cues: [
    { file: 'sfx/scatter.mp3', scene: 'hook', at: 0 },
    { file: 'sfx/pop.mp3', scene: 'hook', at: 0.4 },
    { file: 'sfx/deal.mp3', scene: 'deal', at: 0.3 },
    { file: 'sfx/flip.mp3', scene: 'deal', at: 1.75 },
    { file: 'sfx/card.mp3', scene: 'play', at: 0.4 },
    { file: 'sfx/hit.mp3', scene: 'play', at: 1.7 },
    { file: 'sfx/coins.mp3', scene: 'play', at: 2.6 },
    { file: 'sfx/card.mp3', scene: 'play', at: 3.05 },
    { file: 'sfx/hit.mp3', scene: 'play', at: 4.1 },
    { file: 'sfx/coins.mp3', scene: 'play', at: 4.95 },
    { file: 'sfx/flip.mp3', scene: 'bura', at: 0.55 },
    { file: 'sfx/boom.mp3', scene: 'bura', at: 1.65 },
    { file: 'sfx/pop.mp3', scene: 'benefits', at: 0.35 },
    { file: 'sfx/pop.mp3', scene: 'benefits', at: 1.15 },
    { file: 'sfx/pop.mp3', scene: 'benefits', at: 1.95 },
    { file: 'sfx/whoosh.mp3', scene: 'cta', at: 0.05 },
  ] as { file: string; scene: keyof typeof SCENES; at: number; volume?: number }[],
};

/** Studio'da yordamchi: true bo'lsa Instagram tugmalari tushadigan joylar qizil bo'lib ko'rinadi (renderda false qoldiring). */
export const DEBUG = {
  showSafeZones: false,
};
