# AGENTS.md — AI Personal Finance OS

This document provides full project context, architecture, invariants, and deployment instructions for AI agents (including **Antigravity Remote Agents** on Cloud Remote).

## 1. Project Overview
**AI Personal Finance OS** is a LINE Official Account + Google Apps Script (GAS) + Google Sheets personal & company expense/income tracker powered by Gemini OCR and an interactive Live Web Dashboard.

- **Language & Style:** Always communicate with the user in polite, clear, concise **Thai**.
- **Repository:** `https://github.com/bynoty/AI-Personal-Finance-OS`
- **Google Sheet ID:** `1UeERInrj-1DBmeZmm6V2sRuEEo6kFe-xQR1L9dzNxiY`
- **Google Apps Script ID:** `1XyAAGJDyWCm3YVTFw0sq9UsYZwWTTVi6LgYVKR92Vy7Ze-FPbjEuBESz` (also in `gas/.clasp.json`)
- **Active Web App Deployment ID:** `AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr`
- **Active Web App URL:** `https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec`

> **IMPORTANT:** Always deploy updates to the **existing Deployment ID** above (`clasp deploy --deploymentId ...`) so the LINE Webhook URL and Live Dashboard URL never change.

---

## 2. Directory Structure
- `gas/` — Production Google Apps Script source code pushed via `clasp`:
  - `Code.gs`: `doGet()` (Instant HTML Shell via `HtmlService.createHtmlOutputFromFile('dashboard')`) and `doPost()` (LINE webhook router).
  - `config.gs`: `PropertiesService` secrets/settings (`SPREADSHEET_ID`, `GEMINI_API_KEY`, `LINE_CHANNEL_ACCESS_TOKEN`, `DEFAULT_CURRENCY`, `DEFAULT_ACCOUNT`, `MYR_TO_THB_RATE`) and `var BUILTIN_CURRENCIES`.
  - `sheet.gs`: All Google Sheets CRUD, `getDashboardBootstrapData(forceRefresh)` with 5-minute `CacheService` metadata cache (`FIN_META_V1`), `clearMetadataCache()`, `reorderTransactionsWeb()`, and management APIs for Accounts, Currencies, CreditCards, PaymentMethods, and Budgets.
  - `dashboard.html`: Single-file Live Dashboard UI (Tailwind + Chart.js + SortableJS) with `localStorage` stale-while-revalidate caching (`FIN_OS_DASHBOARD_CACHE_V1`), drag-to-scroll + drag-to-reorder table, custom Add/Edit/Manage/Budget modals (no native `prompt()`), multi-currency & multi-account filters, and reimbursement claim tracking.
  - `transaction.gs`: Text parser (`parseTextLocalRules`) with multi-item splitting, leading `+`/`-` overrides, Thai/English refund/income keywords (`คืนเงิน`, `โอนคืน`, `cashback`, etc.), currency & account detection.
  - `gemini.gs`: Gemini Vision OCR receipt & slip parser (detects Cash vs Credit Card, matches card last-4 digits against `CreditCards` sheet, detects currency & line items).
  - `flex.gs` & `line.gs`: LINE Flex Message v2 digital receipts, quick-entry cards, summary cards, and 10-button Quick Reply bar.
  - `drive.gs`: Saves receipt images to Google Drive.
  - `utils.gs`, `validation.gs`: Shared helpers & payload validation.
- `scripts/sync-gas-templates.cjs`: Synchronizes all files in `gas/` into `src/data/gasTemplates.ts`.
- `src/`: React + Vite frontend preview/documentation app (`npm run lint` runs `tsc --noEmit`).
- `.github/workflows/deploy-gas.yml`: Automated CI check + `clasp push` + `clasp deploy` on push to `main`.

---

## 3. Google Sheets Schema
1. **`Transactions` (23 columns):**
   `ID | Date | Time | Type | Amount | Merchant | Branch | Category | Wallet | PaymentMethod | Description | Remark | Subtotal | Discount | VAT | Total | AttachmentURL | Source | CreatedAt | Currency | Account | ClaimStatus | CardName`
