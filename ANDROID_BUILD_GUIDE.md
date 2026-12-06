# Tigri — Android APK Build Guide

Your project is pre-configured with **Capacitor** (`capacitor.config.json`), relative Vite asset paths (`base: './'`), and a **GitHub Actions cloud APK workflow** (`.github/workflows/build-apk.yml`).

---

## Option A: Using Only an Android Phone (No Computer Needed)

### 1. Download Your Source Code as a ZIP on Android
1. Open **Google AI Studio** in **Chrome** on your Android phone.
2. Tap Chrome's **three-dot menu (`⋮`)** in the top-right and turn on **Desktop site** (this reveals the full top toolbar if hidden on mobile).
3. Tap the **Download app** icon in the top-right toolbar of Google AI Studio to save the full project `.zip` file to your phone's **Downloads** folder.
   - *Tip*: You can also use **Save to GitHub** directly from that same toolbar to push the code straight to a GitHub repository from your phone.

### 2. Build the Android APK in the Cloud (Free via GitHub Actions)
1. Create a free account at **github.com** in Chrome on your phone (if you don't have one).
2. Create a new repository on GitHub (or use **Save to GitHub** in Google AI Studio).
3. If you downloaded the `.zip`, extract it in your Android **Files** app, then on GitHub tap **Add file > Upload files** (with **Desktop site** enabled in Chrome) and upload all files including the `.github` folder.
4. Open your repository's **Actions** tab on GitHub and select **Build Android APK** (tap **Run workflow** if it hasn't started automatically).
5. Wait ~3–5 minutes for the green checkmark, then tap the completed run and download **`3-in-a-row-debug-apk`** under **Artifacts**.
6. Extract that artifact ZIP in your Android **Files** app and tap **`app-debug.apk`** to install it on your Android phone (allow **Install unknown apps** for Chrome/Files if prompted).

---

## Option B: Using a Computer (Local Build)
Make sure you have **Node.js (v24+)** and **Android Studio** (with Android SDK) installed:

```bash
npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

Then in Android Studio choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**, or run `./gradlew assembleDebug` inside `android/`.
