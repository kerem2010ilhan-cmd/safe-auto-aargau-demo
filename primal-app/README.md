# PRIMAL: desktop (Steam) and Android (Google Play) builds

This folder wraps the game in `../public/primal/` as:

- a **desktop app** (Electron): Windows, macOS and Linux, and the folder you upload to Steam
- an **Android app** (Capacitor): the `.aab` bundle you upload to Google Play

The game code lives in one place, `public/primal/`. Every build command copies it into `www/` first, so edit the game there, never in `www/` or `android/app/src/main/assets/`.

## What you need on your computer

| For | Install |
|---|---|
| Everything | [Node.js 24 LTS](https://nodejs.org) or newer |
| Android | [Android Studio](https://developer.android.com/studio) (it brings the Android SDK and Java) |
| macOS builds | A Mac. Mac apps can only be built on a Mac. |

Then, once, in this folder:

```
npm install
```

## Before your first release: name and ID

Pick your final name and a unique app ID (reverse domain style, like `com.yourstudio.yourgame`).
**The ID can never change once it's on Google Play,** and Play rejects `com.example.*`, which is the current placeholder.

```
npm run set-app -- --id com.yourstudio.yourgame --name "Your Game" --version 1.0.0
```

This updates `package.json`, `capacitor.config.json`, the Android project and the window title. The title screen logo text is in `public/primal/index.html` (search for `<h1>PRIMAL</h1>`).

Raise `--version` for every store upload (1.0.0, then 1.0.1, ...). Google Play refuses an upload whose version code isn't higher than the last one; the script derives it from the version.

## Desktop

```
npm start            # play it in a desktop window
npm run dist:win     # dist/*.exe: portable exe and installer (works from Windows, Linux or Mac)
npm run dist:mac     # dist/*.dmg (on a Mac only)
npm run dist:linux   # dist/*.AppImage
```

In the desktop app: **F11** toggles fullscreen, the title screen and the Game menu (Esc) have an **Exit** button, saves are kept per user in the app's data folder, and the window size is remembered.

Unsigned Windows builds show a SmartScreen warning when downloaded from the web. Steam builds don't need signing.

### Steam

1. Create the app in Steamworks (Steam Direct fee) and fill in the store page.
2. Build the unpacked folders:
   ```
   npm run steam:win      # dist/win-unpacked/
   npm run steam:linux    # dist/linux-unpacked/  (optional, for Steam Deck/Linux)
   npm run steam:mac      # dist/mac-universal/   (on a Mac only)
   ```
3. Upload each folder as a depot with SteamPipe (the Steamworks SDK's `steamcmd`, or the SteamPipe GUI tool). Set the launch option to `PRIMAL.exe` on Windows (`primal` on Linux), or whatever name you set with `set-app`.
4. Achievements, cloud saves and the Steam overlay are not wired up yet. Add them with the `steamworks.js` package if you want them.

## Android

The Android project is already generated in `android/` and builds.

Open it in Android Studio once first (`npm run android:open`) so it installs the SDK it needs and records where the SDK is. After that the command-line builds work too.

```
npm run android:apk    # debug APK for your own phone: android/app/build/outputs/apk/debug/app-debug.apk
npm run android:open   # copy the game in and open the project in Android Studio
```

To install the debug APK on your phone: enable *Developer options → USB debugging*, connect it, and run `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`, or copy the file to the phone and open it.

### Google Play release

1. `npm run android:open`
2. In Android Studio: **Build → Generate Signed App Bundle or APK → Android App Bundle**.
3. Create a new keystore when asked. **Back up the keystore file and its passwords somewhere safe.** You need it for every future update. Never commit it (`.gitignore` already blocks `*.jks` and `*.keystore`).
4. Pick the `release` build. The result is `android/app/release/app-release.aab`.
5. Upload that `.aab` in Play Console. Turn on *Play App Signing* when it offers.

What's set up in the Android app: fullscreen (system bars hidden, swipe from an edge to show them), the screen stays on while playing, both portrait and landscape, the **back button** closes menus or opens the game menu (on the title screen it exits), and sound pauses when the app goes to the background.

### Icons and splash screen

Source images are in `assets/` (`icon.png`, `icon-only.png`, `splash.png`, `splash-dark.png`). Replace them with your own art at the same sizes (1024×1024 icon, 2732×2732 splash), then:

```
npm run android:icons
```

The desktop app uses `assets/icon.png` directly.

### If you ever regenerate `android/`

If you delete `android/` and run `npx cap add android` again, re-apply the game's settings with `npm run android:patch`, then `npm run android:icons`, and run `set-app` again.

## Fonts

Pixelify Sans and Silkscreen are bundled in `public/primal/fonts/` under the SIL Open Font License (`OFL.txt` there). They're free to ship in commercial games. Keep `OFL.txt` with them.
