# The iPhone app

The game runs inside a small iPhone app (Capacitor 8). Everything the app needs is in this repository, so a Mac needs only **Xcode 26 or newer**.

## Try it on your iPhone
1. In Xcode choose *Integrate > Clone*, or *Clone Git Repository* in the start window, and enter `https://github.com/ltnsuong/wildcat-county.git`.
2. Open `ios/App/App.xcodeproj`. Xcode loads one package by itself. That takes a minute.
3. Click the blue **App** at the top left, then *Signing & Capabilities*, and choose your **Team**. If Xcode says that the bundle identifier is taken, choose another one, such as `com.yourname.wildcatcounty`. It cannot be changed after the first upload.
4. Connect the iPhone, choose it at the top, and press ▶. The iPhone asks once to turn on Developer Mode.

## Send it to Apple
1. On https://appstoreconnect.apple.com choose *Apps > + > New App*: iOS, name, language English, your bundle identifier, and any SKU, such as `wildcat1`.
2. In Xcode choose *Any iOS Device* at the top, then *Product > Archive*, then *Distribute App > App Store Connect*.
3. After some minutes the build is under *TestFlight*. Test it there with friends first.
4. Fill in the store page with `ios/store/listing.md` and the pictures next to it (6.9-inch iPhone, 1320 x 2868).
5. *App Privacy*: data is collected. Choose **Gameplay Content** and **User ID**, both for App Functionality, linked to the user, not used for tracking.
6. *Age rating*: no violence, no gambling, no ads, no web access. Players do see each other's towns and choose ready sentences, but cannot write anything.
7. *Price*: free. *Availability*: some countries, such as mainland China, want a licence for games. Leave those out at first.
8. For the European Union, Apple asks whether you are a trader. That is your own decision; a trader's address is shown in the store.

## Changing the game later
`npm install`, then `npm run ios` builds the game and copies it into the app. Raise *Build* in Xcode (*General > Identity*) before each upload.

## What is different in the app
`src/native.ts` and `App/App/Game.swift` belong together: the saved game is also kept as a file, which is part of the phone's backup, and wins, mistakes and bumps are felt as vibration. A game from the website does not move into the app. Invitations point to the website; in the app the friend types the field number.
GitHub builds the app on a Mac after every change (`.github/workflows/ios.yml`), starts it in a simulator and checks that it saves. It does not sign or upload anything.

## Only the game changed?

This fetches the newest game and leaves your Xcode settings alone. Then Product, Archive, Distribute App. Xcode counts the build number up by itself when it uploads.

```bash
git -C ~/wildcat-county-new fetch && git -C ~/wildcat-county-new checkout origin/main -- ios/App/App/public
```
