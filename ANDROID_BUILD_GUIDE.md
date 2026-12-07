# Tigri — Android & Google Play Store Guide

Your project is pre-configured with **PWA** (`manifest.webmanifest`), **Privacy Policy** (`https://tigri-loyc.vercel.app/privacy.html`), **Capacitor** (`capacitor.config.json`, `appId: com.tigri.game`), and **GitHub Actions** (`.github/workflows/build-apk.yml`).

---

## Publishing to Google Play Store (Phone-Friendly)

Google Play Store requires a **signed `.aab` (Android App Bundle)** and a **Google Play Console** account ($25 one-time registration fee).

### Step 1: Sync Latest Code
1. Push/sync your latest changes from Google AI Studio to GitHub (`r28532447-oss/Tigri-`).
2. Confirm your live site (`https://tigri-loyc.vercel.app`) and Privacy Policy (`https://tigri-loyc.vercel.app/privacy.html`) are updated.

### Step 2: Generate Signed `.aab` on Your Phone (PWABuilder)
1. Open **https://www.pwabuilder.com** in Chrome on your phone.
2. Enter `https://tigri-loyc.vercel.app` and tap **Start**.
3. Tap **Package for Stores** > **Android** > **Generate Package**.
4. Download the ZIP — it contains:
   - Your **signed `.aab` file** (ready to upload to Play Console)
   - Your **`signing.keystore` & passwords** (save these safely in Google Drive — you need the same keystore for future updates!)
   - **`assetlinks.json`** (add to `/public/.well-known/assetlinks.json` so the app opens full-screen without a browser bar).

### Step 3: Upload to Google Play Console
1. Register/open **https://play.google.com/console** ($25 one-time fee).
2. Tap **Create app** -> Name: **Tigri**, Category: **Game (Board)**, Free.
3. Complete the Play Console checklist:
   - **Privacy Policy**: `https://tigri-loyc.vercel.app/privacy.html`
   - **App Icon**: `public/pwa-512x512.png` (512x512)
   - **Feature Graphic**: 1024x500 banner + at least 2 phone screenshots
   - **Production / Closed Testing**: Upload the `.aab` file (new personal Play Console accounts require 12 testers for 14 days in Closed Testing before Production).

---

## Testing APK Directly on Your Phone (Free)
Open your GitHub repository's **Actions** tab (`Build Android APK & Play Store AAB`) and download **`tigri-debug-apk`** from **Artifacts**.
