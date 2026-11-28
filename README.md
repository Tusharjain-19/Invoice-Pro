# InvoicePro

**Free, Fully Offline GST Invoicing, POS, Inventory & Accounting Software for Windows & Web**

[![Download Windows Installer](https://img.shields.io/badge/Download%20for%20Windows-InvoicePro--Setup--0.1.0--x64.exe-35634b?style=for-the-badge&logo=windows)](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest/download/InvoicePro-Setup-0.1.0-x64.exe)
[![GitHub Releases](https://img.shields.io/github/v/release/Tusharjain-19/Invoice-Pro?style=for-the-badge&label=Latest%20Release)](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

Created by **[Tushar Jain](https://Tusharjain.in)** · Source Code on **[GitHub](https://github.com/Tusharjain-19/Invoice-Pro)** · **MIT License**

InvoicePro is an open-source, local-first desktop and web application built for Indian retail, wholesale, electronics, and service businesses. Create GST-compliant invoices, print barcode stickers, scan products with hardware barcode scanners, manage customer Khata, track suppliers, expenses, and EMI/loans, and automate daily/monthly local backups — **100% offline with zero cloud lock-in**.

---

## ⬇️ Download Software

| Download Option | Link | Details |
|-----------------|------|---------|
| **Windows Installer (`.exe`) — Direct Download** | [**Download `InvoicePro-Setup-0.1.0-x64.exe`**](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest/download/InvoicePro-Setup-0.1.0-x64.exe) | Full offline NSIS installer for Windows 10/11 (64-bit) with EULA, Privacy Policy, MIT License & Desktop icon option |
| **All Releases & Release Notes** | [**GitHub Releases Page**](https://github.com/Tusharjain-19/Invoice-Pro/releases/latest) | View all versions, release notes, and installers |
| **Source Code Archive (`.zip`)** | [**Download Source Code ZIP**](https://github.com/Tusharjain-19/Invoice-Pro/archive/refs/heads/main.zip) | Complete source code for building locally or running in Web mode |

> **Windows SmartScreen Notice:** Because this open-source project does not use a paid EV code-signing certificate, Windows SmartScreen may show an "Unrecognized app" prompt. Click **"More info" → "Run anyway"** to proceed, or build the `.exe` directly from source using the build command below.

---

## ✨ Complete Feature Suite

| Category | Capabilities |
|----------|--------------|
| 📄 **GST Billing & Invoices** | Tax invoices, Retail bills, Quotations, Proforma, Purchase Orders; automatic CGST, SGST & IGST calculation; 7 professional templates (Premium, Tata, Amazon, LTIMindtree, Unilever, ITC, Big Bazaar); PDF download, WhatsApp sharing, split payments (Cash/UPI/Card/Credit/EMI), and NPCI UPI ₹1,00,000 limit checks |
| 📦 **Inventory & Barcodes** | HSN/SAC codes, SKU management, low-stock & expiry alerts, stock movement logs, batch Excel import/export, and a **Barcode & Price Sticker Generator** (50×25mm thermal rolls + A4 24-Up / 40-Up sheets) |
| 🖨️ **Multi-Printer & Scanner Hardware** | Assign separate **Barcode Label**, **Thermal Receipt (58mm/80mm)**, and **A4 Windows Printers** (with optional silent print), plus **WebUSB, Web Bluetooth, Web Serial (COM), and USB/Wireless HID Barcode Scanner** auto-add support |
| 💾 **Offline Backup Folder & Growth** | Desktop first-launch prompt to choose a local **InvoicePro Backup Folder** (`Documents\InvoicePro` or custom); **automatic 24-hour daily backups** (30-day rotation), **new-month automatic archive + Month-over-Month Growth Recap**, and **pre-update safety backups** |
| 👥 **Customer Khata & CRM** | GSTIN validation with auto PAN extraction, customer ledger & payment reminders, loyalty coupons & offers |
| 🚚 **Suppliers & Purchases** | Supplier directory, purchase orders, PO-to-stock conversion, and instant WhatsApp re-order links |
| 🏦 **Loans, EMI & Expenses** | Store EMI & Finance Partner tracking, installment schedules, business expense categorization, and Accounts & Tax overview |
| 📊 **Reports & Analytics** | Sales trends, cash flow, profit margins, tax liability matrix, inventory velocity, and customer aging reports |
| ⌨️ **Unified Keyboard Shortcuts** | Works seamlessly across both the **Offline Windows Desktop App** and **Web Browser** (see table below) |
| 🔐 **100% Offline & Private** | Runs on `127.0.0.1:43817` (localhost only), blocks outbound network requests inside the app, zero telemetry, zero accounts |

---

## ⌨️ Keyboard Shortcuts (Offline App & Webpage)

Press **`F1`** or **`Ctrl + /`** (or **`?`** outside text inputs) anywhere in InvoicePro to open the interactive shortcuts cheat sheet.

### Global & Navigation Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + K` / `Cmd + K` | Open Global Search (pages, products, customers, invoices) |
| `F1` or `Ctrl + /` | Open / Close Keyboard Shortcuts Cheat Sheet |
| `Alt + H` | Open Printers & Barcode Scanner Hardware Hub |
| `Ctrl + B` | Collapse / Expand Sidebar |
| `Alt + D` | Go to **Dashboard** |
| `Alt + N` (or `Ctrl + Shift + N`) | Go to **Create New Invoice** |
| `Alt + I` | Go to **Invoices List** |
| `Alt + P` (or `Ctrl + Shift + P`) | Go to **Products & Inventory** |
| `Alt + B` | Go to **Barcode Stickers** |
| `Alt + C` (or `Ctrl + Shift + C`) | Go to **Customers** |
| `Alt + S` (or `Ctrl + Shift + S`) | Go to **Suppliers** |
| `Alt + E` (or `Ctrl + Shift + E`) | Go to **Expenses** |
| `Alt + L` (or `Ctrl + Shift + L`) | Go to **Loans & EMI** |
| `Alt + R` (or `Ctrl + Shift + R`) | Go to **Reports** |
| `Alt + ,` or `Alt + G` | Go to **Settings & Backups** |
| `Esc` | Close active dropdowns or popovers |

### Billing & Invoice Creation Shortcuts (`/invoices/create`)

| Shortcut | Action |
|----------|--------|
| `F2` | Focus Product / Barcode Search box |
| `F4` | Focus Customer Name field |
| `Ctrl + S` or `F9` | Save & Finalize Invoice |
| `Ctrl + P` | Print Current Invoice / View |
| `Enter` (in product search) | Immediately add/increment matching SKU or barcode |

---

## 🖨️ Multi-Printer & Hardware Barcode Scanner Setup

Open **Printers & Barcode Scanner** from the top header printer icon (`Alt + H`), from **Create Invoice**, **Barcode Stickers**, or **Settings → System & Backup**:

1. **Barcode / Label Printer:** Select your Windows installed printer (or pair directly via **WebUSB**, **Web Bluetooth**, or **Web Serial / COM** for native TSPL commands on 50×25mm thermal rolls or A4 24/40-Up sheets).
2. **Invoice / Receipt Printer:** Choose 80mm thermal, 58mm thermal, or A4 GST invoice format, assign an installed Windows printer (with optional **Direct Silent Print**), or connect ESC/POS hardware with auto-cut & cash-drawer kick.
3. **Barcode Scanner:**
   - **USB / 2.4G / Bluetooth HID Scanners:** Plug in and scan directly on **Create Invoice** — InvoicePro detects rapid scanner bursts ending in `Enter` even without focusing the search field, plays an optional confirmation beep, and auto-increments duplicate item quantities.
   - **Serial / COM Port Scanners:** Pair RS-232 / USB-COM scanners via Web Serial and test scans live inside the Scanner tab.

---

## 💾 Offline Backup Folder, 24h Auto-Backup & Monthly Growth

In the Windows desktop app:
1. On first launch, InvoicePro asks you to choose or confirm a local backup folder (default: `Documents\InvoicePro`).
2. **Every 24 Hours:** Automatically writes a rotating JSON snapshot to `<BackupFolder>\daily-backups\invoicepro-daily-YYYY-MM-DD.json` (retaining the latest 30 snapshots).
3. **Every New Month:** Automatically archives `<BackupFolder>\monthly-backups\invoicepro-monthly-YYYY-MM.json` and displays a **Monthly Growth Recap** comparing Revenue, Net Profit, GST Collected, Invoices, New Customers, and Top Product against the prior month.
4. **Before Every Update:** Re-running the setup `.exe` creates a safety copy in `pre-update-backups\` before updating program files.

---

## 🖥️ Installing & Updating on Windows

### Fresh Install
1. Run `InvoicePro-Setup-<version>-x64.exe`.
2. Review the **Welcome** screen, **End User License Agreement (EULA) & MIT License**, and **Privacy Policy & Offline Data Agreement**.
3. Choose the installation directory (per-user install — no administrator rights required).
4. Choose whether to create a **Desktop shortcut icon** and **Start Menu shortcut**.
5. Launch **InvoicePro** and confirm your local **Backup Folder**.

### Safe In-Place Updates
- If you run the installer again (same or newer version), Setup detects your existing version, notifies you that it is an **Update**, **preserves all your invoices, customers, inventory, and settings**, and automatically saves a **pre-update safety backup** before updating the executable.

### System Requirements
- **OS:** Windows 10 or Windows 11 (64-bit)
- **RAM:** 4 GB minimum
- **Disk:** ~350 MB free space
- **Internet:** **Not required** (100% offline)

---

## 🔨 Build from Source (Windows)

Requires **Node.js 22+** on Windows:

```powershell
# Clone repository
git clone https://github.com/Tusharjain-19/Invoice-Pro.git
cd Invoice-Pro

# One-command build (installs deps, builds Next.js standalone, prepares runtime, builds NSIS .exe)
npm run desktop:build
```

**Outputs:**
- Installer: `dist/InvoicePro-Setup-0.1.0-x64.exe`
- Portable unpacked app: `dist/win-unpacked/InvoicePro.exe`

### Run Web Development Mode
```powershell
npm ci
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🏗️ Architecture & Project Structure

```
Invoice-Pro/
├── src/
│   ├── app/                    # Next.js App Router pages & /api/health
│   ├── components/             # UI, dashboard widgets, invoice templates, modals
│   │   └── shared/             # GlobalSearch, KeyboardShortcutsModal, MultiPrinterModal, AutoBackupAndGrowthModal
│   ├── db/                     # Dexie IndexedDB schema (BillFlowDB)
│   ├── lib/                    # GST engine, backup/restore, autoBackupManager, printerService
│   ├── store/                  # Zustand stores (useAppStore, useSettingsStore)
│   └── types/                  # TypeScript models & desktop IPC declarations
├── windows/
│   ├── electron/
│   │   ├── main.cjs            # Local server, offline firewall, IPC, printers, auto-backup & update guard
│   │   └── preload.cjs         # Secure contextBridge desktop API
│   ├── assets/                 # App icon, sidebar BMP, license.txt, privacy-policy.txt, nsis-include.nsh
│   ├── scripts/                # PowerShell build, runtime & asset generators
│   └── package.json            # Electron & electron-builder NSIS config
├── backend/                    # Spring Boot GST verification tests
├── .github/workflows/          # CI/CD workflows (Windows release & webpack checks)
├── LICENSE                     # MIT License
└── README.md
```

---

## 👤 About the Author & License

- **Author:** **Tushar Jain**
- **Website:** **https://Tusharjain.in**
- **GitHub:** **https://github.com/Tusharjain-19/Invoice-Pro**
- **License:** **[MIT License](LICENSE)** — free for personal and commercial use.
