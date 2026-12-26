# Product Requirements Document (PRD)
# MeraMunim – Offline-First Udhaar & Shop Tracking App

**Version:** 2.0  
**Product:** MeraMunim  
**Platform:** Mobile-first Progressive Web App (PWA)  
**Primary Market:** Local retail shops in India (Hindi-first for UP & regional markets)  
**Currency:** INR (₹) — whole rupees only (no decimals)  
**Development Approach:** MVP-first, phased implementation

---

## 1. Product Overview

MeraMunim is a lightweight, offline-first mobile application designed to help local shop owners track their **customer Udhaar (credit)** effortlessly—replacing paper notebooks that get lost or torn—while also keeping optional daily sales, expense, and report tools tucked neatly in the background.

The application defaults to **simple everyday Hindi (हिन्दी)** with a 1-tap English toggle, so local shop owners in regions like UP never struggle with English or technical jargon.

### Product Vision

Help local shop owners understand their business performance without requiring complicated accounting software or technical expertise.

### Core Principles

- Simplicity over feature richness.
- Offline-first functionality.
- Minimal user interaction.
- Mobile-first design.
- Reliable local data storage.
- No unnecessary technical complexity.

---

## 2. Target Users

**Primary user:** Owner of a local clothing retail shop.

User characteristics:

- Not particularly technical.
- Currently maintains business information manually or through basic methods.
- Wants to understand daily sales and expenses.
- Does not need a complete ERP or inventory system.
- Primarily uses an Android smartphone.

The application must be designed around the shop owner's daily routine, not around technical users.

---

## 3. Functional Scope (V2: Udhaar-First)

### Primary Module: Udhaar Khata (Home)

The main screen is the **Udhaar Khata** so the shopkeeper can record or check customer credit in seconds:

- **Total Udhaar Due (`कुल लेना है`):** Shows total money owed by all customers.
- **Customer Search & List:** Search by customer name, sorted by highest due or recent activity.
- **3-Second Quick-Add Udhaar:** Pick an existing customer or type a new customer name (+ optional phone), choose **उधार दिया (Gave)** or **पैसा मिला (Got)**, enter whole-rupee amount + optional note, and save.
- **Customer Ledger:** View all date-wise entries for a customer, edit/delete entries (with confirmation), and send a **1-tap WhatsApp payment reminder**.
- **Zero-Loss Cloud Sync:** Every customer and Udhaar entry saves locally to IndexedDB first and syncs to Neon Postgres automatically.

### Secondary Modules: अन्य हिसाब (Sales, Expenses & Reports)

Daily Sales, Individual Expenses, and Reports remain available under a secondary **अन्य हिसाब (Other Hisab)** tab so they never clutter the primary Udhaar workflow.

### Module 1: Dashboard

The dashboard provides a quick overview of business performance.

**Required information:**
- Today's total sales.
- Today's total expenses.
- Sales payment breakdown (Cash, UPI, Other).
- Total number of recorded sales and expenses today.
- Recent activity (individual sales and expenses).
- Sync status indicator (Synced / Syncing / Offline).
- Quick actions to add a sale and add an expense.

**Expected behaviour:**

Dashboard figures must update automatically whenever sales or expenses are added, edited or corrected.

### Module 2: Sales Tracking

The application should allow the shop owner to quickly log individual sales as they happen (or as lump sums at the end of the day).

**V1 sales recording approach (Quick-Add Sales Log):**

Each sale entry takes ~3 seconds and contains:

- Sale ID (UUID).
- Amount (whole rupees, integer ₹).
- Payment method (`Cash`, `UPI`, `Other`).
- Business date (`YYYY-MM-DD`, defaults to Today with a 1-tap Yesterday shortcut).
- Optional note.

Daily total sales are calculated automatically by summing all non-deleted sale entries for that date:

`Daily Total Sales = Sum of Cash + Sum of UPI + Sum of Other`

**Business rules:**

- Allow multiple sale entries per business date.
- Support backdated / next-day entry via Today / Yesterday shortcut and date picker.
- Allow editing existing entries.
- Allow deleting entries (soft-delete with confirmation).
- Show daily totals and individual entries in history.
- Support days with zero sales (no entries or explicit ₹0 entry).
- No refunds or negative sale amounts in V1.
- No heavy billing, customer details, or product/inventory selection required.

