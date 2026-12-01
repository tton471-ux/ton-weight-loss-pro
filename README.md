# TON WEIGHT LOSS PRO

React + Vite PWA starter with Express AI endpoint, Capacitor Android wrapper and Supabase cloud sync.

## Supabase Cloud Database setup
1. Create a Supabase project at https://supabase.com.
2. Open SQL Editor and run `supabase/migrations/001_user_records.sql`.
3. Copy the Project URL and publishable (or anon) key from Project Settings > API.
4. Add these environment variables to the web build environment:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Never put the Supabase service_role key in the browser or APK. Row Level Security is enabled; each authenticated user can access only their own records.

## Data model
A single `user_records` table stores profile, meals, weight, activity and daily water records as JSONB, keyed by authenticated user, type and record ID. This allows new record types without repeated schema migrations. Indexes support user/date queries.

## Offline and sync behavior
The existing app keeps its local-first browser storage. Cloud sync is an explicit authenticated operation; local records remain available offline. The cloud module is in `src/cloud.js`. The UI now includes email/password sign-up, sign-in, sign-out and a manual Sync button. The current sync operation uploads this device's local snapshot (local values win for matching record IDs), then downloads cloud records. It is not automatic background sync and does not yet propagate deletions or resolve simultaneous edits across devices; treat this as an initial cloud-sync foundation until those behaviors are implemented and tested.

## Run
Node.js 20+:
```bash
npm install
npm run dev
```

For AI image analysis, set `GEMINI_API_KEY` server-side. Do not expose it as a Vite variable.

## Android
```bash
npx cap add android
npm run android:sync
npx cap open android
```
Build the APK from Android Studio after configuring the same Supabase URL and publishable key in the build environment.

## Privacy and security
- Supabase Auth identifies each user.
- RLS enforces per-user access on the server.
- Only the publishable/anon key belongs in the client; service role keys must remain secret.
- Food photo estimates are estimates and require user confirmation.
