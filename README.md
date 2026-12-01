# TON WEIGHT LOSS PRO

React + Vite PWA with local-first storage, Google account connection and automatic private Google Drive backup.

## Google Drive setup (required before connecting an account)
1. Open https://console.cloud.google.com/ and create/select a Google Cloud project.
2. Enable **Google Drive API** for that project.
3. Configure the Google Auth Platform consent screen (app name, support email and developer contact).
4. Create an OAuth Client ID of type **Web application**.
5. Add the exact website origins under Authorized JavaScript origins (for local development, add http://localhost:5173; add your production HTTPS domain when deployed).
6. Copy the OAuth Client ID into `VITE_GOOGLE_CLIENT_ID` in the build environment, then rebuild/redeploy the web app.
7. During testing, add the Google accounts as test users in the OAuth consent screen.

## How user data is stored
- Users connect their own Google account through Google Identity Services.
- TON requests the `drive.appdata` scope plus basic account identity scopes.
- The app writes one JSON backup file named `ton-weight-loss-pro-backup.json` into that user's hidden Google Drive `appDataFolder`.
- This appDataFolder is private to this application and does not appear among the user's normal Drive files.
- The app does not request access to all files in the user's Drive.
- Data stays in local browser storage while offline. When online and connected, changes are automatically backed up after a short debounce; users can also trigger a manual backup.
- Access tokens are held in memory only and are not written to localStorage. After a page reload, the user reconnects to Google to grant a fresh token.

## Important platform note
The current Google Identity Services token flow is intended for the web/PWA build. Android WebView sign-in should be implemented with a native Android Google Sign-In / OAuth integration before publishing the APK; do not assume the embedded web flow is production-ready inside Android WebView.

## Run
Node.js 20+:
```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` for local development. Vite environment variables are embedded at build time; never put private secrets in `VITE_*` variables. `GEMINI_API_KEY` must remain server-side.

## Android
```bash
npx cap add android
npm run android:sync
npx cap open android
```
The native Google authentication integration is a required follow-up before enabling Google backup in a production APK.

## Privacy and safety
- Google Drive access is limited to the app-specific appDataFolder.
- The app does not use a service account or store Google passwords.
- Access tokens are not persisted by the app.
- Food photo nutrition values are estimates and require user review.
