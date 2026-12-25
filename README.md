<p align="center">
  <img src=".github/assets/banner.png" alt="W8UP: Your social life, sorted." width="100%">
</p>

<h1 align="center">W8UP</h1>

<p align="center">
  <b>Plan the night with your squad. Split the bill by what each person actually had.</b>
</p>

<p align="center">
  <a href="https://w8up.vercel.app/beta"><img src="https://img.shields.io/badge/Android-Join%20the%20free%20beta-D6FF3A?style=for-the-badge&logo=android&logoColor=black" alt="Join the Android beta"></a>
  <a href="https://youtube.com/shorts/s4CSleJGpLo"><img src="https://img.shields.io/badge/Watch-20s%20demo-FF4F9A?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch the demo"></a>
</p>

---

## The problem

Every night out ends the same way: someone says *"let's just split it equally"*, and the friend who had one soda pays for someone else's cocktails.

W8UP fixes the bill, and the rest of the night around it.

## What it does

| | |
|---|---|
| 📸 **Snap the bill** | AI reads every line item and price from a photo of the receipt |
| 👆 **Tap what you had** | Each person claims their items. Shared items split only between the people who shared them. Tax and service are spread fairly. |
| 💸 **Pay your share** | Everyone gets a private pay link (UPI in India). W8UP never holds money. |
| 🗓️ **Plan the night** | Squad chat, polls, house parties, table booking, "running late" pings and get-home-safe check-ins |
| 🛡️ **Stay safe** | Report and block in chat, 18+ only, guest mode with no sign-up needed |

## Screens

<p align="center">
  <img src=".github/assets/screen-2.jpg" width="23%" alt="Home">
  <img src=".github/assets/screen-3.jpg" width="23%" alt="Squad chat">
  <img src=".github/assets/screen-4.jpg" width="23%" alt="Split bills">
  <img src=".github/assets/screen-5.jpg" width="23%" alt="Profile">
</p>

<p align="center">
  <a href="https://youtube.com/shorts/s4CSleJGpLo"><img src=".github/assets/short-thumb.jpg" width="180" alt="Watch the W8UP demo on YouTube"></a><br>
  <sub>▶ Watch the 20-second demo</sub>
</p>

## Try it

W8UP is in a **closed Android beta on Google Play**, open in every country.

👉 **[w8up.vercel.app/beta](https://w8up.vercel.app/beta)** (join in 2 taps)

Google needs 12 testers for 14 days before the app can go public, so every tester helps. Feedback: maginfosystems@gmail.com

## Tech stack

| Layer | What we use |
|---|---|
| Mobile app | React Native, **Expo SDK 58**, EAS Build and EAS Update (over-the-air updates) |
| Backend | **Supabase**: PostgreSQL, Row Level Security, `SECURITY DEFINER` RPCs, Realtime |
| Auth | Supabase Auth: Google sign-in, plus guest mode |
| Bill reading | Google Gemini via Supabase Edge Functions (receipt photo → line items) |
| Website | **Next.js** on Vercel (landing page, beta page, policies, sign-in return page) |
| Monitoring | Sentry (crash reports, no personal details) |

### How it's built

- **Database-first security:** every table has Row Level Security; sensitive actions (like reporting a message or blocking someone) go through checked server functions, not direct writes
- **Tested:** 94 unit tests for the split maths, pay messages and design rules, plus a screen-test harness that renders real screens in a headless browser and checks them
- **Design rules enforced in code:** one type scale, one colour palette and shared components, with automatic checks so old styles can't creep back in
- **One-command releases:** a ship script pulls the latest code and sends an over-the-air update to testers

## Project structure

```
bill-split/
├── app/                  # Next.js website (w8up.vercel.app)
├── bill-split-mobile/    # The W8UP app (React Native + Expo)
│   ├── screens/          # 90+ screens
│   ├── components/
│   ├── services/         # Supabase calls, split maths, chat, blocks…
│   ├── tests/            # Unit tests + screen-test harness
│   └── scripts/ship.mjs  # One command → over-the-air update
└── supabase/migrations/  # Database schema, policies and functions
```

## Running locally

**App**
```bash
cd bill-split-mobile
npm install
npx expo start
```
Create `bill-split-mobile/.env.local` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then scan the QR code with Expo Go.

**Tests**
```bash
cd bill-split-mobile
npm test
```

**Website**
```bash
npm install
npm run dev
```

## Made by

**MAG Infosystems** · built by [Musthaq Ahmed](https://github.com/musthaqahmedg)

- Website: [w8up.vercel.app](https://w8up.vercel.app)
- Email: maginfosystems@gmail.com

<sub>W8UP™ · © 2026 MAG Infosystems. All rights reserved. The source is public to show how the app is built; please don't reuse the brand or publish copies of the app.</sub>
