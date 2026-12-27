# MeraMunim (मेरा मुनीम)

**MeraMunim** is an offline-first Progressive Web App (PWA) built for local Indian retail shopkeepers to manage customer **Udhaar (credit)** effortlessly in **simple everyday Hindi (हिन्दी)** with a 1-tap English toggle.

**Live App:** https://shoplens-jet.vercel.app/

---

## Why MeraMunim?

Local shopkeepers often rely on paper notebooks for customer *Udhaar*—which get lost, torn, or forgotten, directly costing the shop money. MeraMunim replaces the paper notebook with a zero-friction, 3-second mobile experience that works without internet and syncs safely to the cloud.

---

## Key Features

- **Hindi-First UI (with English Toggle):** Designed in everyday UP Hindi (`कुल लेना है`, `उधार दिया`, `पैसा मिला`, `सेव करें`) with instant switching to English.
- **2-Box Quick-Add Udhaar:** Only **Customer Name** and **₹ Amount** are shown by default, with 1-tap quick amount chips (`₹100`, `₹200`, `₹500`, `₹1,000`) and direct **उधार दिया** / **पैसा मिला** save buttons.
- **Hindi Voice Input (`🎤 बोलकर लिखें`):** Uses Android Chrome's `hi-IN` Web Speech API to parse spoken entries like `"रमेश का 500 उधार"` into Name, Amount, and Type.
- **Customer Ledger & WhatsApp Reminders:** Track date-wise entries, edit/delete customers or entries with confirmation, and send 1-tap pre-filled **WhatsApp payment reminders**.
- **Offline-First + Cloud Sync:** Saves locally to **IndexedDB (Dexie.js)** in `0 ms` and syncs incrementally to **Neon PostgreSQL** via serverless `/api` endpoints when online.
- **No-Login Shop Recovery:** Shopkeepers create a shop with a **4-digit PIN** and receive a unique **Shop Code** (e.g., `SL-7K9P-42M`) to restore their full ledger on any new phone.
- **JSON Backup & Restore:** Export and restore versioned JSON backups locally or via Share.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router
- **Local Storage:** IndexedDB via Dexie.js (`dexie`, `dexie-react-hooks`)
- **Cloud Database & API:** Neon PostgreSQL (`@neondatabase/serverless`) + Vercel Serverless Functions (`/api/*`)
- **PWA & Offline:** `vite-plugin-pwa` (Workbox Service Worker + Web App Manifest)
- **Testing:** Vitest

---

## Project Structure

```text
├── api/                  # Serverless API endpoints (shop create, verify/restore, incremental sync)
├── db/                   # Neon PostgreSQL schema (neon-schema.sql) and migration runner (migrate.mjs)
├── public/               # PWA icons and favicon
├── src/
│   ├── app/              # AppShell navigation and AppProvider (online/sync/language/toasts)
│   ├── components/       # Reusable BottomSheet, ConfirmDialog, SyncStatusPill, Toast
│   ├── db/               # Dexie schema, database setup, and repositories
│   ├── features/         # Udhaar, Onboarding, Settings, and archived Sales/Expenses/Reports
│   ├── i18n/             # Hindi & English translations
│   ├── lib/              # API client
│   ├── services/         # Sync, Udhaar summary, Analytics, and Backup services
│   └── utils/            # INR formatting, local YYYY-MM-DD dates, crypto, voice parser
└── vercel.json           # SPA rewrites + /api routing
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Neon database:**
   Copy `.env.example` to `.env.local` and set your `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://...
   ```
   Run the database migration:
   ```bash
   npm run db:migrate
   ```

3. **Start the dev server (includes local `/api/*` middleware):**
   ```bash
   npm run dev
   ```

4. **Run tests & production build:**
   ```bash
   npm test
   npm run build
   ```
