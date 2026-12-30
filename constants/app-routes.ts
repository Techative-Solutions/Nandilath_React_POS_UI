import { getSOTypes } from "@/services/report-api";
import type { TransactionKind } from "@/types/pos";

export const APP_ROUTES = {
  login: "/login",
  dashboard: "/",
  customers: "/customers",
  newCustomer: "/customers/new",
  saleInvoices: "/sales/invoices",
  cashBills: "/sales/cash-bills",
  incomingPayments: "/payments/incoming",
  arCreditNotes: "/sales/ar-credit-notes",
  salesQuotations: "/sales/quotations",
  saleOrders: "/sales/orders",
  saleReturns: "/sales/returns",
  goodsReceipts: "/purchases/grpo",
  goodsReturns: "/purchases/goods-returns",
  apInvoices: "/purchases/ap-invoices",
  apCreditNotes: "/purchases/ap-credit-notes",
  stockTransfers: "/inventory/stock-transfers",
  inventoryGoodsReceipts: "/inventory/goods-receipts",
  damageStocks: "/inventory/damage-stocks",
  deposits: "/finance/deposits",
  inventoryCounts: "/inventory/counts",
  newInventoryCount: "/inventory/counts/new",
  reports: "/reports",

  
  anchors: {
    overview: "#overview",
  },
} as const;

export const TRANSACTION_LIST_ROUTES: Record<TransactionKind, string> = {
  invoice: APP_ROUTES.saleInvoices,
  "cash-bill": APP_ROUTES.cashBills,
  "incoming-payment": APP_ROUTES.incomingPayments,
  "ar-credit-note": APP_ROUTES.arCreditNotes,
  "sales-quotation": APP_ROUTES.salesQuotations,
  "sales-order": APP_ROUTES.saleOrders,
  grpo: APP_ROUTES.goodsReceipts,
  "goods-return": APP_ROUTES.goodsReturns,
  "ap-invoice": APP_ROUTES.apInvoices,
  "ap-credit-note": APP_ROUTES.apCreditNotes,
  "stock-transfer": APP_ROUTES.stockTransfers,
  "goods-receipt": APP_ROUTES.inventoryGoodsReceipts,
  "damage-stock": APP_ROUTES.damageStocks,
  deposit: APP_ROUTES.deposits,
  "inventory-count": APP_ROUTES.inventoryCounts,
  "sales-return": APP_ROUTES.saleReturns,
};

export const TRANSACTION_ENTRY_ROUTES: Record<TransactionKind, string> = {
  invoice: "/transactions/new/invoice",
  "cash-bill": "/transactions/new/cash-bill",
  "incoming-payment": "/transactions/new/incoming-payment",
  "ar-credit-note": "/transactions/new/ar-credit-note",
  "sales-quotation": "/transactions/new/sales-quotation",
  "sales-order": "/transactions/new/sales-order",
  grpo: "/transactions/new/grpo",
  "goods-return": "/transactions/new/goods-return",
  "ap-invoice": "/transactions/new/ap-invoice",
  "ap-credit-note": "/transactions/new/ap-credit-note",
  "stock-transfer": "/transactions/new/stock-transfer",
  "goods-receipt": "/transactions/new/goods-receipt",
  "damage-stock": "/transactions/new/damage-stock",
  deposit: "/transactions/new/deposit",
  "inventory-count": APP_ROUTES.newInventoryCount,
  "sales-return": "/transactions/new/sales-return",
};
