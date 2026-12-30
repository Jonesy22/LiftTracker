# LiftTracker — Native iOS Build Guide (No Mac Needed)

Your app is already configured with **Capacitor** and a **GitHub Actions macOS cloud build workflow**. You can build a real `.ipa` installer on your Windows PC without owning a Mac or paying for Xcode.

## Step 1 — Push to GitHub
1. Click the **GitHub** button in chat (or in the toolbar) to push LiftTracker to a GitHub repository.
2. Keep the repository **private** if you prefer.

## Step 2 — Run the Cloud iOS Build
1. Open your GitHub repository in your browser.
2. Click the **Actions** tab → select **Build Unsigned iOS IPA**.
3. Wait for the run on `main` to finish (or click **Run workflow** manually). It takes ~3–5 minutes on GitHub's cloud Mac runner.
4. Scroll to **Artifacts** at the bottom of the finished run and download **`LiftTracker-unsigned-ipa`** (unzip to get `LiftTracker-unsigned.ipa`).

## Step 3 — Install on Your iPhone (Free, Windows PC)
1. Install **[Sideloadly](https://sideloadly.io/)** (or AltStore) on your Windows PC.
2. Connect your iPhone to your PC with a USB cable and tap **Trust This Computer**.
3. Drag **`LiftTracker-unsigned.ipa`** into Sideloadly, enter your Apple ID, and click **Start**.
4. On your iPhone:
   - Go to **Settings → General → VPN & Device Management** and trust your Apple ID.
   - If asked, enable **Settings → Privacy & Security → Developer Mode**.
5. Launch **LiftTracker** right from your Home Screen!

> **Free Apple ID note:** Sideloaded apps expire after 7 days and need to be refreshed (reconnect via Sideloadly or enable Wi-Fi refresh). With a paid **$99/year Apple Developer Program** account, you can switch to **TestFlight** or App Store signing with no 7-day limit.

## Google Sign-In on Native iOS
Inside a native iOS WebView shell, popup-based Google Sign-In may occasionally be blocked by iOS cookie/popup restrictions. If that happens on your device:
- Open Firebase Console → Authentication → Settings → **Authorized domains**, and add `localhost` (Capacitor's default iOS origin).
- Or upgrade sign-in to a native plugin like `@capacitor-firebase/authentication` for a seamless native Google sheet.

## Optional: Customize Bundle ID
Edit `appId` in `capacitor.config.ts` (`com.lifttracker.app`) if you later publish to TestFlight or the App Store under your own domain.