### Module 3: Expense Tracking

Allow the shop owner to record individual business expenses.

**Expense fields:**

- Expense ID (UUID).
- Expense title.
- Amount (whole rupees, integer ₹).
- Category.
- Payment method (`Cash`, `UPI`, `Other`).
- Date (`YYYY-MM-DD`).
- Optional description.

**Suggested expense categories:**

- Rent.
- Salary.
- Electricity.
- Transportation.
- Packaging.
- Maintenance.
- Other.

**Required functionality:**

- Add expenses.
- Edit expenses.
- Delete or cancel expenses with appropriate confirmation.
- View expense history.
- Filter expenses by date and category.
- Calculate daily and monthly expense totals.

Expenses should be recorded individually, not just as a daily aggregate.

### Module 4: Reports & Analytics

Provide simple business reports.

**Daily Report:**
- Total sales.
- Total expenses.
- Sales by payment method.
- Expense breakdown.
- Sales-expense difference.

**Weekly Report:**
- Weekly sales.
- Weekly expenses.
- Daily sales comparison.

**Monthly Report:**
- Monthly sales.
- Monthly expenses.
- Sales trend.
- Expense breakdown.
- Month-to-Date (MTD) comparison with previous month.

**Important calculation:**

`Sales - Expenses = Sales-Expense Difference`

This must NOT be labelled as net profit because the application does not account for inventory cost, taxes, liabilities or every business expense.

---

## 4. Application Navigation

Use a minimal 3-tab mobile bottom navigation:

1. **उधार (Udhaar)** — Home screen (Total due, customer search, quick-add Udhaar)
2. **अन्य हिसाब (Other Hisab)** — Hub for Sales, Expenses, and Reports
3. **सेटिंग्स (Settings)** — Language switch (हिन्दी / English), Shop Code, Cloud Sync, Backup & Restore

---

## 5. User Workflows

### First-Time Setup (New Shop)

1. User opens MeraMunim.
2. Application displays a welcome screen with two options: **Create New Shop** or **Restore Existing Shop**.
3. For a new shop, user enters shop name, optional owner name, and sets a 4-digit PIN.
4. Application generates a unique Shop Code (e.g., `SL-7K9P-42M`) and initializes local storage.
5. Application offers a one-time 1-tap **"Save Shop Code to WhatsApp"** button for safekeeping.
6. User lands on the dashboard.

No email, password, or OTP verification is required.

### Restore Existing Shop (New / Reset Phone)

1. User taps **"I already have a Shop Code"**.
2. User enters their Shop Code and 4-digit PIN.
3. Application verifies credentials against the cloud database and downloads all existing shop settings, sales, and expenses.
4. User lands on the dashboard with their full history.

### Quick-Add Sales Workflow

1. Open the application.
2. Tap **Add Sale** (from Dashboard or Sales tab).
3. Enter amount in whole rupees.
4. Select payment method (`Cash`, `UPI`, or `Other`).
5. Keep default date (**Today**) or tap **Yesterday** / pick another date; optionally add a note.
6. Tap Save.
7. Entry saves locally in 0ms, Dashboard/reports update immediately, and background sync pushes to cloud when online.

### Expense Workflow

1. Open the application.
2. Select Add Expense.
3. Enter expense title.
4. Select category.
5. Enter amount.
6. Select payment method.
7. Select date.
8. Save expense.
9. Dashboard and reports update automatically.

### Reports Workflow

1. Open Reports.
2. Select daily, weekly or monthly view.
3. Select the relevant date or period.
4. View calculated business metrics.
5. Review charts and summaries.

---

## 6. Technical Architecture

The application must be built as an offline-first PWA.

### Recommended Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Local Database | IndexedDB (Dexie.js) |
| Cloud Database | Neon (PostgreSQL) |
| Sync API | Lightweight Serverless API (`/api/*`) |
| Charts | Recharts |
| Offline caching | Service Worker (`vite-plugin-pwa`) |
| Application type | PWA |

Use the latest stable compatible versions when starting development.

### Architecture Principles

Use a lightweight feature-based architecture.

