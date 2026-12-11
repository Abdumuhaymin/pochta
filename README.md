# Pochta Markazi

Pochta jo‘natmalarini boshqaradigan beshta mustaqil React + Vite sayti. Hammasi Node.js REST API va bitta PostgreSQL bazasiga ulanadi.

| Kabinet | Mahalliy manzil | Ish jarayoni |
| --- | --- | --- |
| Mijoz | http://localhost:5101 | Jo‘natma yaratish va o‘z jo‘natmalarini kuzatish |
| Qabul qiluvchi | http://localhost:5102 | Qabul qilish va Code 128 yorlig‘ini chop etish |
| Saralovchi | http://localhost:5103 | Shtrix-kod orqali topish va saralash |
| Omborchi | http://localhost:5104 | Kirim qilish va yetkazuvchiga topshirish |
| Yetkazuvchi | http://localhost:5105 | Shtrix-kodni o‘qish, Yandex Maps’da manzilni ochish va yetkazilganini belgilash |

## Mahalliy ishga tushirish

Node.js 22.12 yoki yangiroq versiyasi va PostgreSQL kerak. Docker orqali bazani ishga tushirish qulay.

```sh
npm ci
cp .env.example .env
docker compose up -d
npm run dev
```

PowerShell’da `cp .env.example .env` o‘rniga `Copy-Item .env.example .env` yozing. Mavjud PostgreSQL bilan ishlasangiz, `.env` ichidagi `DATABASE_URL` ni moslang. API manzili http://localhost:4000 va holatni tekshirish manzili http://localhost:4000/health. API birinchi ishga tushganda jadvallarni yaratadi.

## Akkauntlar

Har telefon raqamiga bitta akkaunt yaratiladi. Har bir kabinet uchun alohida telefon raqami va parol ishlating. Raqam xalqaro formatda bo‘lishi kerak. Parolni mijozga yoki xodimga xavfsiz usulda bering.

PowerShell misoli. Qiymatlarni o‘zingiznikiga almashtiring.

```powershell
$env:POCHTA_ACCOUNT_PASSWORD = Read-Host "Kamida 12 belgili parol"
npm run user -- mijoz +998900000001
Remove-Item Env:POCHTA_ACCOUNT_PASSWORD
```

Qolgan parametrlar `qabul`, `saralash`, `ombor`, `yetkazish`. Linux yoki macOS’da buyruqdan oldin `read -rs POCHTA_ACCOUNT_PASSWORD; export POCHTA_ACCOUNT_PASSWORD` deb parolni kiriting, so‘ng `unset POCHTA_ACCOUNT_PASSWORD` bilan o‘zgaruvchini tozalang. Rollar serverda tekshiriladi, mijoz so‘rovlarida jo‘natmalar akkaunt bo‘yicha filtrlanadi.

## Alohida domenlarga chiqarish

Backendga PostgreSQL ulab, `PORT` va `ALLOWED_ORIGINS` ni serverda sozlang. `ALLOWED_ORIGINS` ga beshta frontendning to‘liq HTTPS originlarini vergul bilan kiriting. Backendni `node api/server.mjs` bilan ishga tushiring. Frontendlarni yig‘ishdan oldin `VITE_API_URL` muhit o‘zgaruvchisiga backend HTTPS manzilini bering.

```sh
npm ci
npm run build
```

`dist/mijoz`, `dist/qabul`, `dist/saralash`, `dist/ombor` va `dist/yetkazish` papkalarini beshta mustaqil statik sayt sifatida joylang. Maxfiy muhit qiymatlarini Git’ga qo‘shmang.

Skaner kodni klaviatura sifatida yuboradigan USB yoki Bluetooth rejimida ishlaydi. Ushbu versiyada akkaunt operator buyrug‘i bilan ochiladi. SMS tasdiqlash va Android APK alohida ish bo‘lib qoladi. Eski demo bazasidan ma’lumotlar avtomatik ko‘chirilmaydi.
