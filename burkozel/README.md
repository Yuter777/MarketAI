# Burkozyol (Буркозёл) — Android uchun karta o'yini

Bura va Kozyol aralashmasi bo'lgan klassik MDH karta o'yini. Offlayn ishlaydi, kompyuterga (AI) qarshi o'ynaladi, reklama yo'q.
Karta rasmlari — siz bergan **"Public Domain and CC0 Playing Cards"** to'plami (CC0 1.0, tijoriy foydalanish ham mumkin;
`public/cards/LICENSE-CC0.txt`), WebP'ga kichraytirilgan. Avatarlar, ikonka, ovozlar (WebAudio sintezi) va qolgan dizayn original. Joylashuv va boshqaruv `BURKOZEL_QOSHIMCHA_2` talablariga ko'ra qilingan, lekin tashqi ko'rinish ataylab boshqa ilovaga
o'xshatilmagan (Google Play "impersonation" qoidasi). Shrift: Nunito (SIL Open Font License), ilova ichiga joylangan.

- 2, 3, 4 o'yinchi va 2×2 (juftlik juftlikka qarshi)
- 3 ta AI darajasi: Oson, O'rta, Qiyin (Monte-Carlo, Web Worker'da)
- 3 til: o'zbek, rus, ingliz (telefon tiliga qarab o'zi tanlanadi)
- Kombinatsiyalar: Bura, Moskva, Molodka, 4 konca
- Sozlamalar: kozirni yashirish, qorong'ida o'yin, qayta tarqatish va boshqalar
- **Portret (vertikal) ekran**: stol, avatarlar, vzyatka ustunlari, info panel va pastda ramkali qo'l
- Boshqaruv (durak uslubi): kartani bosing — u ko'tariladi (bitta bosish = bitta karta; yurishda shu mastdagi kartalarni
  qo'shish mumkin, boshqa mastlar xiralashadi). Qo'l ustida aniq tugma chiqadi: **Yurish / Urish / Tashlash / BURA!**;
  yoki kartani yuqoriga **sudrab stolga tashlang** (sudralayotgan karta kattalashadi), yoki stol markazini bosing.
  Tanlov to'liq bo'lmasa, tugma o'rnida "2 ta karta tanlang · 1/2" kabi yo'l-yo'riq turadi.
- Avtomatik tanlash: Bura (yoki boshqa kombinatsiya) chiqsa — butun qo'l tanlanadi; yurishda hamma karta kozir bo'lsa — hammasi;
  2+ karta bilan javob berishda — uradigan eng arzon to'plam (urolmasa — tashlash uchun eng arzon kartalar). Xohlasangiz o'zgartirasiz.
- Pastda ramkasiz katta kartalar yelpig'ichi; koloda va ostidagi kozir karta doim chap chetda, sizning vzyatkalaringiz o'ng chetda
- Yumshoq, past ovozlar: karta qo'yilganda yengil "tuk", vzyatkada shishasimon "tink", g'alabada marimba ohangi
- Raund oxirida natijalar jadvali: har bir o'yinchining ochkosi (sanab chiqadi, 120 dan chiziq), vzyatkalar soni, jarima va
  jami; o'yin oxirida yakuniy jadval (o'rinlar, yutilgan raundlar, chiqib ketganlar)
- Bosh ekran — stol ustidagi sozlamalar paneli (◀ qiymat ▶), "i" (ilova haqida, statistika), "?" (qoidalar)
- AI "gapiradi" (20 ta ibora × 3 til), kombinatsiya banneri, tarqatish va kozir ochilish animatsiyasi,
  raund oxirida "+N" jarima raqamlari, birinchi o'yinda qisqa ko'rsatma
- O'yin avtomatik saqlanadi: ilova yopilsa ham keyin davom ettirish mumkin
- Android "Orqaga" tugmasi: o'yinda "Chiqasizmi?" dialogi chiqadi

## Texnologiyalar

React 18 + TypeScript (strict) + Vite, Tailwind CSS, Zustand, Framer Motion, Vitest, Capacitor 8.

