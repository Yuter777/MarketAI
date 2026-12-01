# Bura'ni iPhone'ga o'rnatish

Uchta yo'l bor — eng osonidan boshlab.

## 1-yo'l. Sayt orqali, hech narsa o'rnatmasdan (1 daqiqa)

1. iPhone'da **Safari**'da oching: **https://bura-karta.vercel.app**
2. Pastdagi **Ulashish** tugmasi (kvadrat ichida yuqoriga strelka) → **«На экран „Домой“» / «Add to Home Screen»** → **Qo'shish**.
3. Asosiy ekranda **Bura** belgisi paydo bo'ladi. U ilova kabi to'liq ekranda ochiladi: kompyuterga qarshi ham,
   onlayn ham ishlaydi, yangilanishlar o'zi keladi.

## 2-yo'l. Haqiqiy ilova (`Bura-unsigned.ipa`) — kompyuter va bepul Apple ID bilan

Kerak: `Bura-unsigned.ipa` fayli, kompyuter (Windows yoki Mac), USB kabel, Apple ID (bepul; xohlasangiz alohida,
ikkinchi Apple ID oching).

> Apple bepul Apple ID bilan o'rnatilgan ilovani **7 kun** ishlatadi. Keyin uni shu yo'l bilan qayta o'rnatish
> (imzolash) kerak — o'yindagi profil va tangalar saqlanib qoladi. Doimiy o'rnatish uchun pastdagi
> «App Store / TestFlight» bo'limiga qarang.

### Sideloadly orqali

1. Kompyuterga **Sideloadly**'ni o'rnating: <https://sideloadly.io>.
   Windows'da yana **iTunes** va **iCloud** kerak — Apple saytidagi versiyasini oling (Microsoft Store'dagini emas).
2. iPhone'ni kabel bilan ulang. Telefonda «Bu kompyuterga ishonasizmi?» → **Ishonish** (Trust), parolni kiriting.
3. Sideloadly'ni oching: chapdagi IPA belgisiga `Bura-unsigned.ipa` faylini tashlang, **Apple account** maydoniga
   Apple ID'ingizni yozing va **Start**'ni bosing. Apple ID paroli va (yoqilgan bo'lsa) ikki bosqichli kod so'raladi.
   «Done» chiqsa — ilova telefonga tushdi.
4. iPhone'da **Dasturchi rejimini** yoqing (iOS 16 va yangisi):
   **Sozlamalar → Maxfiylik va xavfsizlik → Dasturchi rejimi (Developer Mode)** → yoqing → telefon qayta yonadi →
   **Yoqish** (Turn On).
5. Ilovaga ishonch bering: **Sozlamalar → Umumiy → VPN va qurilmani boshqarish** → o'z Apple ID'ingiz → **Ishonish**.
6. Asosiy ekrandagi **Bura** belgisini bosing — o'yin ochiladi.

7 kundan keyin ilova ochilmay qolsa — 3-qadamni takrorlang (Sideloadly'da **Automatic refresh** ham bor).

### AltStore orqali (muqobil)

<https://altstore.io> → kompyuterga **AltServer**'ni o'rnating → u orqali telefonga **AltStore**'ni o'rnating →
iPhone'da AltStore → **My Apps** → **+** → `Bura-unsigned.ipa`. Kompyuter bilan bitta Wi-Fi'da bo'lsangiz,
AltServer ilovani 7 kunda o'zi yangilab turadi. 4–5-qadamlar (Dasturchi rejimi, ishonch) bu yerda ham kerak.

## 3-yo'l. Mac va Xcode bilan

```bash
git clone https://github.com/Yuter777/MarketAI.git
cd MarketAI/burkozel
npm ci
npm run build
npx cap sync ios
open ios/App/App.xcodeproj
```

Xcode'da: **App** target → **Signing & Capabilities** → **Team**: Apple ID'ingiz (kerak bo'lsa Bundle Identifier'ni
o'zgartiring, masalan `uz.yuter.bura.ism`) → yuqorida ulangan iPhone'ni tanlang → **▶ Run**.

## Hamma uchun doimiy: App Store / TestFlight

Buning uchun **Apple Developer Program** (yiliga 99 $) kerak. Keyin: Xcode → **Product → Archive** →
**Distribute App → App Store Connect** → TestFlight orqali do'stlarga havola yuborish yoki App Store'ga chiqarish.
Paket nomi: `uz.yuter.bura`.

## `.ipa` qanday yig'iladi va sinaladi

- Har bir push'da GitHub Actions Mac'da yig'adi: `.github/workflows/bura-ios.yml` (natija — **bura-ios** artefakti:
  `Bura-unsigned.ipa` va ekran rasmlari).
- Shu build iPhone simulyatorida (eng yangi iOS) **haqiqiy bosishlar** bilan o'ynab ko'riladi (`ios-uitest/`):
  menyu → o'yin yaratish → karta tarqatish → kartani bosib tanlash → stolni bosib yurish → kartani stolga sudrash →
  menyuga qaytish → onlayn lobbi (serverga ulanadi).
