# Putting Friends Car on Google Play and the App Store

This app is already configured as a **native shell around your live website**
(https://friendscarselfdrivecar.com) using Capacitor. The app loads the live site,
so **anything you publish in Lovable appears in the installed app instantly** —
no new store submission for normal content/UI changes. You only re-submit to the
stores when you change the **app icon, name, or native plugins**.

---

## One-time costs you must pay yourself

| Item                      | Cost          | Where                                    |
| ------------------------- | ------------- | ---------------------------------------- |
| Google Play developer     | $25 **once**  | https://play.google.com/console          |
| Apple Developer Program   | $99 / **year**| https://developer.apple.com/programs/    |
| Mac (for iOS build only)  | borrow / rent | Android build does **not** need a Mac    |

These accounts require **your** identity verification (photo ID, etc.).
No one else can create them for you — not Lovable, not any connector.

---

## What you need before you start

1. A **GitHub account** (free) — https://github.com/signup
2. A **computer** (Windows, Mac, or Linux for Android; **Mac only** for iOS)
3. The developer accounts above

---

## STEP 0 — Export this project to GitHub

1. In the Lovable editor, click the **GitHub** button (top-right).
2. Click **Connect project**.
3. Authorize the Lovable GitHub App on GitHub.
4. Pick your GitHub account / organization.
5. Click **Create Repository** — Lovable makes a new repo with your code.
6. Note the repo URL (looks like `https://github.com/YOUR-NAME/friends-car`).

---

## STEP 1 — Get the code onto your computer

Install **Git** (https://git-scm.com/downloads) if you don't have it.

Open a terminal (Terminal on Mac, Git Bash / PowerShell on Windows) and run:

```bash
git clone https://github.com/YOUR-NAME/friends-car.git
cd friends-car
npm install
```

(Replace `YOUR-NAME` with your GitHub username.)

---

## STEP 2 — Add the app icon and splash (only the first time)

1. Put a **1024×1024 PNG** logo at `resources/icon.png` in the project folder.
2. Run this to generate all icon/splash sizes:

```bash
npx @capacitor/assets generate
```

This creates the app icon, splash screen, and store icons automatically.

---

## STEP 3 — Create the native Android + iOS projects (only the first time)

```bash
npx cap add android
npx cap add ios
```

This creates an `android/` folder (Android Studio project) and an `ios/` folder
(Xcode project). You only do this once.

---

## STEP 4 — Sync web code into the native projects

Whenever you pull new code from GitHub, re-sync:

```bash
npm run build && npx cap sync
```

---

## STEP 5A — Build the Android app (.aab) for Google Play

### One-time setup
1. Install **Android Studio** — https://developer.android.com/studio
2. Open it once so it installs the Android SDK.

### Build
```bash
npx cap open android
```
Android Studio opens. Then:
1. Menu: **Build → Generate Signed App Bundle / APK**
2. Choose **App Bundle (.aab)** — this is what Google Play needs.
3. Create a new **keystore** (save the password somewhere safe — you need it forever).
4. Choose **release** build variant.
5. Finish. The `.aab` appears in `android/app/build/outputs/bundle/release/`.

### Upload to Google Play
1. Go to https://play.google.com/console (sign in with your $25 account).
2. **Create app** → fill in name "Friends Car", app type, free/paid.
3. Fill the **Store listing**: description, screenshots, icon (512×512),
   feature graphic (1024×500), privacy policy URL (your T&C link).
4. **App content** → privacy policy, data safety form, ads declaration.
5. Go to **Production → Create release**.
6. Upload the `.aab` file.
7. Add release notes → **Review release → Start rollout**.
8. Google reviews it (usually 1–3 days for first submission).

---

## STEP 5B — Build the iOS app for the App Store

> **You must be on a Mac.** No exceptions — Apple's Xcode only runs on macOS.

### One-time setup
1. Install **Xcode** from the Mac App Store (free, ~10 GB).
2. Open Xcode once and accept the license.

### Build
```bash
npx cap open ios
```
Xcode opens. Then:
1. Sign in with your Apple ID in **Xcode → Settings → Accounts**.
2. Select the project → **Signing & Capabilities** → choose your team
   (your $99 Apple Developer account).
3. Set a unique **Bundle Identifier** (e.g. `com.friendscar.app`).
4. Menu: **Product → Archive** — this builds an `.xcarchive`.
5. **Distribute App → App Store Connect** → upload.

### Upload to App Store Connect
1. Go to https://appstoreconnect.apple.com (sign in with your $99 account).
2. **My Apps → New App** → name "Friends Car", bundle ID, SKU.
3. Fill **App Information**, **Pricing** (free), **Privacy Policy URL**.
4. Add **Screenshots** (must be from an iPhone 6.7" and/or iPad).
5. Under a new **version** → select the build you just uploaded.
6. Fill **App Review Notes**: mention camera document upload, live trip
   video/odometer capture, and bookings — this shows app-like value
   (Apple rejects pure website wrappers).
7. **Add for Review** → submit. Apple reviews (1–7 days typically).

---

## STEP 6 — After approval

- **Google Play**: your app appears on the Play Store within hours of approval.
- **App Store**: your app goes live when you release it after approval.

---

## App identity (already configured)

- App ID: `com.friendscar.app`
- App name: **Friends Car**
- Web URL loaded: `https://friendscarselfdrivecar.com` (live, no rebuild needed)

---

## Store review notes (important)

Apple rejects apps that are only a website with no added value. Your app has
**genuine app-like features** — mention these in the review notes:

- Camera-based document upload (Aadhaar, driving licence, live photo)
- Live trip video + odometer photo capture at start/end of journey
- Real bookings with date/time, pricing, and WhatsApp checkout
- OTP phone verification

Both stores require a **privacy policy URL**:
https://friendscarselfdrivecar.com (use your T&C link).

---

## Daily updates after launch

Because the app loads your **live website**, normal changes (new cars, price
edits, text, images) show in the app **instantly** after you publish in Lovable.
You do **NOT** re-submit to the stores for these.

Re-submit **only** when you change:
- App icon or name
- Native plugins (camera, push notifications, etc.)
- App Store screenshots

To push a new version then:
```bash
git pull
npm run build && npx cap sync
npx cap open android   # repeat the signed build + upload
npx cap open ios       # repeat Archive + upload
```

---

## Quick reference — all commands

```bash
# First time
git clone https://github.com/YOUR-NAME/friends-car.git
cd friends-car
npm install
npx @capacitor/assets generate      # needs resources/icon.png (1024x1024)
npx cap add android
npx cap add ios
npm run build && npx cap sync

# Open native IDEs
npx cap open android
npx cap open ios

# After pulling updates later
npm run build && npx cap sync
```
