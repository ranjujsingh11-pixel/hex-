# SpendSense AI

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

This repository includes an automated **GitHub Releases** workflow at `.github/workflows/release.yml`.

### Release Options

1. **Tag-Based Release (Automatic)**
   Push a semantic version tag (`v*`) to trigger a build and publish a GitHub Release automatically:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

2. **Manual Release (GitHub Actions UI)**
   - Open your repository on GitHub and go to **Actions → Release**.
   - Click **Run workflow**.
   - Enter a release tag (e.g., `v1.0.0`), choose whether to attach an Android `.apk` (`build_apk: true`), and optionally mark it as a prerelease.

### Release Artifacts

Each GitHub Release attaches:

- `spendsense-ai-web-dist.zip` — Production-built static web bundle (`dist/`).
- `spendsense-ai-android-debug.apk` — Installable Android APK packaged from the built web bundle using Capacitor and Gradle (when `build_apk` is enabled).

### Building an APK Locally

If you prefer to build the Android `.apk` on your own machine with **Android Studio / JDK 21**:

```bash
npm run build
npm install --no-save @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npx cap init "SpendSense AI" "com.spendsense.ai" --web-dir dist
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
