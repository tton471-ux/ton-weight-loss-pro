# TON WEIGHT LOSS PRO

React + Vite PWA starter with Express AI endpoint and Capacitor Android wrapper.

## Features in starter
- Thai, Lao and English interface
- Profile defaults: male, 28, 185 cm, 110 kg, target 90 kg
- Daily target: 2,100 kcal; protein 160g, carbs 220g, fat 64g
- Food diary, macro totals, weight log, water tracking
- Local-first browser storage and PWA app-shell caching
- Optional Gemini food image estimate endpoint (server-side API key)

## Run web app
Node.js 20+ required.

```bash
npm install
npm run dev
```

For AI endpoint, set GEMINI_API_KEY in .env and run server alongside the Vite app during development, or build and run Express in production.

```bash
cp .env.example .env
npm run build
npm run server
```

## Android
```npm install
npx cap add android
npm run android:sync
npm run android:open
```
Then build a debug APK in Android Studio.

## Important limitations
- Offline data is local to this browser/device; cross-device cloud sync is not implemented yet.
- AI photo analysis requires server deployment and GEMINI_API_KEY. Food portion and calorie values are estimates; user review is required.
- First load and app updates need internet. No login, cloud database, barcode scanner, or wearable sync yet.
- Nutrition targets are estimates, not medical advice.
