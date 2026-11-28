# Ежедневник

Next.js + Auth.js (NextAuth v5), вход через Google.

## Настройка

1. В [Google Cloud Console](https://console.cloud.google.com/apis/credentials) создайте **OAuth client ID** (тип *Web application*).
2. Authorized redirect URI:
   - локально: `http://localhost:3000/api/auth/callback/google`
   - прод: `https://<ваш-домен>/api/auth/callback/google`
3. `cp .env.example .env.local` и заполните `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET` (`npx auth secret`).
4. `npm install && npm run dev`

## Структура

- `auth.ts` — конфигурация Auth.js (провайдер Google, `signIn`/`signOut`/`auth`)
- `app/api/auth/[...nextauth]/route.ts` — маршруты Auth.js
- `app/login/page.tsx` — страница входа
- `app/page.tsx` — защищённая главная (редирект на `/login` без сессии)