Suggested structure:

```text
src/
├── app/
│   ├── routes/
│   ├── providers/
│   └── layouts/
│
├── features/
│   ├── dashboard/
│   ├── sales/
│   ├── expenses/
│   ├── reports/
│   └── settings/
│
├── db/
│   ├── database.ts
│   ├── schema.ts
│   └── repositories/
│
├── components/
│   ├── ui/
│   └── shared/
│
├── services/
│   ├── analytics.service.ts
│   ├── sync.service.ts
│   └── backup.service.ts
│
├── lib/
│   └── api.ts
│
├── hooks/
├── utils/
└── types/
```

Serverless API directory (for Neon DB access):

```text
api/
├── shop/
│   ├── create.ts
│   └── verify.ts
└── sync.ts
```

Keep business logic separate from UI components.

Use repositories for database access and services for business calculations.

Avoid unnecessary abstraction and overengineering.

---

## 7. Database Requirements

Use a local-first database (IndexedDB via Dexie.js) mirrored to Neon PostgreSQL, isolated per shop via `shopCode`.

### Shop Settings

- id (UUID)
- shopCode (unique, e.g. `SL-7K9P-42M`)
- pinHash (salted hash of 4-digit PIN)
- shopName
- ownerName (optional)
- currency (`INR`)
- lastSyncedAt (optional)
- createdAt
- updatedAt

### Sales

- id (UUID)
- shopCode
- businessDate (`YYYY-MM-DD`)
- amount (whole-rupee integer)
- paymentMethod (`Cash` | `UPI` | `Other`)
- note (optional)
- isDeleted (boolean tombstone for sync)
- syncStatus (`pending` | `synced`)
- createdAt
- updatedAt

### Expenses

- id (UUID)
- shopCode
- title
- amount (whole-rupee integer)
- category
- paymentMethod (`Cash` | `UPI` | `Other`)
- expenseDate (`YYYY-MM-DD`)
- description (optional)
- isDeleted (boolean tombstone for sync)
- syncStatus (`pending` | `synced`)
- createdAt
- updatedAt

Use appropriate indexes on `shopCode`, date fields, and `updatedAt` for fast local queries and incremental sync.

### Data Integrity

- Monetary values must be validated as non-negative whole-rupee integers (`>= 0`, no decimals).
- Store business dates as plain `YYYY-MM-DD` strings in local time to avoid timezone-related date shifts.
- Dashboard metrics must be derived from non-deleted source records (`isDeleted === false`).
- Avoid storing redundant calculated totals unless there is a clear performance requirement.
- All cloud queries must scope strictly by `shopCode` after verifying `pinHash`.

---

## 8. Offline-First & Cloud Sync Requirements

Offline functionality is a core product requirement, paired with automatic background cloud synchronization to Neon PostgreSQL.

The application must:

- Load after initial installation and caching.
- Work without an internet connection.
- Save all sales and expenses locally to IndexedDB first (0ms wait).
- Allow viewing historical records and calculating reports locally offline.
- Request `navigator.storage.persist()` to protect local IndexedDB from browser eviction.
- Automatically push `pending` local changes and pull newer remote changes when internet is available.
- Support multiple independent shops in the same Neon database, strictly isolated by `shopCode` + PIN verification.
- Allow restoring a shop's full data on a new device using `shopCode` + 4-digit PIN.

### Backup and Restore

Implement local data backup.

**Export:**
- Export shop settings.
- Export daily sales.
- Export expenses.
- Generate a versioned JSON backup.

**Restore:**
- Validate backup structure.
- Validate data before importing.
- Avoid accidental overwriting.
- Ask for confirmation before replacing existing records.
- Handle incompatible backup versions safely.

Provide clear backup instructions to the shop owner.

---

## 9. UI/UX Requirements

The application is designed for non-technical users.

### Design Principles

- Mobile-first responsive layout.
- Clean and minimal interface.
- Large touch-friendly buttons.
- Simple labels.
- Clear financial figures.
- Minimal forms.
- Consistent navigation.
- Easy-to-understand charts.
- Clear success and error messages.

Avoid technical terminology in the user interface.

