# Bura (Бура) — karta o'yini: Android, iPhone va veb-sayt

Bura / Burkozyol — klassik MDH karta o'yini. Kompyuterga (AI) qarshi internetsiz yoki **onlayn odamlar bilan** o'ynaladi;
reklama ham, pul ham yo'q (tangalar bepul). Paket: `uz.yuter.bura`.

- **Android:** APK / AAB (`android/`, pastda «APK yig'ish»)
- **iPhone:** Capacitor iOS (`ios/`), GitHub Actions'da yig'iladi va simulyatorda sinaladi —
  o'rnatish: [IPHONE-ORNATISH.md](IPHONE-ORNATISH.md)
- **Veb-sayt:** Vue 3 + Tailwind (`web/`) — **https://bura-karta.vercel.app**

Litsenziyalar: karta rasmlari — **"Public Domain and CC0 Playing Cards"** (CC0 1.0, `public/cards/LICENSE-CC0.txt`);
avatarlar — **"Avataaars" by Pablo Stanley** (shaxsiy va tijoriy foydalanish uchun bepul, DiceBear orqali, `public/avatars/LICENSE.txt`); shriftlar — Nunito va sarlavhalar uchun Rubik (ikkalasi ham OFL).
Ovozlar (WebAudio sintezi) va qolgan dizayn original; tashqi ko'rinish boshqa ilovaga o'xshatilmagan (Google Play "impersonation" qoidasi).

- **Bosh menyu**: profil (avatar, daraja, tangalar), **KOMPYUTER BILAN** (sariq) va **ONLAYN** (yashil), Profil / Missiyalar / Sozlamalar / Qoidalar
- **O'yin yaratish** (durak uslubida): o'yinchilar 2 / 3 / 4 / 2×2, raqiblar Oson / O'rta / Qiyin, tezlik ▶ / ▶▶,
  rejim plitkalari: **Kozir almashadi**, Bura — g'alaba, Qayta tarqatish
- **Profil**: ism, 24 ta avatar (8 tasi ochiq, qolganlari darajaga qarab ochiladi), daraja va tajriba (XP), tangalar,
  **missiyalar** (bosqichma-bosqich: o'yin/raund yutish, Bura, kombinatsiya, vzyatka, qiyin raqib, 2×2, 80+ ochko) va sovg'alar,
  har yangi darajada +50 tanga
- **Bulutga saqlash** (Google Play Games — Saved Games): boshqa telefonda shu Google akkaunt bilan kirilganda profil,
  missiyalar, statistika va tugallanmagan o'yin davom etadi (sozlash quyida)
- **Kozir almashishi** (rejim, standart yoqilgan): kozir karta ostida yana bitta yopiq karta yotadi; u eng oxirida olinadi,
  ochiladi va uning guli yangi kozir bo'ladi ("KOZIR ALMASHDI" banneri, karta koloda joyida ochiq turadi)
- Yagona kombinatsiya — **Bura** (qo'ldagi 4 kartaning hammasi kozir), doim yoqilgan. **Bura chiqsa 4 karta o'zi tanlanadi**
- **Stol (karta zali uslubi):** tekis ko'k mato; tepada boshqa o'yinchilarning kvadrat avatarlari (ichida ismi, burchagida
  jarimasi, tagida qo'lidagi kartalar yelpig'ichi, yonida olgan vzyatkalari); yurish navbati kimda bo'lsa avatari yashil
  ramkada; avatar ustida qisqa so'zlar («Urdi», «Tashladi», «Oldi», «Pas»). Koloda chap chetda (soni ustida), o'zingiz olgan
  kartalar o'ng chetda. Pastda oq panel: chapda harakat tugmasi («Yurish», «Urish», «Tashlash», «BURA!»), o'rtada o'z
  avataringiz, o'ngda jarima va ochko.
- Boshqaruv: kartani bosing (yurishda shu guldagi kartalar **birga** tanlanadi), keyin panel tugmasini bosing yoki kartani
  **stolga sudrang** — tanlangan kartalar **hammasi birga** chiqadi. Javobda **ura oladigan kartalar ko'tarilib, orqasida
  yengil yorug'** bo'ladi. O'yin o'zi variant taklif qilmaydi
- **Raund oxiri:** har o'yinchining o'z yonida qo'shilgan jarima («+2» yoki yashil «0») va olgan ochkosi ko'rinadi, keyingi
  raund o'zi boshlanadi (ekranga teginish shart emas). **O'yin oxiri:** har kimning yonida o'rni (1-o'rin, 2-o'rin…).
- Qo'l doim chapdan saralangan, bir xil gullilar bir qatorda (gullar orasida bo'shliq)
- Portret ekran, CC0 kartalar, ko'k mato stol, koloda va kozir chap chetda, AI avatarlar va "gapirish", raund/o'yin natijalari jadvali
- O'yin avtomatik saqlanadi; Android "Orqaga" tugmasi o'yinda "Chiqasizmi?" dialogini chiqaradi

## Texnologiyalar

Ilovalar (Android, iPhone): React 18 + TypeScript (strict) + Vite, Tailwind CSS, Zustand, Framer Motion, Capacitor 8.
Veb-sayt: **Vue 3** + Pinia + **Tailwind CSS** + Vite. Ikkalasi bitta o'yin engine'i, AI, onlayn mijoz, matnlar (uz/ru/en)
va stol geometriyasidan foydalanadi (`src/engine`, `src/online`, `src/i18n/dicts.ts`, `src/ui/geometry.ts` …).
Server: Supabase (Postgres + Edge Function). Testlar: Vitest, Playwright, XCUITest.

> **Nega Capacitor 6 emas, 8?** Capacitor 6 faqat Android 14 (API 34) ni nishonga oladi. Google Play esa
> yangi ilovalardan API 35+ ni talab qiladi. Capacitor 8 `targetSdk 36` beradi, shuning uchun Play Console uni qabul qiladi.

## Ishga tushirish (brauzerda)

```bash
cd burkozel
npm install
npm run dev        # http://localhost:5173 — telefonni gorizontal holatda tuting
npm test           # Vitest: 76 test (engine, AI, onlayn ko'rinish, 1000 ta partiya simulyatsiyasi)
npm run typecheck
```

Brauzerda avtomatik to'liq partiya (Playwright kerak): `npm run build && npx vite preview --port 4173`, keyin
`node scripts/e2e-playthrough.cjs http://localhost:4173 ./shots 4 medium uz 360x800`
(oxirgi argument — ekran o'lchami; 360×800, 393×852, 412×915, 768×1024 da sinalgan).

## Veb-sayt (Vue 3 + Tailwind)

Jonli sayt: **https://bura-karta.vercel.app** — kompyuterga qarshi o'yin, onlayn lobbi va onlayn stollar, profil,
missiyalar, sozlamalar, qoidalar (uz / ru / en). Telefonda Safari/Chrome → «Asosiy ekranga qo'shish» — ilova kabi
to'liq ekranda ochiladi (`public/manifest.webmanifest`).

```bash
cd burkozel
npm run dev:web      # http://localhost:5174
npm run build:web    # vue-tsc + vite → web-dist/
npm run preview:web
```

Kod: `web/src/` — `stores/` (Pinia: game, online, settings, profile, stats), `screens/`, `game/` (stol: Hand, TrickView,
DeckView, SeatView, overlay'lar), `online/` (lobbi bo'limlari), `components/`, `composables/` (AI haydovchisi,
onlayn sinxronlash, o'lchamlar). Ilovalar bilan umumiy kod `@core/...` (= `src/`) orqali olinadi.

Sinovlar (Playwright + Chromium, `npm run build:web && npx vite preview --config vite.web.config.ts --port 4174`):

- `node scripts/e2e-web.cjs http://localhost:4174 ./shots 3 medium uz 390x844` — butun o'yin haqiqiy tugmalar
  bilan (bosish va sudrash)
- `node scripts/e2e-web-touch.cjs http://localhost:4174` — barmoq bilan bosish/sudrash
- `node scripts/e2e-web-online.cjs http://localhost:4174 ./shots` — ikki brauzer (ikki mehmon) lobbida uchrashib,
  onlayn o'yinni oxirigacha o'ynaydi

GitHub Actions: `.github/workflows/bura-web.yml` (build, o'yin sinovi, jonli sayt login so'ramay ochilishi).
Joylash: Vercel loyihasi `bura-karta` (Root Directory `burkozel`, Build `npm run build:web`, Output `web-dist`) —
`main`'ga push bo'lganda production o'zi yangilanadi.

## iPhone (iOS)

`ios/` — Capacitor iOS loyihasi (Swift Package Manager, iOS 15+, portret, `bura://` havolalari).
Mac kerak bo'lmasligi uchun build GitHub Actions'da (macOS runner) qilinadi: `.github/workflows/bura-ios.yml`

1. testlar → veb build → `npx cap sync ios`
2. imzosiz `Bura-unsigned.ipa` (Sideloadly / AltStore o'zi imzolaydi)
3. iPhone simulyatorida **XCUITest** (`ios-uitest/`, XcodeGen): haqiqiy bosishlar bilan o'yin yaratadi, kartalarni
   tanlab yuradi, kartani stolga sudraydi, so'ng onlayn lobbiga kiradi; ekran rasmlari saqlanadi

Natija **bura-ios** artefaktida (Actions → Bura iOS → Artifacts). Telefonga o'rnatish: [IPHONE-ORNATISH.md](IPHONE-ORNATISH.md).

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

> Birinchi AAB va yuklash kaliti (`bura-upload.jks`) sessiyada yaratilib, sizga alohida berildi — kalit **gitda yo'q**.
> Kalit va parolni xavfsiz joyda saqlang (masalan, parol menejeri + zaxira nusxa). Play App Signing yoqilgan bo'lsa,
> kalit yo'qolsa ham Play Console orqali "upload key reset" so'rash mumkin, lekin bu bir necha kun oladi.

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

Ilova ma'lumotlari: `applicationId uz.yuter.bura`, `versionCode 6`, `versionName 1.1.1`, `minSdk 24`, `targetSdk 36`,
`screenOrientation="portrait"`, status bar shaffof (notch/safe-area hisobga olinadi). Yagona ruxsat — `INTERNET`
(faqat onlayn o'yin uchun; oflayn o'yin internetsiz ishlaydi).
Ikonka va splash `assets/src/*.svg` dan yaratiladi: `npm run assets`.

### Play Market'ga yuklash (qisqa)

1. Play Console → **Create app** → nomi "Bura", til, "Game", "Free".
2. **Release → Production (yoki Internal testing) → Create release** → `Bura-1.1.1-release.aab` ni yuklang. Play App Signing'ni yoqing.
3. Store listing: qisqa/to'liq tavsif, ikonka 512×512 (`assets/icon-only.png` dan), skrinshotlar (telefon, portret).
4. **App content**: Privacy policy URL (oddiy sahifa yetarli: ilova shaxsiy ma'lumot yig'maydi; bulutga saqlash Google Play Games
   orqali), Ads: yo'q, Target audience, Data safety (ilova o'zi ma'lumot yig'maydi; Play Games saqlamalari Google tomonidan).
5. Har yangi versiyada `android/app/build.gradle` da `versionCode` +1 va `versionName` ni oshiring, `npm run aab:release`.

### Bulutga saqlash: Google Play Games'ni ulash

Ilova ichida tayyor (`PlayGamesPlugin.java`, `src/store/cloud.ts`). Faqat Play Console'da sozlash kerak:

1. Play Console → ilova → **Grow users → Play Games Services → Setup and management → Configuration** →
   "No, my game doesn't use Google APIs" → **Create**.
2. **Credentials → Add credential → Android**: package `uz.yuter.bura`, SHA-1 sertifikatlari:
   - yuklash kaliti (upload key) SHA-1 — sizga berilgan;
   - Play App Signing kaliti SHA-1 — Play Console → Setup → **App integrity** dan.
3. **Saved Games** ni yoqing (Play Games Services → Configuration → Properties → Saved Games: On).
4. Ko'rsatilgan **Project ID** raqamini `android/app/src/main/res/values/games.xml` dagi `game_services_project_id` ga yozing
   (hozir `0` — u holda bulut o'chiq, o'yin esa oddiy ishlaydi), so'ng `npm run aab:release` va yangi AAB ni yuklang.
5. Testers bo'limiga o'z Gmail'ingizni qo'shing va Play Games konfiguratsiyasini **Publish** qiling.

O'yinchi: Profil → **Google Play bilan ulanish**. Ulangach, har o'zgarishdan bir necha soniya keyin va ilova fonga o'tganda
saqlanadi; boshqa telefonda ulanganda yangiroq nusxa yuklanadi.

## Onlayn o'yin

Bosh menyuda **ONLINE** → Durak uslubidagi lobbi (pastda: Profil · Ochiq · Shaxsiy · Yaratish):

- **Kirish:** forma yo'q — birinchi marta telefon uchun mehmon akkaunt ochiladi. Profil bo'limida email + parol
  bog'lansa, shu akkaunt (tangalar bilan) boshqa telefondan "Kirish" orqali davom etadi.
- **Tangalar bepul** (reklama ham, xarid ham yo'q): boshida 1000, har kuni sovg'a (+300, 200 dan kam bo'lsa 1000 gacha
  to'ldiriladi). Har o'yinchi stavka tikadi, bank g'olibga (2×2 da ikkala sherikka) ketadi.
- **Ochiq / Shaxsiy:** kutayotgan stollar ro'yxati (ismlar, stavka, 1/3 joylar, rejim belgilari); shaxsiy stollar parol bilan.
  **Tez o'yin** — 2 kishilik ochiq stolga o'tiradi yoki yangisini ochadi.
- **Yaratish:** stavka (bepul … 100K), o'yinchilar 2/3/4/2×2, 12 yoki 24 jarima, rejimlar, ixtiyoriy parol.
- **Kutish xonasi:** o'yin stolining o'zida kutiladi — bo'sh o'rinlarda avatar o'rniga yuklanish belgisi aylanadi. Joylar
  to'lishi bilan o'yin boshlanadi; stol egasi "Kompyuter bilan boshlash" bilan bo'sh joylarga kompyuter qo'yishi mumkin.
- **O'yin:** stol, kartalar va animatsiyalar oflayndagi bilan bir xil; kompyuter taxminan yarim soniyada yuradi. **Har yurishga 30 soniya**: yurish navbati kimda bo'lsa,
  uning avatari atrofidagi ramka kamayib boradi (yashil → sariq → qizil). **Vaqtida yurmagan o'yinchi yutqazadi** (2 kishilik
  yoki 2×2 o'yinda raqib darhol g'olib; 3–4 kishida o'sha raund oxirigacha kartalarini kompyuter tashlaydi, keyin u chiqadi).
  **O'yindan chiqib ketish ham yutqazish** hisoblanadi; stavka qaytmaydi.
- **Halollik:** butun o'yin serverda (o'sha engine bilan) yuradi, har o'yinchi faqat o'z kartalarini oladi — boshqalarning
  qo'li, koloda va yopiq tashlangan kartalar telefonga umuman yuborilmaydi (testlar bilan tekshirilgan).

Server tafsilotlari va yangilash: [`server/README.md`](server/README.md). Onlayn rejim ilovalarda ham, veb-saytda ham
(https://bura-karta.vercel.app) ishlaydi — hammasi bitta serverda, bir-biri bilan o'ynash mumkin.

Play Market uchun: endi ilova internetdan foydalanadi va (ixtiyoriy) email saqlaydi — **Data safety** bo'limida
"Email (ixtiyoriy, akkauntni tiklash uchun)" va "User IDs" ni belgilang, maxfiylik siyosati sahifasi kerak bo'ladi.

## O'yin qoidalari (qisqa)

- 36 karta. Kuchi: 6 < 7 < 8 < 9 < V < D < K < **10** < T. Har qanday kozir har qanday oddiy kartani uradi.
- Ochkolar: T=11, 10=10, K=4, D=3, V=2, 9–6=0. Jami 120.
- Har kimga 4 tadan karta. Keyingi karta kozirni belgilaydi va koloda ostiga qo'yiladi — **u eng oxirida olinadi, har raundda kozir yangidan aniqlanadi**.
- Yuruvchi bir mastdagi 1–4 kartani yuradi. Keyingi o'yinchi aynan shuncha karta qo'yadi: yo hammasini uradi, yo yopiq tashlaydi.
  3–4 kishida stol ustidagi eng kuchli to'plamni urish kerak. Oxirgi urgan vzyatkani oladi, hech kim urmasa — yuruvchi.
- Vzyatkadan keyin, uni olgandan boshlab, hamma qo'lini 4 tagacha to'ldiradi.
- Keyingi raundni oldingi raundning oxirgi vzyatkasini olgan o'yinchi boshlaydi.
- **Bura** — qo'ldagi 4 kartaning hammasi kozir: egasi navbatdan tashqari 4 kartani birga yuradi. Boshqa kombinatsiya yo'q (3–4 ta tuz ham Bura emas).
- Raund oxirida jarima o'yinchilar soniga qarab (jami 120 ochko):

  | O'yinchilar | 0 jarima | 2 | 4 | 6 |
  |---|---|---|---|---|
  | 2 va 2×2 | 60+ | 40–59 | 1–39 | 0 ochko |
  | 3 | 40+ | 30–39 | 1–29 | 0 ochko |
  | 4 | 30+ | 20–29 | 1–19 | 0 ochko |

  Kimdir chiqib ketsa, qolganlar soniga mos jadval ishlaydi (4 → 3 → 2).
- 12 (yoki o'yin yaratishda tanlangan 24) jarimaga yetgan chiqib ketadi; oxirgi qolgan — g'olib.

## TAXMIN ro'yxati

Qoidalar o'yinchilar orasida farq qiladi. Quyidagilar men tanlagan variantlar (kodda `TAXMIN` deb belgilangan):

1. **Kozir almashishi** (foydalanuvchi ta'rifi bo'yicha): kozir karta ostiga tarqatishdagi navbatdagi karta yopiq qo'yiladi. Koloda shu tartibda olinadi: avval ochiq kozir karta, eng oxirida yopiq karta; uni olgan o'yinchida u ochiladi va **shu paytdan boshlab uning guli kozir**. Kombinatsiyalar (Bura) ham yangi kozir bo'yicha tekshiriladi. Rejim o'yin yaratishda o'chirilishi mumkin.
2. Birinchi raundda birinchi yuruvchi tasodifiy. Keyingi raundni **oldingi raundning oxirgi vzyatkasini olgan** o'yinchi boshlaydi (foydalanuvchi qoidasi); u chiqib ketgan bo'lsa — undan keyingi o'yinda qolgan o'yinchi.
3. To'ldirish: kolodada hammaga yetarli karta bo'lsa, vzyatkani olgandan boshlab har kim navbat bilan 4 tagacha oladi. Yetmasa — bittadan aylanib tarqatiladi. Kozir karta eng oxirgisi.
4. Bir yurishda eng ko'pi bilan o'yinchilardagi eng kam karta sonicha karta yurish mumkin (amalda qo'llar doim teng bo'ladi).
5. Kombinatsiya faqat hamma o'yinchida 4 tadan karta bo'lganda e'lon qilinadi; butun qo'l (4 karta) ochiq yuriladi va oddiy qoida bilan uriladi (har bir karta alohida).
6. Faqat Bura bor (foydalanuvchi qoidasi): Moskva, Molodka va "4 konca" yo'q.
7. Ikki o'yinchida bir vaqtda Bura bo'lsa, navbatda birinchi turgan yuradi.
8. Maxsus "Bura raundni yutadi": Bura bilan yurib vzyatkani olgan raundni yutadi. Qolganlar shu paytgacha to'plagan ochkolariga qarab jarima oladi.
9. Jarima jadvali (2/3/4 o'yinchi) foydalanuvchi aytgani bo'yicha; "tuxum" (keyingi raund ×2) qoidasi yo'q — 60:60 da ikkalasi ham 0 oladi.
10. Chegaraga yetgan har bir o'yinchi raund g'olibi hisoblanadi (statistika va kubok uchun).
11. 0 ochko → 6 jarima, hatto o'yinchi 0 ochkoli vzyatka olgan bo'lsa ham. Kimdir chiqib ketgach, jadval qolganlar soniga qarab olinadi.
12. Qayta tarqatish: tarqatilgan 4 kartasi jami 0 ochko bo'lgan o'yinchi so'rashi mumkin; bir raundda ko'pi bilan 3 marta. O'rta va Qiyin AI har doim so'raydi.
13. Yopiq tashlangan kartalarni hech kim ko'rmaydi (vzyatkani olgan ham). AI ularni bilmaydi.
14. 3–4 kishilik o'yinda siz chiqib ketsangiz, bu mag'lubiyat deb hisoblanadi. AI'lar o'yinni tugatishini kuzatishingiz yoki yangi o'yin boshlashingiz mumkin.
15. 2×2: sheriklar qarama-qarshi o'tiradi, ochkolar va jarimalar juftlikka umumiy. Juftlik 12 ga yetsa, o'yin tugaydi.
16. Chiqish chegarasi — 12 yoki 24 jarima, o'yin yaratishda tanlanadi (standart 12).
17. Stolni bosib javob berishda: tanlangan kartalar ura olsa, ular albatta **uradi** (urishi mumkin bo'lgan kartani yopiq tashlab bo'lmaydi) — prompt'dagi boshqaruv shunday.
18. Ko'rsatma oynasi ochiq turganda va raund boshida "Ekranga teging…" kutilganda o'yin to'xtab turadi.
19. Kombinatsiya taklif qilinganda butun qo'l avtomatik tanlanadi: stolni bosish — e'lon qilish, "O'tkazish" — rad etish.
   Yurishda qo'ldagi hamma karta kozir bo'lsa — hammasi tanlanadi. Javobda butun qo'l talab qilinsa (masalan, Buraga 4 karta bilan javob) — qaysi gul bo'lishidan qat'i nazar, hamma karta o'zi tanlanadi.

## Tuzilma

```
burkozel/
  src/
    engine/            # sof TypeScript, React'ga bog'liq emas
      types.ts         # Card, Suit, Rank, GameState, Move, RuleSettings
      deck.ts          # 36 talik koloda, seed bilan aralashtirish (mulberry32)
      rules.ts         # urish (to'liq perebor bilan juftlash), yurish to'g'riligi
      combos.ts        # Bura (4 kozir)
      scoring.ts       # raund ochkolari va jarima ballari
      game.ts          # holat mashinasi: applyMove(state, move) -> state (sof)
      view.ts          # o'yinchi nimani biladi + Monte-Carlo uchun determinizatsiya
      ai/              # easy.ts, medium.ts, hard.ts, worker.ts
    store/             # Zustand: o'yin, sozlamalar, statistika, AI ishga tushirish
    ui/
      components/      # Card (CC0 karta rasmlari), Avatar, Modal/tugmalar, Icon
      game/            # portret stol: Hand, TrickView, SeatView, InfoPanel, DeckView, Overlays, Dialogs
      layout.ts        # ekran o'lchamiga qarab hamma joylashuvni hisoblaydi
      screens/         # Home (menyu), NewGame, Profile (missiyalar, bulut), Settings, Rules, Game
    i18n/              # uz, ru, en
  tests/               # Vitest
  web/                 # veb-sayt: Vue 3 + Pinia + Tailwind (src/ dan @core orqali foydalanadi)
  server/              # onlayn server: Supabase migratsiyalari va Edge Function
  android/             # Capacitor Android loyihasi
  ios/                 # Capacitor iOS loyihasi
  ios-uitest/          # iPhone simulyatorida haqiqiy bosishlar bilan sinov (XCUITest, XcodeGen)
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
