# LiftTracker

A fast, dark-mode workout tracker built as an installable **Progressive Web App (PWA)** with cross-device cloud sync, unlimited named workouts, an 800+ exercise library, custom exercises, a built-in rest timer, and progress charts.

---

## Features

- **Unlimited Named Workouts** — Create, edit, duplicate, reorder, and run as many custom routines as you want (with optional one-click Push / Pull / Leg starter templates).
- **Minimal Live Set & Rep Logging** — Large touch targets, previous-session reference numbers, toggleable weight column for reps-only days, and automatic local draft recovery if you lock your phone mid-workout.
- **800+ Exercise Library** — Searches the open-source public-domain [`free-exercise-db`](https://github.com/yuhonas/free-exercise-db) dataset (no API key required), cached locally for offline gym use with a bundled starter fallback.
- **Custom Exercises** — Add, edit, and delete your own exercises with muscle group, equipment, category, and form cues.
- **Built-In Rest Timer** — Collapsible wall-clock timer dock with `30s`–`180s` presets, `-15s / +15s` adjustments, auto-start on set completion, and Web Audio chime.
- **History & Progress Charts** — Total session volume over time plus per-exercise max weight, estimated 1RM, and total reps trends.
- **Cross-Device Cloud Sync** — Google Sign-In via Firebase Authentication with strict per-user Firestore isolation and synced preferences (`lbs` / `kg`, default rest timer, minimal mode).
- **Installable PWA (Free, No Expiration)** — Works full-screen on iPhone, Android, and desktop with offline caching.

---

## Install on iPhone (PWA)

1. Open your published LiftTracker URL in **Safari**.
2. Tap the **Share** button in the bottom toolbar.
3. Scroll down and tap **Add to Home Screen** → **Add**.

On Chrome or Edge on PC/Android, click the **Install App** button inside LiftTracker.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Charts & Icons:** Recharts, Lucide React
- **Backend & Sync:** Firebase Authentication (Google Sign-In) & Cloud Firestore
- **Exercise Data:** `yuhonas/free-exercise-db` (cached client-side + service worker)
- **PWA & Native Wrapper:** `vite-plugin-pwa`, Capacitor (optional native iOS wrapper)

---

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Type-check:

```bash
npm run lint
```

### Firebase Configuration

This app expects `firebase-applet-config.json` in the project root with your Firebase web config (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, etc.). Never commit private service-account keys or server secrets.

---

## Security & Privacy

- Firestore security rules (`firestore.rules`) deny all access by default.
- Every document lives under `/users/{userId}` and can only be read, listed, created, updated, or deleted by the matching verified Google account.
- Listing the `/users` collection is disabled so user profiles and emails cannot be enumerated.
- Schema validation, field length bounds, server timestamps (`request.time`), and immutable completed session logs are enforced at the rule level.

*(If you fork or host this broadly, review `firestore.rules` and your Firebase Console authorized domains.)*

---

## Optional: Native iOS Wrapper (Capacitor)

If you want to compile a native iOS `.ipa` without a Mac using GitHub Actions and Sideloadly/AltStore, see [`IOS_BUILD_GUIDE.md`](./IOS_BUILD_GUIDE.md).