2. **`Items`:** `TransactionID | ItemName | Qty | Price`
3. **`Accounts`:** `Name | Emoji | Description | IsDefault` (defaults: `Personal`, `Company`)
4. **`Currencies`:** `Code | Symbol | Flag | Name | RateToTHB` (defaults: `THB`, `MYR`)
5. **`CreditCards`:** `Name | Last4 | Bank | BillingDay | DueDay | CreditLimit | RemindDaysBefore`
6. **`CardPayments`:** `CardName | BillingMonth | PaidAmount | PaidDate | Status | Note`
7. **`PaymentMethods`:** `Name | Label | Icon`
8. **`Budgets`:** `Category | MonthlyLimit`

---

## 4. Critical Engineering Invariants (Do Not Break)
1. **No blocking scriptlets in `gas/dashboard.html`:**
   - Never re-introduce `<?!= ... ?>` scriptlets in `gas/dashboard.html`, and keep `Code.gs` using `HtmlService.createHtmlOutputFromFile('dashboard')`. All data loads asynchronously via `google.script.run.getDashboardBootstrapData(...)`.
2. **Invalidate `CacheService` on every metadata mutation:**
   - Any function that adds, edits, or deletes rows in `Accounts`, `Currencies`, `CreditCards`, or `PaymentMethods` **must** call `clearMetadataCache()`.
3. **Prevent Google Sheets auto-date conversion & timezone drift:**
   - Always format Merchant, Date, and Time cells as Plain Text (`@`) before writing (prevents `"7-11"` from becoming `"7/11/2026"`).
   - Always read with `getDisplayValues()` (not `getValues()`) when reordering or returning rows so dates never shift backward by 1 day.
4. **GAS global scope compatibility:**
   - Use `var` (not `const`) for top-level shared globals across `.gs` files (e.g., `var BUILTIN_CURRENCIES` in `gas/config.gs`).
5. **LINE Flex Message v2 strictness:**
   - Never use `margin: 'xxs'` or vertical `filler` components (LINE API rejects them with HTTP 400).
6. **No native browser `prompt()` in `dashboard.html`:**
   - GAS web apps run inside a sandboxed `script.googleusercontent.com` iframe; always use the custom in-page modals (`manageModal`, `budgetModal`, `txModal`).
7. **Keep `src/data/gasTemplates.ts` synchronized:**
   - After **any** edit inside `gas/`, always run `node scripts/sync-gas-templates.cjs` and commit the updated `src/data/gasTemplates.ts`.

---

## 5. Mandatory Verification Before Commit / Push
Run these checks before committing changes:
```bash
# 1. Verify JS syntax of all .gs files & dashboard.html inline script (and 0 scriptlets)
node -e "
const fs = require('fs');
const html = fs.readFileSync('gas/dashboard.html', 'utf8');
if (html.includes('<?') || html.includes('?>')) throw new Error('Scriptlet found in dashboard.html');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].filter(m => !m[0].includes('src='));
scripts.forEach((m, i) => new Function(m[1]));
fs.readdirSync('gas').filter(f => f.endsWith('.gs')).forEach(f => new Function(fs.readFileSync('gas/' + f, 'utf8')));
console.log('GAS syntax check PASSED');
"

# 2. Sync GAS templates into src/data/gasTemplates.ts
node scripts/sync-gas-templates.cjs

# 3. TypeScript lint check
npm run lint
```

---

## 6. Deployment Workflow
- **From Cloud Remote / Antigravity Remote Agents (Recommended):**
  - Commit verified changes and push (or merge PR) to `main`.
  - GitHub Actions (`.github/workflows/deploy-gas.yml`) will automatically run verification, `clasp push -f`, and `clasp deploy` to Deployment ID `AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr` using the `CLASPRC_JSON` repository secret.
- **From a local machine with `clasp` logged in:**
  ```bash
  cd gas
  clasp push -f
  clasp deploy --deploymentId AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr --description "<short summary>"
  ```
