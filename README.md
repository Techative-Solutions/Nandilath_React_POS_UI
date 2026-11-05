# Marketly POS

A responsive point-of-sale dashboard built with the Next.js App Router, React, and TypeScript. It includes sales and customer pages, searchable order and customer tables, validated creation forms, customer profile views, CSV export, and responsive desktop and mobile layouts.

## File structure

```text
app/
  inventory/
    stock-transfers/page.tsx Stock transfer page
    goods-receipts/page.tsx  Inventory goods receipt page
    damage-stocks/page.tsx   Damage stock page
    counts/page.tsx          Inventory count page
    counts/new/page.tsx      New inventory count form
  finance/
    deposits/page.tsx        Deposit page
  reports/page.tsx           Transaction reporting page
  transactions/new/[kind]/page.tsx Shared standalone transaction entry route
  api/auth/
    login/route.ts           Credential validation and signed session cookie
    logout/route.ts          Session cookie removal
  purchases/
    grpo/page.tsx            Goods receipt page
    goods-returns/page.tsx   Goods return page
    ap-invoices/page.tsx     Accounts payable invoice page
    ap-credit-notes/page.tsx Accounts payable credit note page
  api/
    customers/route.ts       Customer API endpoints
    orders/route.ts          Orders API endpoints
    transactions/route.ts    Sales and goods transaction API
  customers/page.tsx         Customer list and profile route
  customers/new/page.tsx     Separate customer creation page
  globals.css               Global colors, forms, tables, and responsive styles
  layout.tsx                Root layout and global toast provider
  page.tsx                  Dashboard route
  sales/
    invoices/page.tsx        Sales invoice page
    cash-bills/page.tsx      Cash bill page
    ar-credit-notes/page.tsx Accounts receivable credit note page
    quotations/page.tsx      Sales quotation and quote-to-order workflow
    orders/page.tsx          Sales order page
  payments/
    incoming/page.tsx        Incoming payment page
    returns/page.tsx         Sales return page
components/
  auth/
    login-form.tsx           Login form and error handling
  customers/
    customer-page.tsx        Customer list, create form, and profile view
  layout/
    app-bar.tsx             Sticky header and page breadcrumb
    sidebar.tsx             Desktop sidebar and mobile navigation
  ui/
    button.tsx              Shared button variants
    fields.tsx              Shared input, select, checkbox, and search controls
    icon.tsx                Shared icon set
    modal.tsx               Reusable popup dialog
    table.tsx               Reusable semantic table elements
    toast-provider.tsx      App-wide toast notifications
  transactions/
    transaction-page.tsx    Shared invoice, quotation, order, payment, GRPO, return, and AP transaction screens
    cash-bill-form.tsx      Barcode/item lookup, cash bill items, payments, and totals
    incoming-payment-form.tsx Partner details, invoice allocations, and payment methods
    ar-credit-note-form.tsx  Customer credit notes, return rows, and totals
    grpo-form.tsx            Supplier goods receipt, item rows, and totals
    goods-return-form.tsx    Supplier goods return, copied GRPO rows, and totals
    ap-invoice-form.tsx      Supplier invoices, copied GRPO rows, applied amount, and balance due
    ap-credit-note-form.tsx  Supplier credit notes, copied Goods Return rows, and totals
    stock-transfer-form.tsx  Warehouse transfers, items, dates, and transport details
    goods-receipt-form.tsx   Inventory receipts, warehouse-coded items, and totals
    damage-stock-form.tsx    Damaged item records, warehouse routing, and status tracking
    deposit-form.tsx         Ledger deposits, payment modes, document numbers, and totals
    inventory-count-form.tsx Godown stock counts, quantity variance, and count documents
    sales-order-form.tsx     Customer lookup, quotation copy, items, payments, finance, and totals
  reports/
    reports-page.tsx          Date/status-filtered reports and Excel-compatible export
  pos-dashboard.tsx         Dashboard content and feature interactions
hooks/
  use-toast.ts              Global toast hook
services/
  api.ts                    Typed client requests to the API
  auth-session.ts           Server-side credential and session utilities
  customers.ts              Customer demo data and operations
  orders.ts                 Order data and currency formatting
  transactions.ts           Sales, purchasing, inventory, and AP transaction demo records
types/
  pos.ts                    Shared order and payment types
constants/
  api-routes.ts             Central API endpoint paths
  app-routes.ts             Central page route paths
proxy.ts                    Protects pages and API routes with the session cookie
```

Global design tokens and responsive component styles live in `app/globals.css`. The app bar's appearance picker switches the complete application between Mint, Dark, Ocean, Violet, Rose, Amber, Teal, and Slate themes and saves the selection in the browser. Build new pages with the shared controls in `components/ui` and the `useToast` hook. The demo APIs use in-memory data. Records are not stored permanently and can reset when the server restarts; connect a database and authentication before using this application for real sales.

## Login configuration

The `/login` form sends the username and password to the server-side `/api/auth/login` route. That route forwards them to the GMart backend login endpoint and accepts a successful response containing `Success`, `UserName`, and `SessionId`. Both the app session and backend session are stored in HTTP-only cookies; credentials and session IDs are not stored in browser JavaScript. The server requires `POS_AUTH_SECRET` in production: set a random value containing at least 32 characters to sign the app session. Set `GMART_LOGIN_API_URL` in `.env.local` at the repository root to override the configured endpoint. Do not commit `.env.local`.

Successful login opens `/`; the sidebar and mobile profile display the username entered at login from the signed app session. The shared app bar's **Log out** button clears both session cookies. Page paths and API endpoint paths are maintained in `constants/app-routes.ts` and `constants/api-routes.ts`; Next.js maps page files under `app/` to their routes.