For example:
- Use "Today's Sales" instead of "Revenue Aggregation".
- Use "Add Expense" instead of "Create Financial Entry".
- Use "Previous Month" instead of technical reporting terminology.

Support common Android mobile screen sizes.

---

## 10. Non-Functional Requirements

### Performance

- Fast application startup.
- Lightweight bundle.
- Responsive interactions.
- Efficient date-range queries.
- No unnecessary network requests.

### Reliability

- No data loss after normal application restarts.
- Validate all financial inputs.
- Handle failed database operations.
- Provide confirmation for destructive actions.

### Privacy

- All business records remain locally stored.
- No external analytics or third-party tracking by default.
- No customer personal information is required.
- No mandatory account creation.

### Data Safety

- Provide manual backup and restore.
- Warn users that clearing browser data or uninstalling the application can remove local records.
- Never silently delete business data.

---

## 11. Out of Scope for V1

Do not implement the following:

- Inventory management.
- Product catalogue.
- Billing and invoice generation.
- Customer management (non-credit CRM) & GST invoicing.
- Staff management.
- Supplier management.
- Refunds or negative amount entries.
- GST accounting.
- Online payments.
- Role-based multi-user permissions.
- AI-based predictions.
- Advanced accounting.

These features may be considered in future versions based on actual user requirements.

---

## 12. Development Phases

The coding agent must break development into manageable phases.

### Phase 0: Project Planning & Foundation

- Review the PRD.
- Finalize architecture.
- Establish project structure.
- Define database schema.
- Define application navigation.
- Set up PWA foundation.
- Establish coding conventions.

**Deliverable:** Working project foundation and implementation plan.

### Phase 1: Core Application, Local DB & Onboarding

- Create application layout and 4-tab bottom navigation.
- Configure Dexie.js and local database schema.
- Build First-Time Setup (Shop Name + 4-digit PIN -> Shop Code + WhatsApp Share).
- Build Restore Existing Shop screen (Shop Code + PIN).
- Build reusable UI components.

**Deliverable:** Functional application shell with persistent local storage and shop onboarding.

### Phase 2: Quick-Add Sales & Expense Management

- Implement quick-add sale form (whole rupees, Cash/UPI/Other, Today/Yesterday).
- Implement sales listing (daily totals + individual entries), editing, and soft-deletion.
- Implement expense form, listing, filtering, editing, and soft-deletion.
- Ensure `YYYY-MM-DD` local date handling.

**Deliverable:** Complete local quick-add sales and expense management.

### Phase 3: Dashboard & Reports

- Implement live dashboard metrics and sync status badge.
- Implement payment breakdown.
- Implement daily, weekly, and monthly reports (with MTD comparison).
- Add charts, Indian number formatting (`₹1,25,000`), and date filters.

**Deliverable:** Functional business dashboard and analytics.

### Phase 4: Offline PWA, Neon Cloud Sync & Backup

- Configure service worker, PWA manifest, and `navigator.storage.persist()`.
- Provision Neon PostgreSQL tables and serverless `/api` endpoints (`create`, `verify`, `sync`).
- Implement `sync.service.ts` (background push/pull, Last-Write-Wins, tombstones).
- Implement JSON export/restore and 1-tap Share backup.

**Deliverable:** Installable, offline-capable, cloud-synced application with data recovery.

### Phase 5: Testing & Deployment

- Test on Android devices.
- Test different screen sizes.
- Test date boundaries.
- Test financial calculations.
- Test invalid input.
- Test data persistence.
- Test backup and restore.
- Test offline scenarios.
- Optimize application performance.
- Deploy static application.

**Deliverable:** Production-ready MeraMunim V1.

---

## 13. Acceptance Criteria

The product is considered ready when:

1. The shop owner can complete initial setup without technical assistance.
2. The owner can quickly log individual sales (and edit/delete them).
3. The owner can record individual expenses.
4. Dashboard figures update correctly.
5. Reports calculate accurate totals.
6. Historical data remains available.
7. The application works offline after installation and caching.
8. Data persists after closing and reopening the app and syncs to Neon when online.
9. Shop restore via Shop Code + PIN and JSON backup/restore work correctly.
10. The interface works comfortably on Android smartphones.
11. No email, password, or OTP is required.

