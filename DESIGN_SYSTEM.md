---
name: "ShopLens Design System"
description: "A calm, high-contrast, light-first mobile design system for Indian retail shop owners using ShopLens."
---

## Overview

ShopLens is a lightweight, offline-first mobile PWA built for local retail shop owners in India. The visual personality is **minimal, friendly, professional, calm, and trustworthy**—a modern Indian retail utility rather than complex enterprise accounting software.

The interface prioritizes one-handed thumb operation, bright-shop legibility, plain everyday English, and unmistakable semantic separation between money coming in (Sales) and money going out (Expenses).

### Do's and Don'ts
- **Do** use a light theme as the primary experience with soft off-white backgrounds and crisp white cards.
- **Do** pair every status or financial color with a clear text label and icon—never rely on color alone.
- **Do** format all financial figures in whole rupees with the `₹` prefix, Indian comma grouping (e.g., `₹1,25,000`), and `tabular-nums`.
- **Don't** use excessive gradients, glassmorphism (`backdrop-blur`), heavy drop shadows, or decorative illustrations.
- **Don't** use accounting jargon like "Net Profit", "Ledger", "Receivables", or "Credit/Debit". Always use "Sales-Expense Difference".
- **Don't** shrink touch targets below `48px` height on interactive buttons, pills, tabs, or list rows.

## Colors

ShopLens uses a **Deep Indigo** primary (`#1E3A8A`) for trust and primary actions, **Forest Green** (`#006D30`) exclusively for Sales and positive sync/success states, and **Warm Terracotta Orange** (`#AC3400`) for Expenses. Offline states use **Neutral Grey** (`#3E4755`) so they never look like errors, while Sync Pending uses **Amber** (`#9B4500`).

```yaml
colors:
  primary: "#1E3A8A"
  on-primary: "#FFFFFF"
  primary-container: "#DCE1FF"
  on-primary-container: "#00164E"
  secondary: "#006D30"
  on-secondary: "#FFFFFF"
  secondary-container: "#C5FFCA"
  on-secondary-container: "#00210A"
  tertiary: "#AC3400"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#FFDBD0"
  on-tertiary-container: "#390C00"
  sales: "#006D30"
  on-sales: "#FFFFFF"
  sales-container: "#E6F7EB"
  on-sales-container: "#00210A"
  expense: "#AC3400"
  on-expense: "#FFFFFF"
  expense-container: "#FFF0EB"
  on-expense-container: "#390C00"
  success: "#006D30"
  on-success: "#FFFFFF"
  success-container: "#E6F7EB"
  on-success-container: "#00210A"
  warning: "#9B4500"
  on-warning: "#FFFFFF"
  warning-container: "#FFF3E0"
  on-warning-container: "#331200"
  error: "#B91C1C"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#410002"
  offline: "#3E4755"
  on-offline: "#FFFFFF"
  offline-container: "#E5E7EB"
  on-offline-container: "#191B25"
  background: "#F8F9FA"
  on-background: "#111827"
  surface: "#F8F9FA"
  on-surface: "#111827"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F3F4F6"
  surface-container: "#E5E7EB"
  surface-container-high: "#D1D5DB"
  on-surface-variant: "#4B5563"
  outline: "#6B7280"
  outline-variant: "#E5E7EB"
  inverse-surface: "#1F2937"
  inverse-on-surface: "#F9FAFB"
```

## Typography

**Inter** is used across all UI copy and financial figures for its open counters, tall x-height, and clean tabular numerals (`tnum`). **Source Code Pro** is reserved for Shop Codes, 4-digit PINs, and backup file identifiers.

## Layout & Spacing

ShopLens is designed mobile-first for a `360 × 800px` primary viewport (validated through `375px`, `390px`, and `430px`), using a single-column fluid layout with `16px` horizontal page padding and a strict `4px` base spacing scale. All main app screens reserve bottom clearance for the fixed `72px` bottom navigation bar.

## Shapes

- Small controls: `8px`
- Inputs and buttons: `12px`
- Cards: `16px`
- Bottom sheets: `24px` top corners
- Status pills: `9999px` (fully rounded)
