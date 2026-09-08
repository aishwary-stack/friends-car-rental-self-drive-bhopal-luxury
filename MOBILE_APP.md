# Putting Friends Car on Google Play and the App Store

The app is a native shell around the live website (https://friendscarselfdrivecar.com).
Anything you publish here appears in the installed app right away — no store re-submission
for normal changes (only for icon, name, or native-plugin changes).

## One-time costs

- Google Play developer account: $25 once
- Apple Developer Program: $99 / year
- A Mac is required for the iPhone build (Xcode). Android can be built on Windows/Mac/Linux.

## Steps

1. Export this project to GitHub (top-right "GitHub" button in Lovable), then on your computer:

   ```bash
   git clone <your-repo-url>
   cd <repo>
   npm install
   npm run build
   ```

2. Create the native projects (only the first time):

   ```bash
   npx cap add android
   npx cap add ios
   ```

3. Sync whenever you pull new code:

   ```bash
   npm run build && npx cap sync
   ```

4. Open and build:

   ```bash
   npx cap open android   # Android Studio -> Build -> Generate Signed App Bundle (.aab)
   npx cap open ios       # Xcode -> Product -> Archive -> Distribute App
   ```

5. Upload the `.aab` in Google Play Console and the archive in App Store Connect.

## App identity

- App ID: `com.friendscar.app`
- App name: Friends Car
- Icons/splash: put a 1024x1024 PNG in `resources/icon.png` and run
  `npx @capacitor/assets generate` before step 3.

## Store review notes

- Apple rejects apps that are only a website with no added value. Camera-based document
  upload, live trip video/odometer capture, and bookings already give it app-like value —
  mention these in the review notes.
- Both stores require a privacy policy URL: https://friendscarselfdrivecar.com (T&C link).