Sales quotations are available from the **Sales Quotation** navigation entry. Sales orders can copy a saved quotation, look up customers, search the bundled demo item list, record line-level actions and delivery-order numbers, add payments, and calculate discount, tax, TCS, rounding, exchange, finance down payment, and balance. The current customer and item lists are demo data; connect the production customer, inventory, finance, and database services before using these workflows for live transactions.

Sales invoices use the same responsive item and totals form, can copy a saved sales order, and store invoice type, serial and chosen invoice numbers, warranty, delivery/export flags, payments, and advance amounts. Use **Search invoice** to open a saved invoice by its generated document number or chosen invoice number. The first demo sales order includes line details for testing the copy flow. Transaction records are held in memory, so they are not permanent.

The **Cash Bill** page (`/sales/cash-bills`) has a cash-customer default (`CASH-manager`), document and delivery dates, barcode/item lookup, warehouse/tax/stock columns, payment rows, applied amount, remarks, discount, tax, rounding, print, serial, and document search. Its item catalog, tax codes, warehouse names, and stock counts are sample data only; replace them with the live inventory/customer services before real use. Cash bill records are held in memory, like the other demo transactions.

The **Payment** page (`/payments/incoming`) supports customer or supplier payments, partner and address details, due dates, invoice/location allocations, multiple Cash/UPI/Card payment rows, on-account amounts, remarks, search, and print. Invoice references, partner suggestions, and location choices are demo data; payment records are held in memory and reset when the server restarts.

The **AR Credit Note** page (`/sales/ar-credit-notes`) records customer credit notes against an original invoice. It includes customer and tax details, delivery and document dates, return/action rows, finance and approval fields, discount, rounding, tax, TCS, computed total, search, and print. Invoice suggestions and all records are demo data held in memory.

The **GRPO** page (`/purchases/grpo`) captures supplier contact and tax details, received and supplier-invoice dates, warehouse, GRN and vendor references, item quantities/costs/tax codes, freight, discount, rounding, tax, and totals. Copy from PO and GReturn currently load clearly identified sample rows; supplier and item catalogs are demo data, and receipts remain in memory.

The **Goods Return** page (`/purchases/goods-returns`) records supplier returns with contact details, received and supplier-invoice dates, serial and register mode, return item quantities, tax codes, warehouses, vendor reference, indicator, freight, discount, rounding, tax, and total. **Copy from GRPO** loads rows from the saved demo GRPO records; all supplier and product data remains sample data.

The **AP Invoice** page (`/purchases/ap-invoices`) records supplier invoices with contact and tax details, received and supplier-invoice dates, item rows, freight, discount, rounding, tax, applied amount, and balance due. **Copy from GRPO** loads supplier and item details from saved goods receipts. Supplier and item catalogs and transaction records are demo data held in memory.

The **AP Credit Note** page (`/purchases/ap-credit-notes`) records supplier credits with supplier and tax details, item rows, vendor reference, indicator, E-Invoice flag, freight, discount, rounding, and tax. **Copy from GReturn** loads item and supplier details from saved Goods Return records. **Copy from DS** is shown for parity with the legacy screen; delivery-sheet data is not available in this app yet. Supplier and item catalogs and transaction records are demo data held in memory.

The **Stock Transfer** page (`/inventory/stock-transfers`) records transfers between warehouses with item quantities, posting/document dates, serial and in-transit document numbers, and optional transport, vehicle, driver, mobile, and license details. Warehouse and item catalogs are demo data; transfers are held in memory and do not adjust live inventory stock.

The **Goods Receipt** page (`/inventory/goods-receipts`) records supplier goods received into selected warehouses, with GR number, serial, posting/document dates, item quantities and costs, calculated total, reference, remarks, search, and print. Supplier and item catalogs and receipt records are demo data held in memory; receipts do not update a live inventory database.

The **Damage Stock** page (`/inventory/damage-stocks`) records damaged items with source/damage warehouses, brand, posting/document dates, per-line status, remarks, reference, serial, search, print, and a pending-record lookup. Damage stock records and catalogs are demo data held in memory and do not change live inventory.

The **Deposit** page (`/finance/deposits`) records a ledger, amount, read-only demo ledger-balance snapshot, one Cash/Cheque/Card/UPI payment mode, document number, deposit date, G/L account, and remarks. Deposits can be searched, viewed, and printed; all records are in-memory demo data and do not post to a live ledger or accounting system.

The sidebar has one icon menu item per workflow, and selecting it opens that workflow's entry form directly. Long transaction forms display their sections together in one vertically scrollable page, with save validation reporting the first section that needs attention. Separate list pages remain available from their corresponding navigation or Add actions. Inventory Count uses `/inventory/counts/new` as its direct entry route and `/inventory/counts` for the separate list. The Customers menu opens `/customers/new`, and saving returns to `/customers`.

The **Inventory Count** grid (`/inventory/counts`) lists saved counts and opens record details. The Inventory Count menu opens its entry form directly, with count fields, the item grid, remarks, and summary arranged together in one vertically scrollable page. Staff choose a godown, load demo item stock, enter counted quantities, review per-item variance, and record count, posting, and document dates, time, document number, and remarks. Counts remain in memory and do not update a live inventory system.

The **Reports** page (`/reports`) provides Advance Booking Details (Sales Order or Sales Quotation), other transaction-specific reports, and All Transactions. Reports can be filtered by posting date and document status, and exported as an Excel-compatible CSV. Results use in-memory demo transactions and are not live accounting reports.

The **Customers** list (`/customers`) lists and searches customer profiles. The Customers menu opens the separate customer form at `/customers/new`; saving returns to the list.

## Getting started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the dashboard.

## Checks

```bash
npm run lint
npm run build
```
