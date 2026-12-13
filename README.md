# NEX

A winter-themed, glassmorphic personal finance and cashflow tracker built with **React**, **TypeScript**, **Tailwind CSS v4**, **Express**, **Firebase Auth & Firestore**, and the **Gemini API**.

---

## Features

- **Summary Dashboard**: Live Indian Rupee (`₹`) net balance with privacy hide/show toggle, monthly income/expense/savings breakdown, interactive **Spending Breakdown** SVG pie chart, and a server-side **AI Monthly Summary** powered by Gemini.
- **Activity Ledger**: Interactive 16-day spending bar chart, date-grouped transactions, `All / Income / Expenses` filters, amount/date sorting, transaction inspector/delete sheet, and a quick-add transaction modal.
- **Budget Tracking**: Configurable total monthly spending cap and per-category limits (`Food`, `Shopping`, `Transport`, `Entertainment`, `Education`, `Other Expenses`) with animated progress bars.
- **6-Month Analytics**: Smooth Bezier income vs. expense trajectory graph, monthly comparison bars, and top expense highlights.
- **Accounts & Cloud Sync**: Manage bank accounts, cards, wallets, and primary UPI ID locally or sync across devices via **Google Sign-In** and **Cloud Firestore**.
- **Theme & Motion Studio**: Live customization from any screen's palette button—choose curated presets or custom hex colors, card corner radius, frosted glass blur, ambient glow, snowfall/snowbank toggles, and entrance animation style, speed, and spring elasticity.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Backend | Node.js, Express (`server.ts`) |
| AI Insights | `@google/genai` (`POST /api/ai/insight`) |
| Auth & Database | Firebase Authentication (Google) & Cloud Firestore |
| Security & Lint | ESLint (`@firebase/eslint-plugin-security-rules`), `tsc --noEmit` |

---

## Getting Started

### 1. Prerequisites

- **Node.js** `20+` (recommended `22.x`)
- **npm** `10+`

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Server-side Gemini API key used by `/api/ai/insight` |
| `APP_URL` | Hosted application URL |
| `PORT` | Optional server port (defaults to `3000`) |

### 3. Install & Run Locally

```bash
npm install
npm run dev
```

The Express + Vite development server listens on `http://localhost:3000`.

### 4. Production Build & Validation

```bash
npm run lint
npm run build
npm start
```

Validate Firestore security rules:

```bash
npx eslint firestore.rules
```

---

## Releases & Android APK

This repository includes an automated **GitHub Releases** workflow at `.github/workflows/release.yml` that publishes an installable Android `.apk` directly in the repository's **Releases** section.

### Release Options

1. **Automatic Release on Push to `main` / `master`**
   Every push to `main` (or `master`) automatically builds the web bundle, compiles `nex-android-debug.apk` with Capacitor + Gradle, and creates/updates the `v<version>` release (using `version` from `package.json`) in the GitHub **Releases** sidebar.

2. **Tag-Based Release**
   Push a semantic version tag (`v*`) to publish a dedicated versioned release:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

3. **Manual Release (GitHub Actions UI)**
   - Open your repository on GitHub and go to **Actions → Release**.
   - Click **Run workflow**.
   - Enter a release tag (e.g., `v1.0.0`), choose whether to attach an Android `.apk` (`build_apk: true`), and optionally mark it as a prerelease.

### Installing the APK from GitHub Releases

1. Open the **Releases** section on the right sidebar of the GitHub repository.
2. Expand **Assets** under the latest release and download **`nex-android-debug.apk`** on your Android device.
3. Open the downloaded `.apk` file and allow installation from your browser/files app if prompted.

### Release Artifacts

Each GitHub Release attaches:

- `nex-android-debug.apk` — Installable Android APK packaged from the built web bundle using Capacitor and Gradle.
- `nex-web-dist.zip` — Production-built static web bundle (`dist/`).

### Building an APK Locally

If you prefer to build the Android `.apk` on your own machine with **Android Studio / JDK 21**:

```bash
npm run build
npm install --no-save @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npx cap init "NEX" "com.nex.app" --web-dir dist
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

The output APK will be located at `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Project Structure

```text
├── .github/workflows/      # CI & automated GitHub Release + APK workflows
├── design/                 # Original HTML design references
├── src/
│   ├── components/         # Nav, WinterOverlay, SnowBank, modals, and screens
│   ├── data/               # Default ledger preview data
│   ├── lib/                # Firebase initialization & auth helpers
│   ├── services/           # Firestore read/write listeners
│   ├── types/              # Finance and theme TypeScript types
│   └── utils/              # INR formatters and live theme utilities
├── firestore.rules         # Owner-scoped Firestore security rules
├── firebase-blueprint.json # Firestore collection schema blueprint
├── server.ts               # Express server + Gemini insight proxy route
├── CHANGELOG.md            # Version history
└── package.json
```
