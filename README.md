# Tecniseeds Management System

A web app that gives the Managing Director one place to see company spending and warehouse activity, while each department records its own data. Built to the PRD *Company & Organisational Management System* (draft v0.1, 28 Nov 2026).

## What's in this first build

| Area | Who | What |
|---|---|---|
| Financial dashboard | MD, Administrator, Accountant | Month picker; total spent; change vs last month; spend by category (select to drill into the expenses) and by payee; six-month trend; low-stock alert |
| Expenses | Accountant, Administrator record; MD views | Record, edit and void expenses with date, amount, category, description, payee, payment method and reference; filter by month, category and text; CSV export |
| Warehouse | Warehouse staff record; MD and Administrator view | Goods received and dispatched; daily record; stock on hand with reorder levels; item list |
| Reports | By role | Warehouse daily / weekly / monthly (opening, in, out, closing per item); monthly expense report with category summary and comparison. CSV export and print-to-PDF |
| Users | MD, Administrator | Add users, set roles, deactivate |
| Audit log | MD, Administrator | Every sign-in, record, edit and void |

Warehouse staff have no route, menu item or data access to anything financial.

## Modes

- **Demo (default):** runs with no server. Sample data (six months of expenses and stock movements) is kept in the browser's local storage. Sign in with the demo accounts listed on the login page (password `demo1234`). *Users → Reset demo data* restores it.
- **Live:** `supabase/migrations/20261128000100_init.sql` holds the database schema with row-level security that enforces the same access rules on the server. Connecting the app to it is the next step, once the Supabase project is created.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm run build` type-checks and builds to `dist/`. To deploy on Netlify, create a site from this repository with base directory `tecniseeds`; `netlify.toml` here sets the rest.

## Still to confirm (from the PRD's open questions)

Expense approval step, income tracking, multiple warehouses, the final category and item lists, and whether the Accountant should see warehouse data. The logo in the app is a vector redraw; swap in the original artwork file when available.
