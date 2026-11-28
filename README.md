<div align="center">

# InvoicePro

### Free, 100% Offline GST Billing, POS, Inventory & Accounting Software for Windows & Web

[![Download Windows Installer](https://img.shields.io/badge/Download%20for%20Windows-InvoicePro--Setup--0.1.0--x64.exe-35634b?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest/download/InvoicePro-Setup-0.1.0-x64.exe)
[![GitHub Release](https://img.shields.io/github/v/release/Tusharjain-19/Invoice-Pro?style=for-the-badge&label=Latest%20Release&color=1f6feb)](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest)
[![100% Offline](https://img.shields.io/badge/Mode-100%25%20Offline-2e7d32?style=for-the-badge&logo=shield&logoColor=white)](#-offline-architecture--privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-0969da?style=for-the-badge)](LICENSE)

[![Website](https://img.shields.io/badge/Developer-Tusharjain.in-111827?style=flat-square&logo=googlechrome&logoColor=white)](https://Tusharjain.in)
[![GitHub Repo](https://img.shields.io/badge/Source-GitHub-24292f?style=flat-square&logo=github&logoColor=white)](https://github.com/Tusharjain-19/Invoice-Pro)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20(x64)%20%7C%20Web-0078D6?style=flat-square&logo=microsoft&logoColor=white)](#-download-software)

</div>

---

**InvoicePro** is an open-source, local-first GST billing, inventory management, and business accounting suite designed for Indian retail stores, wholesalers, electronics shops, and service businesses.

It runs as a **native Windows desktop application (`.exe`)** with an embedded localhost server (`127.0.0.1:43817`) and **also runs as a modern web app**. All invoices, customer ledgers, products, stock logs, loans, expenses, and backups stay strictly on your own device — **no cloud dependency, no subscriptions, no telemetry, and no internet connection required**.

---

## ⬇️ Download Software

| Package | Direct Link | Description |
|---------|-------------|-------------|
| **Windows Installer (`.exe`)** | [**Download `InvoicePro-Setup-0.1.0-x64.exe`**](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest/download/InvoicePro-Setup-0.1.0-x64.exe) | Full offline NSIS installer for Windows 10/11 (64-bit) with EULA, Privacy Policy, MIT License, Desktop icon prompt, and safe in-place updates |
| **GitHub Releases** | [**All Releases & Release Notes**](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest) | Release page with installer downloads and changelogs |
| **Source Archive (`.zip`)** | [**Download Source Code ZIP**](https://github.com/Tusharjain-19/Invoice-Pro/archive/refs/heads/main.zip) | Full source code for local builds and web deployment |

> **Windows SmartScreen Note:** Because InvoicePro is free, open-source software without a paid commercial code-signing certificate, Windows SmartScreen may display an *"Unrecognized app"* prompt on first run. Click **"More info" → "Run anyway"** to install, or build the `.exe` directly from source using the instructions below.

---

## 🛠️ Technologies Used

### Core Stack Logos

<p align="left">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Electron_45-191970?style=for-the-badge&logo=electron&logoColor=9FEAF9" alt="Electron 45" />
  <img src="https://img.shields.io/badge/Node.js_22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
</p>

<p align="left">
  <img src="https://img.shields.io/badge/Radix_UI-161618?style=for-the-badge&logo=radixui&logoColor=white" alt="Radix UI" />
  <img src="https://img.shields.io/badge/Dexie_IndexedDB-4E5EE4?style=for-the-badge&logo=databricks&logoColor=white" alt="Dexie IndexedDB" />
  <img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white" alt="Zustand" />
  <img src="https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/PowerShell-5391FE?style=for-the-badge&logo=powershell&logoColor=white" alt="PowerShell" />
  <img src="https://img.shields.io/badge/NSIS_Installer-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="NSIS Installer" />
</p>

<p align="left">
  <img src="https://img.shields.io/badge/Java_17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17" />
  <img src="https://img.shields.io/badge/Spring_Boot_3.2-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Apache_Maven-C71A36?style=for-the-badge&logo=apachemaven&logoColor=white" alt="Maven" />
  <img src="https://img.shields.io/badge/PostgreSQL-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

### Technology Matrix

| Layer | Technologies & Libraries | Role in InvoicePro |
|-------|--------------------------|--------------------|
| **Desktop Shell** | **Electron 45**, **electron-builder**, **NSIS**, **PowerShell** | Standalone offline Windows `.exe`, installer wizard, EULA/Privacy pages, local file system backups, hardware permissions |
| **Application Framework** | **Next.js 16** (standalone), **React 19**, **TypeScript 5** | Full-stack UI routing, SSR/static pre-rendering, embedded local production server on `127.0.0.1:43817` |
| **UI & Design System** | **Tailwind CSS 4**, **Radix UI**, **Lucide React**, **Framer Motion**, **Sonner** | Responsive warm-ledger light/dark/midnight themes, accessible dialogs/tabs/selects, toast alerts |
| **Local Database & State** | **Dexie.js** (IndexedDB), **Zustand** | High-speed local persistence (`BillFlowDB`) for invoices, products, customers, suppliers, loans, coupons, and settings |
| **Documents & Data** | **@react-pdf/renderer**, **SheetJS (`xlsx`)**, **JsBarcode**, **QRCode.react**, **JSZip**, **Recharts** | GST invoice PDFs, Excel bulk import/export, 1D/2D barcodes, UPI QR codes, analytics charts |
| **Hardware Printing & Scanning** | **WebUSB**, **Web Bluetooth**, **Web Serial**, **ESC/POS**, **TSPL**, **HID Keyboard Wedge** | Multi-printer routing (Barcode label, 58/80mm thermal receipt, A4 Windows printer) + USB/Wireless/Serial barcode scanners |
| **Backend Verification** | **Java 17**, **Spring Boot 3.2**, **H2**, **PostgreSQL**, **JUnit 5** | Reference GST calculation service & automated unit test verification (`backend/`) |

---

## ✨ Complete Feature Overview

### 1. GST Billing, Invoicing & 7 Enterprise Templates
- **Invoice Types:** Tax Invoice (B2B/B2C), Retail Invoice, Quotation / Estimate, Proforma Invoice, Purchase Order (with 1-click PO-to-Stock conversion).
- **Automatic GST Engine:** Computes **CGST + SGST** (intra-state) or **IGST** (inter-state) per line item, supports tax-inclusive & reverse-charge modes, round-off, and grand-total override.
- **7 Built-in Invoice Templates:** Premium Executive, Tata-Style Industrial GST, Amazon-Style E-Commerce, LTIMindtree Corporate, Unilever Boxed Grid, ITC Logistics, and Big Bazaar Retail Receipt.
- **Payments & NPCI Guardrails:** Supports single and split payments (**Cash, UPI, Card, Bank Transfer, Cheque, Credit, Store/Partner EMI**) with automatic NPCI ₹1,00,000 UPI limit enforcement.
- **PDF, Print & Optional WhatsApp:** Generate vector PDFs offline, print directly to thermal/A4 printers, or optionally share payment/Khata reminders via `wa.me` in your external browser.

### 2. Inventory, HSN Tracking & Barcode Sticker Generator
- Track SKU, HSN/SAC codes, purchase/selling/MRP prices, batch numbers, expiry dates, and minimum stock alerts.
- Bulk upload products and expenses from `.xlsx` spreadsheets (`Electronic_Shop_Products_Upload.xlsx`, `Electronic_Shop_Expenses_Upload.xlsx`, `Electronic_Shop_Master_Data.xlsx`).
- **Barcode & Price Sticker Studio (`/products/barcodes`):** Design and print **50×25mm thermal label rolls** (native TSPL) or **A4 24-Up / 40-Up sticker sheets**.

### 3. Multi-Printer Routing & Hardware Barcode Scanner Support
Open **Printers & Barcode Scanner** from the top header printer button (`Alt + H`), **Create Invoice**, **Barcode Stickers**, or **Settings → System & Backup**:
- **Barcode / Label Printer:** Assign a dedicated Windows printer (with optional **Direct Silent Print**), or connect via **WebUSB**, **Web Bluetooth**, or **Web Serial (COM)** for TSPL thermal rolls.
- **Invoice / Receipt Printer:** Route 58mm/80mm thermal receipts or A4 GST invoices to a separate Windows printer or ESC/POS device with **auto-cut paper** and **cash drawer kick**.
- **Hardware Barcode Scanner:**
  - **USB / 2.4G / Bluetooth HID Scanners:** Global rapid-keystroke listener automatically captures barcodes ending in `Enter` during invoice creation, plays a Web Audio confirmation beep, and adds/increments matching SKUs.
  - **Serial / COM Scanners:** Connect RS-232 / USB-COM scanners via Web Serial and test barcodes live in the Scanner tab.

### 4. Offline Backup Folder, 24-Hour Auto-Backup & Monthly Growth Reports
- **First-Launch Backup Folder Prompt:** On desktop startup, InvoicePro asks you to choose or confirm a dedicated local backup folder (default: `Documents\InvoicePro`).
- **24-Hour Auto-Backups:** Automatically writes full validated JSON database snapshots to `<BackupFolder>\daily-backups\invoicepro-daily-YYYY-MM-DD.json` (retaining the latest 30 daily snapshots).
- **New Month Auto-Archive & Growth Recap:** At the start of every new calendar month, InvoicePro automatically archives `<BackupFolder>\monthly-backups\invoicepro-monthly-YYYY-MM.json` and displays a **Monthly Growth Recap** comparing Revenue, Net Profit, GST Collected, Invoice Count, New Customers, and Top Selling Product against the prior month.
- **Manual Snapshot & Safe Restore:** Export/import complete JSON backups anytime from **Settings → System & Backup** with transactional rollback protection.

### 5. Customer Khata, Suppliers, Loans/EMI, Expenses & Analytics
- **Customer Directory & Khata:** Auto-saves walk-in/B2B buyers, extracts PAN from 15-digit GSTIN, tracks pending dues, and manages coupon/loyalty discounts.
- **Loans & EMI:** Store EMI and Finance Partner tracking with interest calculation (flat/reducing) and installment schedules.
- **Expenses, Accounts & Reports:** Categorized expense logging, GST tax liability matrix, cash flow trends, profit margins, inventory velocity, and customer aging analytics.

---

## 📖 How to Use InvoicePro (Step-by-Step Guide)

### Step 1 — First Launch & Store Setup
1. Launch **InvoicePro** from your Desktop icon or Start Menu (or open `http://localhost:3000` in Web mode).
2. On first desktop launch, confirm or browse to your **Offline Backup Folder** (recommended: `Documents\InvoicePro`). InvoicePro automatically creates `daily-backups\`, `monthly-backups\`, and `pre-update-backups\` inside it.
3. Press **`Alt + ,`** (or click **Settings**) and configure:
   - **Store Info:** Business Name, 15-digit GSTIN, State (used for CGST+SGST vs. IGST), Address, Phone, Store Logo, and Official Signature.
   - **Bank & UPI:** Bank Name, Account Number, IFSC, and UPI ID (auto-generates UPI payment QR codes on invoices).
   - **Templates & Themes:** Choose from **7 GST invoice templates** and Light, Dark, or Midnight theme.

### Step 2 — Add Inventory & Print Barcode Labels
1. Press **`Alt + P`** to open **Products & Inventory**.
2. Click **Add Product** (or bulk import from Excel using `Electronic_Shop_Products_Upload.xlsx` as a template) with SKU/Barcode, HSN code, Purchase Price, Selling Price, MRP, GST %, and Minimum Stock alert threshold.
3. Press **`Alt + B`** to open **Barcode Stickers** (`/products/barcodes`), queue products, select **50×25mm Thermal Roll** or **A4 24/40-Up Sheet**, and click **Print**.

### Step 3 — Create GST Invoices & Fast Billing
1. Press **`Alt + N`** from anywhere to open **Create Invoice** (`/invoices/create`).
2. Select Invoice Type (**Tax Invoice**, **Retail Invoice**, **Quotation**, **Proforma**, or **Purchase Order**) and **B2C / B2B** mode.
3. Press **`F4`** to enter or select a Customer (existing customers auto-fill Phone, Address, State & GSTIN; new customers auto-save to the directory).
4. **Add Items Fast:**
   - **With a Barcode Scanner:** Scan any product barcode anywhere on the page — InvoicePro beeps and adds/increments the item automatically.
   - **With Keyboard:** Press **`F2`**, type product name or SKU, and press **`Enter`**.
5. Choose payment mode (**Cash, UPI, Card, Bank Transfer, Cheque, Credit, or Split / EMI**), apply any discount or coupon, and press **`Ctrl + S`** or **`F9`** to save and print.

### Step 4 — Customers (Khata), Suppliers, Loans & Expenses
- **Customers (`Alt + C`):** View customer ledger (Khata), track pending credit balances, and send optional WhatsApp payment reminders.
- **Suppliers (`Alt + S`):** Manage vendors, track purchase bills, convert Purchase Orders into live stock, and re-order low-stock items.
- **Loans & EMI (`Alt + L`):** Track store EMI plans and third-party finance partners with installment due dates.
- **Expenses (`Alt + E`):** Log daily shop expenses manually or via Excel (`Electronic_Shop_Expenses_Upload.xlsx`).
- **Reports & Accounts (`Alt + R`):** Inspect GST Tax Liability (CGST/SGST/IGST), Profit & Loss, Cash Flow, Inventory Velocity, and Customer Aging.

### Step 5 — Hardware Setup (Multiple Printers & Barcode Scanners)
1. Press **`Alt + H`** (or click the **Printer icon** in the top bar) to open **Printers & Barcode Scanner**.
2. **Barcode Printer tab:** Select your dedicated label printer (Windows printer or WebUSB/Bluetooth/Serial) and media size.
3. **Invoice Printer tab:** Assign your 58mm/80mm thermal receipt printer or A4 laser printer, and optionally toggle **Direct Silent Print** + **Auto-cut / Cash Drawer Kick**.
4. **Barcode Scanner tab:** Enable HID Keyboard-Wedge or Serial COM mode, adjust beep/duplicate increment settings, and test a live scan in the test box.

### Step 6 — Backups, Monthly Growth & Safe Restores
- **Automatic 24h Backups:** While using the desktop app, InvoicePro saves a rotating daily snapshot every 24 hours into `<BackupFolder>\daily-backups\`.
- **New Month Growth Recap:** At the start of each month, InvoicePro archives `<BackupFolder>\monthly-backups\invoicepro-monthly-YYYY-MM.json` and shows a Month-over-Month Growth popup (Revenue, Net Profit, GST, Invoices, Top Product).
- **Manual Backup & Restore:** Go to **Settings → System & Backup** to download a `.json` snapshot or restore a previous backup safely.

---

## ⌨️ Keyboard Shortcuts (Offline App & Web Browser)

Unified keyboard shortcuts work identically in **InvoicePro Desktop (`.exe`)** and **Web Browser**. Press **`F1`** or **`Ctrl + /`** (or **`?`** outside inputs) anytime to view the interactive cheat sheet.

### Global & Navigation Shortcuts

| Shortcut | Alternate | Action |
|----------|-----------|--------|
| `Ctrl + K` / `Cmd + K` | — | Open Global Search (pages, products, customers, invoices) |
| `F1` | `Ctrl + /` or `?` | Open / Close Keyboard Shortcuts Cheat Sheet |
| `Alt + H` | — | Open Printers & Barcode Scanner Hardware Hub |
| `Ctrl + B` | — | Collapse / Expand Sidebar |
| `Alt + D` | — | Go to **Dashboard** |
| `Alt + N` | `Ctrl + Shift + N` | Go to **Create New Invoice** |
| `Alt + I` | — | Go to **All Invoices** |
| `Alt + P` | `Ctrl + Shift + P` | Go to **Products & Inventory** |
| `Alt + B` | — | Go to **Barcode Stickers** |
| `Alt + C` | `Ctrl + Shift + C` | Go to **Customers** |
| `Alt + S` | `Ctrl + Shift + S` | Go to **Suppliers** |
| `Alt + E` | `Ctrl + Shift + E` | Go to **Expenses** |
| `Alt + L` | `Ctrl + Shift + L` | Go to **Loans & EMI** |
| `Alt + R` | `Ctrl + Shift + R` | Go to **Reports & Analytics** |
| `Alt + ,` | `Alt + G` | Go to **Settings & Backups** |
| `Esc` | — | Close open modals, search, or dropdowns |

### Billing & Invoice Creation Shortcuts (`/invoices/create`)

| Shortcut | Alternate | Action |
|----------|-----------|--------|
| `F2` | — | Focus Product / Barcode Search box |
| `F4` | — | Focus Customer Name field |
| `Ctrl + S` | `F9` | Save & Finalize Invoice |
| `Ctrl + P` | — | Print Current Invoice / View |
| `Enter` (in product search) | — | Add or increment matching SKU / barcode in cart |

---

## 🖥️ Windows Installer, Agreements & Safe Updates

The NSIS setup wizard (`InvoicePro-Setup-0.1.0-x64.exe`) guides users through:
1. **Welcome Screen:** Overview of offline capabilities and author info (`Tusharjain.in`).
2. **End User License Agreement (EULA) & MIT License:** Displayed via `license.txt` (with copies installed to `resources\legal\LICENSE-AND-EULA.txt`).
3. **Choose Install Location:** Per-user installation by default (no administrator rights required).
4. **Privacy Policy & Offline Data Agreement:** Dedicated acceptance step (`privacy-policy.txt`, also saved to `resources\legal\PRIVACY-POLICY.txt` and viewable inside **Settings → Privacy & License**).
5. **Shortcuts & Desktop Icon Prompt:** Lets the user choose whether to create a **Desktop shortcut icon** and **Start Menu shortcut**.
6. **Safe In-Place Updates:** Re-running the installer detects an existing installation, informs the user it is updating, **preserves all IndexedDB & LocalStorage business records**, and automatically writes a **pre-update safety backup** into `pre-update-backups\`.

### System Requirements
- **Operating System:** Windows 10 or Windows 11 (64-bit x64)
- **Memory:** 4 GB RAM minimum
- **Storage:** ~350 MB free disk space
- **Network:** **Not required** (100% offline operation)

---

## 🔐 Offline Architecture & Privacy

```
InvoicePro Desktop (Electron 45 Shell)
├── Main Process (windows/electron/main.cjs)
│   ├── Forks embedded Next.js standalone server on 127.0.0.1:43817
│   ├── Blocks all outbound web requests in session.webRequest.onBeforeRequest
│   ├── Pre-update safety backup + desktop-config.json manager
│   ├── IPC bridge (preload.cjs) for Backup Folder, System Printers & Silent Print
│   └── Hardware permissions for WebUSB, Web Bluetooth & Web Serial
├── Renderer (Chromium BrowserWindow — contextIsolation + sandbox enabled)
│   ├── React 19 UI + Radix UI + Tailwind CSS 4
│   ├── IndexedDB (Dexie BillFlowDB) stored locally in %APPDATA%\InvoicePro
│   └── Auto-Backup Scheduler (24h daily + Monthly Growth Recap)
└── NSIS Installer (windows/assets/nsis-include.nsh)
    ├── EULA & MIT License page + Privacy Policy acceptance page
    ├── Desktop & Start Menu shortcut selection prompt
    └── Safe update detection + database-preserving uninstaller
```

- **No Telemetry or Cloud Sync:** Zero analytics, tracking pixels, license servers, or user accounts.
- **Localhost Isolation:** The embedded server binds strictly to `127.0.0.1`.
- **Optional External Sharing:** Clicking a WhatsApp link (`https://wa.me/...`) is strictly user-initiated and opens in your external system browser.

---

## 🔨 Building from Source

### Prerequisites
- **Node.js 22+** (for Next.js + Electron + NSIS packaging on Windows)
- **Java 17+ & Maven** (optional, only for running the Spring Boot GST verification suite in `backend/`)

### Build the Windows Installer (`.exe`)
```powershell
git clone https://github.com/Tusharjain-19/Invoice-Pro.git
cd Invoice-Pro

# Runs dependency install, Next.js standalone build, runtime packaging, icon generation & NSIS build
npm run desktop:build
```

Generated outputs in `dist/`:
- **Installer:** `dist/InvoicePro-Setup-0.1.0-x64.exe`
- **Portable App:** `dist/win-unpacked/InvoicePro.exe`

### Run Web Mode (Development)
```powershell
npm ci
npm run dev
```
Open `http://localhost:3000` in your browser.

### Run Backend GST Tests (Optional)
```powershell
cd backend
.\run-tests.bat
```

---

## 📁 Complete File & Directory Structure

### 1. Repository Source Tree

```
Invoice-Pro/
├── src/
│   ├── app/                              # Next.js App Router pages & API endpoints
│   │   ├── api/health/route.ts           # Local health check (127.0.0.1:43817/api/health)
│   │   ├── accounts/page.tsx             # Accounts & GST tax ledger overview
│   │   ├── coupons/page.tsx              # Promotional coupons & WhatsApp offers
│   │   ├── customers/page.tsx            # Customer directory & Khata balances
│   │   ├── expenses/page.tsx             # Business expense tracking & Excel upload
│   │   ├── invoices/
│   │   │   ├── page.tsx                  # Invoices register, search, cancel & print
│   │   │   ├── create/page.tsx           # GST billing screen, split/EMI & scanner billing
│   │   │   └── [id]/page.tsx             # Invoice viewer, PDF download & print layout
│   │   ├── loans/page.tsx                # Store EMI & finance loan management
│   │   ├── pos/page.tsx                  # Legacy POS route redirect -> /invoices/create
│   │   ├── products/
│   │   │   ├── page.tsx                  # Inventory catalog, stock logs & Excel import
│   │   │   └── barcodes/page.tsx         # Barcode & price sticker studio (TSPL / A4)
│   │   ├── reports/page.tsx              # Sales, GST, profit & aging analytics
│   │   ├── settings/page.tsx             # Store info, bank/UPI, templates, backup & legal
│   │   ├── suppliers/page.tsx            # Supplier directory & purchase orders
│   │   ├── globals.css                   # Tailwind CSS 4 theme tokens & print styles
│   │   ├── layout.tsx                    # Root layout & metadata
│   │   └── page.tsx                      # Main business dashboard
│   ├── components/
│   │   ├── dashboard/                    # KPI cards, charts, aging & growth widgets
│   │   ├── invoice-templates/            # 7 GST invoice template renderers
│   │   ├── layout/                       # AppShell (shortcuts), Header, Sidebar, Logo
│   │   ├── shared/                       # GlobalSearch, KeyboardShortcutsModal,
│   │   │                                 # MultiPrinterModal, AutoBackupAndGrowthModal, ConfirmDialog
│   │   └── ui/                           # Reusable Radix UI + Tailwind primitives
│   ├── db/index.ts                       # Dexie IndexedDB schema (BillFlowDB) & seed defaults
│   ├── lib/
│   │   ├── autoBackupManager.ts          # 24h auto-backup & monthly growth engine
│   │   ├── databaseBackup.ts             # Validated JSON snapshot export/restore
│   │   ├── printerService.ts             # ESC/POS, TSPL, WebUSB/BT/Serial & HID scanner
│   │   ├── gstCompliance.ts              # E-Way Bill & E-Invoice JSON schema helpers
│   │   ├── analyticsHelper.ts            # Payment modes & dashboard calculations
│   │   ├── couponAutomation.ts           # Coupon eligibility & validation
│   │   ├── emiAutomation.ts              # EMI schedule & reminders
│   │   └── invoice/                      # GST calculator, number generator, HTML & PO helpers
│   ├── store/                            # Zustand stores (useAppStore, useSettingsStore)
│   └── types/                            # TypeScript domain models & desktop.d.ts IPC types
├── windows/
│   ├── electron/
│   │   ├── main.cjs                      # Electron main process, offline firewall, IPC & printers
│   │   └── preload.cjs                   # Sandboxed contextBridge API (window.invoiceProDesktop)
│   ├── assets/
│   │   ├── license.txt                   # End User License Agreement (EULA) & MIT License
│   │   ├── privacy-policy.txt            # Privacy Policy & Offline Data Agreement
│   │   └── nsis-include.nsh              # Custom NSIS pages (Privacy, Desktop Icon, Updates)
│   ├── scripts/
│   │   ├── build-installer.ps1           # Full automated Windows build pipeline
│   │   ├── prepare-runtime.ps1           # Copies Next.js standalone + static/public to runtime/app
│   │   ├── new-icon.ps1                  # Generates InvoicePro.ico
│   │   └── create-sidebar-bitmap.ps1     # Generates NSIS installer sidebar BMP
│   ├── package.json                      # Electron & electron-builder NSIS configuration
│   └── package-lock.json
├── backend/                              # Optional Java 17 Spring Boot GST calculation service & tests
├── public/                               # App manifest, SVG icon & static template assets
├── .github/workflows/                    # CI & automated Windows release workflows
├── Electronic_Shop_Master_Data.xlsx      # Sample master spreadsheet
├── Electronic_Shop_Products_Upload.xlsx  # Sample bulk product import sheet
├── Electronic_Shop_Expenses_Upload.xlsx  # Sample bulk expense import sheet
├── .gitignore                            # Git safety exclusions (builds, secrets, backups)
├── LICENSE                               # MIT License
├── package.json                          # Frontend dependencies & scripts
└── README.md                             # Project documentation
```

### 2. Runtime & Data Folders on User's Windows PC (Never Tracked in Git)

```
%APPDATA%\InvoicePro\
├── IndexedDB\                            # Business database (BillFlowDB)
├── Local Storage\                        # UI preferences & printer settings
├── desktop-config.json                   # Chosen backup folder & auto-backup timestamps
├── runtime\<version>\                    # Cached standalone Next.js runtime
├── logs\server.log                       # Local server startup diagnostics
└── pre-update-backups\                   # Automatic safety snapshots created before updates

<Chosen Backup Folder> (Default: %USERPROFILE%\Documents\InvoicePro\)
├── daily-backups\                        # Automatic 24h JSON snapshots (keeps latest 30)
├── monthly-backups\                      # Monthly archive + growth summary JSONs
├── manual-backups\                       # On-demand backups saved from Settings
└── pre-update-backups\                   # Safety copies captured during installer updates
```

---

## 👤 About the Author & License

- **Created by:** **Tushar Jain**
- **Website:** [**https://Tusharjain.in**](https://Tusharjain.in)
- **GitHub:** [**https://github.com/Tusharjain-19/Invoice-Pro**](https://github.com/Tusharjain-19/Invoice-Pro)
- **License:** Distributed under the **[MIT License](LICENSE)** — free for personal and commercial use.
