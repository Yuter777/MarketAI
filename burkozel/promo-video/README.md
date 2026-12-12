# Bura — Instagram Reels promo video

Remotion (React + TypeScript) bilan yasalgan 25 soniyalik video: 1080×1920 (9:16), 30 fps.
Kartalar, ikonka, fon teksturasi, avatarlar va Rubik shrifti o'yinning o'zidan olingan.

## Ishga tushirish

Node.js 18 yoki undan yangi versiya kerak.

```bash
cd burkozel/promo-video
npm install
```

**Ko'rish va tahrirlash (Remotion Studio):**

```bash
npm run studio
```

Brauzerda http://localhost:3000 ochiladi. `src/config.ts`ni o'zgartirib saqlasangiz, video darhol yangilanadi.

**Videoni render qilish:**

```bash
npm run render
```

Natija: `out/bura-promo.mp4`. Bu `npx remotion render BuraPromo out/bura-promo.mp4` buyrug'i bilan bir xil.

**Bitta kadrni rasm qilib olish** (masalan, Reels muqovasi uchun):

```bash
npx remotion still BuraPromo out/muqova.png --frame=420
```

## Matn va vaqtlarni o'zgartirish

Hammasi bitta faylda: `src/config.ts`.

- `TEXTS` — ekrandagi barcha yozuvlar. `[kvadrat qavs]` ichidagi so'z rang bilan ajratiladi.
- `TEXTS.cta.username` — Instagram nomingiz. **Hozir u `USERNAME`, uni albatta o'zingiznikiga almashtiring.**
- `SCENES` — har bir sahnaning boshlanish va tugash soniyasi. Sahnalar ketma-ket bo'lishi kerak. Video uzunligi oxirgi sahna tugagan vaqtga teng.
- `BEATS` — sahna ichidagi lahzalar: kozir qachon ochiladi, «BURA!» qachon portlaydi va hokazo.
- `CARDS` — qaysi kartalar ko'rinadi. Masalan: `'A♠'`, `'10♥'`, `'K♣'`, `'7♦'`.
- `TRANSITION_SECONDS` — sahnalar orasidagi o'tish davomiyligi.
- `DEBUG.showSafeZones: true` — Instagram tugmalari tushadigan yuqori va pastki 250px'ni ko'rsatadi. Render qilishdan oldin `false` qiling.

Afzalliklar ro'yxatiga yangi qator qo'shsangiz yoki birini olib tashlasangiz, ekran o'zi moslashadi.

## Ovozlar

`public/sfx/` papkasiga `.mp3` fayllar qo'ysangiz, ular videoga qo'shiladi. Qaysi nomlar kerakligi `public/sfx/README.md` faylida yozilgan. Fayl bo'lmasa, video ovozsiz chiqadi.

## Emoji

😏 va ✅ belgilari `public/emoji/` papkasida rasm sifatida saqlangan (Noto Color Emoji, OFL litsenziyasi). Shuning uchun ular har qanday kompyuterda bir xil ko'rinadi. Boshqa emoji yozsangiz, kompyuteringizdagi emoji shrifti ishlatiladi.

## O'yin rasmlari yangilansa

```bash
npm run sync-assets
```

Bu buyruq kartalar, ikonka, tekstura va avatarlarni o'yin papkasidan (`burkozel/`) qaytadan nusxalaydi.

## Fayllar

- `src/config.ts` — matnlar, vaqtlar, kartalar, ovozlar.
- `src/scenes/` — 6 ta sahna: Hook, Deal, Play, Bura, Benefits, Cta.
- `src/components/` — karta (aylanish bilan), stol, avatar, konfetti, matn animatsiyasi.
- `src/theme.ts` — o'yinning ranglari va shrifti.
- `src/Promo.tsx` — sahnalarni o'tishlar bilan birlashtiradi.