> **Nega Capacitor 6 emas, 8?** Capacitor 6 faqat Android 14 (API 34) ni nishonga oladi. Google Play esa
> yangi ilovalardan API 35+ ni talab qiladi. Capacitor 8 `targetSdk 36` beradi, shuning uchun Play Console uni qabul qiladi.

## Ishga tushirish (brauzerda)

```bash
cd burkozel
npm install
npm run dev        # http://localhost:5173 — telefonni gorizontal holatda tuting
npm test           # Vitest: 53 test (engine, AI, 1000 ta partiya simulyatsiyasi)
npm run typecheck
```

Brauzerda avtomatik to'liq partiya (Playwright kerak): `npm run build && npx vite preview --port 4173`, keyin
`node scripts/e2e-playthrough.cjs http://localhost:4173 ./shots 4 medium uz 360x800`
(oxirgi argument — ekran o'lchami; 360×800, 393×852, 412×915, 768×1024 da sinalgan).

## APK yig'ish

### Kerakli dasturlar

| Dastur | Versiya | Izoh |
|---|---|---|
| Node.js | 20.19+ (22 tavsiya) | |
| **JDK** | **21** | Capacitor 8 / Android Gradle Plugin 8.13 shuni talab qiladi (JDK 17 yetmaydi) |
| Android SDK | Platform 36, Build-Tools 36 | Android Studio orqali o'rnatish eng oson yo'l |

`ANDROID_HOME` o'zgaruvchisini o'rnating (yoki `android/local.properties` faylida `sdk.dir=...` deb yozing).

### Debug APK

```bash
cd burkozel
npm run apk:debug
# natija: android/app/build/outputs/apk/debug/app-debug.apk
```

Bu `npm run build` → `npx cap sync android` → `cd android && ./gradlew assembleDebug` ketma-ketligini bajaradi.
GitHub'ga push qilinganda ham `.github/workflows/burkozel-android.yml` APK'ni yig'adi: Actions → "Burkozyol Android" → Artifacts.

### Release (Play Market uchun AAB)

1. Imzo kalitini **bir marta** yarating va uni xavfsiz joyda saqlang (yo'qotsangiz ilovani yangilay olmaysiz):
   ```bash
   keytool -genkeypair -v -keystore burkozel-release.jks -alias burkozel -keyalg RSA -keysize 2048 -validity 10000
   ```
2. `burkozel/android/keystore.properties` faylini yarating (u `.gitignore`da — gitga tushmaydi, parol kodga yozilmaydi):
   ```properties
   storeFile=/to'liq/yo'l/burkozel-release.jks
   storePassword=...
   keyAlias=burkozel
   keyPassword=...
   ```
3. Yig'ing:
   ```bash
   npm run aab:release   # android/app/build/outputs/bundle/release/app-release.aab — Play Console'ga shu yuklanadi
   npm run apk:release   # android/app/build/outputs/apk/release/app-release.apk — to'g'ridan-to'g'ri o'rnatish uchun
   ```
4. Har yangi versiyada `android/app/build.gradle` ichida `versionCode` ni +1 qiling va `versionName` ni yangilang.

Ilova ma'lumotlari: `applicationId uz.yuter.burkozel`, `versionName 1.0.0`, `minSdk 24`, `targetSdk 36`,
`screenOrientation="portrait"`, status bar shaffof (notch/safe-area hisobga olinadi), hech qanday ruxsat (permission)
so'ramaydi, internet ishlatmaydi.
Ikonka va splash `assets/src/*.svg` dan yaratiladi: `npm run assets`.

## O'yin qoidalari (qisqa)

- 36 karta. Kuchi: 6 < 7 < 8 < 9 < V < D < K < **10** < T. Har qanday kozir har qanday oddiy kartani uradi.
- Ochkolar: T=11, 10=10, K=4, D=3, V=2, 9–6=0. Jami 120.
- Har kimga 4 tadan karta. Keyingi karta kozirni belgilaydi va koloda ostiga qo'yiladi — **u eng oxirida olinadi, har raundda kozir yangidan aniqlanadi**.
- Yuruvchi bir mastdagi 1–4 kartani yuradi. Keyingi o'yinchi aynan shuncha karta qo'yadi: yo hammasini uradi, yo yopiq tashlaydi.
  3–4 kishida stol ustidagi eng kuchli to'plamni urish kerak. Oxirgi urgan vzyatkani oladi, hech kim urmasa — yuruvchi.
- Vzyatkadan keyin, uni olgandan boshlab, hamma qo'lini 4 tagacha to'ldiradi.
- Kombinatsiyalar (navbatdan tashqari 4 kartani birga yurish): Bura (4 kozir) > Moskva (3 tuz, biri kozir) > Molodka (bir oddiy mastdan 4 karta) > 4 konca.
- Raund oxirida jarima o'yinchilar soniga qarab (jami 120 ochko):

  | O'yinchilar | 0 jarima | 2 | 4 | 6 |
  |---|---|---|---|---|
  | 2 va 2×2 | 60+ | 40–59 | 1–39 | 0 ochko |
  | 3 | 40+ | 30–39 | 1–29 | 0 ochko |
  | 4 | 30+ | 20–29 | 1–19 | 0 ochko |

  Kimdir chiqib ketsa, qolganlar soniga mos jadval ishlaydi (4 → 3 → 2).
- 12 jarimaga yetgan chiqib ketadi; oxirgi qolgan — g'olib.

## TAXMIN ro'yxati

Qoidalar o'yinchilar orasida farq qiladi. Quyidagilar men tanlagan variantlar (kodda `TAXMIN` deb belgilangan):

1. **Kozir "oxirida o'zgaradi"** deganingizni shunday tushundim: kozir karta koloda ostida turadi va eng oxirida olinadi, har yangi raundda kozir qaytadan aniqlanadi.
2. Birinchi raundda birinchi yuruvchi tasodifiy. Keyingi raundlarda navbat o'yinda qolgan keyingi o'yinchiga o'tadi (soat strelkasi bo'yicha: siz → chap → yuqori → o'ng).
3. To'ldirish: kolodada hammaga yetarli karta bo'lsa, vzyatkani olgandan boshlab har kim navbat bilan 4 tagacha oladi. Yetmasa — bittadan aylanib tarqatiladi. Kozir karta eng oxirgisi.
4. Bir yurishda eng ko'pi bilan o'yinchilardagi eng kam karta sonicha karta yurish mumkin (amalda qo'llar doim teng bo'ladi).
5. Kombinatsiya faqat hamma o'yinchida 4 tadan karta bo'lganda e'lon qilinadi; butun qo'l (4 karta) ochiq yuriladi va oddiy qoida bilan uriladi (har bir karta alohida).
6. Moskva: 3 ta tuz, ulardan biri kozir tuz (4 ta tuz ham Moskva hisoblanadi). "4 konca" — 4 ta 10 yoki tuz, sozlamada yoqiladi (standart holatda o'chiq).
7. Kombinatsiyalar ustuvorligi: Bura > Moskva > Molodka > 4 konca. Teng bo'lsa — navbatda birinchi turgan oladi.
8. Maxsus "Bura raundni yutadi": Bura bilan yurib vzyatkani olgan raundni yutadi. Qolganlar shu paytgacha to'plagan ochkolariga qarab jarima oladi.
9. Jarima jadvali (2/3/4 o'yinchi) foydalanuvchi aytgani bo'yicha; "tuxum" (keyingi raund ×2) qoidasi yo'q — 60:60 da ikkalasi ham 0 oladi.
10. Chegaraga yetgan har bir o'yinchi raund g'olibi hisoblanadi (statistika va kubok uchun).
11. 0 ochko → 6 jarima, hatto o'yinchi 0 ochkoli vzyatka olgan bo'lsa ham. Kimdir chiqib ketgach, jadval qolganlar soniga qarab olinadi.
12. Qorong'ida o'yin: faqat inson tanlaydi (AI hech qachon tanlamaydi). Qorong'ida faqat 1 karta bilan yuriladi. Javobda tanlangan kartalar urolsa — uradi, urolmasa — tashlanadi. Bunday o'yinchi kombinatsiya e'lon qilmaydi va qayta tarqatish so'ramaydi. Yutqazsa jarimasi ×2, yutsa raqiblariga ×2.
13. Qayta tarqatish: tarqatilgan 4 kartasi jami 0 ochko bo'lgan o'yinchi so'rashi mumkin; bir raundda ko'pi bilan 3 marta. O'rta va Qiyin AI har doim so'raydi.
14. Yopiq tashlangan kartalarni hech kim ko'rmaydi (vzyatkani olgan ham). AI ularni bilmaydi.
15. "Kozirni yashirish" yoqilgan bo'lsa, kozir kartani faqat uni olgan o'yinchi ko'radi.
16. 3–4 kishilik o'yinda siz chiqib ketsangiz, bu mag'lubiyat deb hisoblanadi. AI'lar o'yinni tugatishini kuzatishingiz yoki yangi o'yin boshlashingiz mumkin.
17. 2×2: sheriklar qarama-qarshi o'tiradi, ochkolar va jarimalar juftlikka umumiy. Juftlik 12 ga yetsa, o'yin tugaydi.
18. Chiqish chegarasi 12 jarima, o'zgarmaydi.
19. Stolni bosib javob berishda: tanlangan kartalar ura olsa, ular albatta **uradi** (urishi mumkin bo'lgan kartani yopiq tashlab bo'lmaydi) — prompt'dagi boshqaruv shunday.
20. Ko'rsatma oynasi ochiq turganda va raund boshida "Ekranga teging…" kutilganda o'yin to'xtab turadi.
21. Kombinatsiya taklif qilinganda butun qo'l avtomatik tanlanadi: stolni bosish — e'lon qilish, "O'tkazish" — rad etish.

## Tuzilma

```
burkozel/
  src/
    engine/            # sof TypeScript, React'ga bog'liq emas
      types.ts         # Card, Suit, Rank, GameState, Move, RuleSettings
      deck.ts          # 36 talik koloda, seed bilan aralashtirish (mulberry32)
      rules.ts         # urish (to'liq perebor bilan juftlash), yurish to'g'riligi
      combos.ts        # Bura, Moskva, Molodka, 4 konca, ustuvorlik
      scoring.ts       # raund ochkolari va jarima ballari
      game.ts          # holat mashinasi: applyMove(state, move) -> state (sof)
      view.ts          # o'yinchi nimani biladi + Monte-Carlo uchun determinizatsiya
      ai/              # easy.ts, medium.ts, hard.ts, worker.ts
    store/             # Zustand: o'yin, sozlamalar, statistika, AI ishga tushirish
    ui/
      components/      # Card (CC0 karta rasmlari), Avatar, Modal/tugmalar, Icon
      game/            # portret stol: Hand, TrickView, SeatView, InfoPanel, DeckView, Overlays, Dialogs
      layout.ts        # ekran o'lchamiga qarab hamma joylashuvni hisoblaydi
      screens/         # Home (sozlamalar paneli), Rules, Game
    i18n/              # uz, ru, en
  tests/               # Vitest
  android/             # Capacitor Android loyihasi
  public/cards/        # 36 ta karta + 2 orqa tomon (WebP, CC0); fayl nomi = engine karta raqami
  assets/              # ikonka/splash (CC0 kartalardan generatsiya qilinadi: npm run assets)
  scripts/             # brauzerda o'ynash testi, ikonka generatsiyasi
```

## AI

- **Oson** — qoidaga to'liq mos, lekin tasodifiy yurishlar.
- **O'rta** — evristika. Ochkoli kartalarni asraydi, arzon vzyatkaga kozir sarflamaydi, qimmat vzyatkani uradi,
  tashlashda arzon kartalarni beradi, sherik olayotgan vzyatkaga ochko "suradi" va kombinatsiyani har doim e'lon qiladi.
- **Qiyin** — chiqqan kartalarni hisoblaydi va Monte-Carlo simulyatsiya qiladi. Yashirin kartalar ko'rinmaganlardan
  tasodifiy taqsimlanadi va har bir mumkin yurish raund oxirigacha o'ynab chiqiladi. Web Worker'da ishlaydi, har yurishga ~750 ms.
  O'z sinovimda Qiyin O'rtani 75% (45/60), Osonni 100% yutdi.
- AI hech qachon raqib kartalarini ko'rmaydi. Testda tekshirilgan: yashirin kartalar almashtirilsa ham AI'ning yurishi o'zgarmaydi.
