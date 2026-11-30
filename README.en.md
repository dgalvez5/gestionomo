<div align="center">

<!-- Replace with your logo when ready -->
<img src="docs/assets/logo.svg" alt="Gestionomo" width="96" />

# Gestionomo

[Español](README.md) · **English**

**Expenses and quarterly taxes for Spanish freelancers, on your own computer.**
Snap a receipt, import your bank statement, and know what you'll owe before the deadline.
No accounts. No subscriptions. Your data never leaves your machine.

[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-in%20development-orange.svg)](#️-roadmap)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Platforms](https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Docker-555)](#-installation)
[![Stars](https://img.shields.io/github/stars/dgalvez5/gestionomo?style=social)](https://github.com/dgalvez5/gestionomo)

<img src="docs/assets/demo.gif" alt="Adding a receipt in Gestionomo" width="760" />

</div>

---

> *Gestionomo* blends "gestión" (management) and "autónomo" (self-employed): the back office of a Spanish freelancer.

## Why?

Spain has around three million *autónomos* (self-employed workers). Every quarter they file VAT (Modelo 303) and income-tax prepayments (Modelo 130), usually with a shoebox of receipts, a bank export nobody understands, and a cloud subscription they resent paying for.

**Gestionomo is the free, local-first alternative:**

- 🏠 **Truly local.** All your data lives in a single SQLite file. Back it up by copying it.
- 🧾 **Receipt to expense in seconds.** On-device OCR for receipts and supplier invoices.
- 🏦 **Bank import.** Norma 43 (the Spanish banking standard) and CSV exports from major Spanish banks.
- 🧮 **No surprises.** Live estimates of your Modelo 303 and 130.
- 📦 **Accountant-friendly.** Export the whole quarter as a ZIP with a spreadsheet and every receipt.
- 💸 **Free and open source.** Forever. No "premium" tier.

## ✨ Features

| | Feature | Status |
|---|---|---|
| 🧾 | Expenses and received invoices, with attachments | 🚧 In progress |
| 📷 | Local OCR for receipts and PDFs | 📋 Planned |
| 💶 | Income tracking (manual or CSV import from your invoicing tool) | 🚧 In progress |
| 🏦 | Bank statement import and reconciliation | 📋 Planned |
| 🏷️ | Categories and auto-rules ("everything from Repsol is fuel") | 📋 Planned |
| 🧮 | Quarterly estimates for Modelo **303** (VAT) and **130** (income tax) | 📋 Planned |
| 📅 | Quarterly deadline reminders | 📋 Planned |
| 📦 | Export for your accountant (spreadsheet + receipts ZIP) | 📋 Planned |
| 🐳 | Self-hosted Docker image for your server or NAS | 📋 Planned |

## ⚠️ What Gestionomo is not

- **It does not issue invoices.** Gestionomo records and organizes income and expenses. It is not an invoicing system (*SIF*) under Spain's Royal Decree 1007/2023 (*Verifactu*).
- **It does not file taxes.** Tax figures are **estimates** to help you plan. Filing is up to you or your accountant.
- **It is not tax advice.** Provided as-is, without warranty.

## 📦 Installation

> ⏳ No releases yet. Watch the repo (**Watch → Releases**) to be notified.

**Desktop** (Windows, macOS, Linux): download the installer from [Releases](https://github.com/dgalvez5/gestionomo/releases).

**Self-hosted:**

```bash
docker run -d -p 8080:8080 -v ./data:/data ghcr.io/dgalvez5/gestionomo
```

**From source:**

```bash
git clone https://github.com/dgalvez5/gestionomo.git
cd gestionomo
pnpm install
pnpm dev
```

## 🧱 Architecture

A TypeScript monorepo. Every package is independent and reusable.

```
gestionomo/
├─ apps/
│  ├─ desktop/        → desktop app (Electron)
│  ├─ server/         → local / self-hosted server (Node)
│  └─ web/            → UI (Svelte)
└─ packages/
   ├─ core/           → domain: expenses, income, categories, quarters. Zero dependencies.
   ├─ db/             → SQLite storage and migrations
   ├─ ocr/            → on-device receipt reading
   ├─ bancos/         → bank statement importers (add yours!)
   ├─ impuestos/      → Modelo 303 / 130 estimates
   └─ export/         → accountant exports (XLSX, CSV, ZIP)
```

**Golden rule:** `core` depends on nothing; everything else depends only on `core`.

Code, commits and issues are in English. Spanish tax terms (`modelo303`, `irpf`, `norma43`) are kept as-is, since they have no useful translation.

## 🗺️ Roadmap

- [ ] **v0.1 — Record:** expenses, income, categories, attachments
- [ ] **v0.2 — Quarters:** 303/130 estimates, deadline reminders, accountant export
- [ ] **v0.3 — Banks:** statement import and reconciliation
- [ ] **v0.4 — Receipts:** local OCR and auto-rules
- [ ] **v1.0 — Stable:** signed installers and official Docker image

## 🤝 Contributing

You don't need to be Spanish, or a freelancer, to help. Good places to start:

- 📷 **OCR and document parsing:** receipt layouts are a fun problem.
- 🎨 **UI/UX in Svelte.**
- 🏦 **Bank importers:** each one is a small, self-contained parser.
- 🧪 **Tests:** especially for tax calculations.

Look for [`good first issue`](https://github.com/dgalvez5/gestionomo/labels/good%20first%20issue) and read [CONTRIBUTING.md](CONTRIBUTING.md). Issues and PRs are welcome in English or Spanish.

## 📄 License

[AGPL-3.0](LICENSE).

---

<div align="center">

Made in Spain 🇪🇸 for freelancers. If it saves you a headache next quarter, give it a ⭐

</div>