---

## 14. Instructions for the Coding Agent

You are responsible for planning and implementing MeraMunim as a reliable, lightweight software product.

Follow these instructions:

1. Read and understand the entire PRD before making changes.
2. Do not immediately start implementing all features.
3. First inspect the existing repository, if one exists.
4. Identify missing requirements, technical risks and architectural decisions.
5. Prepare a detailed phase-wise development plan.
6. Break each phase into small, independently testable tasks.
7. Define expected deliverables and acceptance criteria for every phase.
8. Identify database dependencies and migration requirements.
9. Implement one phase at a time.
10. Do not proceed to the next phase without validating the current phase.
11. Avoid unnecessary libraries and dependencies.
12. Do not introduce a backend unless a requirement genuinely demands it.
13. Keep business logic separate from UI components.
14. Maintain strict TypeScript types.
15. Prioritize data integrity, offline reliability and ease of use.

### Required Initial Agent Response

Before writing code, provide:

- Understanding of the product.
- Proposed architecture.
- Project structure.
- Database schema.
- Phase-wise implementation plan.
- Task breakdown for each phase.
- Potential technical risks.
- Testing strategy.
- Any ambiguities or assumptions that need confirmation.

**Do not begin implementation until the planning phase has been reviewed and approved.**

---

## 15. Product Success Criteria

MeraMunim should succeed if the shop owner:

- Can understand the dashboard without training.
- Can record daily sales in less than one minute.
- Can add an expense in a few seconds.
- Can understand monthly business performance easily.
- Can use the application without internet.
- Can trust that their records are safely stored.

**Final Product Goal:**

Build a small, dependable and easy-to-use mobile business companion that makes daily business tracking effortless for a traditional local shop owner.

---

## 16. Future Scope & Identified Backlog

These are known gaps, scaling risks, and product opportunities identified during V1/V2 development. They will be picked up and implemented one by one in future iterations:

1. **Account Recovery (Lost Shop Code + Forgotten PIN):**
   - *Issue:* Since there is no Phone OTP login, if an owner loses their phone and didn't save their Shop Code on WhatsApp, they cannot self-recover.
   - *Future Fix:* Optional phone number / OTP recovery or secondary recovery contact.

2. **Same-Name Customer Disambiguation:**
   - *Issue:* Typing an exact duplicate name (e.g., two customers named `"Ramesh"`) without a surname or phone number can mix up their Udhaar.
   - *Future Fix:* Prompt *"Customer already exists — add to existing or create new?"* and encourage phone/nickname tags.

3. **List Pagination for Low-End (2 GB RAM) Phones:**
   - *Issue:* Rendering 1,000+ rows at once in the DOM can cause lag on budget Android phones.
   - *Future Fix:* Paginate customer and ledger lists (e.g., load latest 50 entries with a *"Load more"* button) and purge old synced `isDeleted` tombstones.

4. **Batch Sync in `api/sync.ts`:**
   - *Issue:* `api/sync.ts` currently upserts pending rows one by one; syncing 500+ offline entries at once could hit serverless timeouts.
   - *Future Fix:* Batch SQL upserts (e.g., Postgres `UNNEST` / multi-row `INSERT`) for fast bulk sync.

5. **Auto-Sync on App Open & Resume (`visibilitychange`):**
   - *Issue:* Currently syncs on save, reconnect, or manual tap—not automatically when opening the app or switching back to it.
   - *Future Fix:* Trigger background sync on mount and `visibilitychange` so multi-phone setups stay fresh automatically.

6. **Google Play Store Distribution (TWA):**
   - *Issue:* Many shopkeepers trust and search the Play Store rather than opening a browser link.
   - *Future Fix:* Wrap the PWA as a Trusted Web Activity (TWA) with PNG icons and publish **MeraMunim** on the Google Play Store.

7. **Monetization Strategy (Post-Adoption):**
   - *Rule:* Core Udhaar must remain **100% free** to compete with Khatabook.
   - *Future Revenue:* Charge for high-value upgrades as shops grow—**Multi-Staff Permissions** (staff can add entries but cannot delete), **GST Billing / Inventory**, **Automated SMS Reminders**, or **Lending / Payment Partnerships**.
