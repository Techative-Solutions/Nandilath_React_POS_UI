"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  APP_ROUTES,
  TRANSACTION_ENTRY_ROUTES,
  TRANSACTION_LIST_ROUTES,
} from "@/constants/app-routes";
import { AppBar } from "@/components/layout/app-bar";
import {
  Sidebar,
  type NavigationItem,
} from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SalesOrderForm } from "@/components/transactions/sales-order-form";
import { CashBillForm } from "@/components/transactions/cash-bill-form";
import { IncomingPaymentForm } from "@/components/transactions/incoming-payment-form";
import { ARCreditNoteForm } from "@/components/transactions/ar-credit-note-form";
import { GRPOForm } from "@/components/transactions/grpo-form";
import { GoodsReturnForm } from "@/components/transactions/goods-return-form";
import { APInvoiceForm } from "@/components/transactions/ap-invoice-form";
import { APCreditNoteForm } from "@/components/transactions/ap-credit-note-form";
import { StockTransferForm } from "@/components/transactions/stock-transfer-form";
import { GoodsReceiptForm } from "@/components/transactions/goods-receipt-form";
import { DamageStockForm } from "@/components/transactions/damage-stock-form";
import { DepositForm } from "@/components/transactions/deposit-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  createTransaction,
  getTransactions,
} from "@/services/api";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  CashBillDetails,
  CreateBusinessTransactionInput,
  TransactionKind,
} from "@/types/pos";
import SalesInvoicePage from "./sales-invoice-form";
//import SalesInvoice from "./sales-invoice-form";

type TransactionConfig = {
  kind: TransactionKind;
  page: NavigationItem["name"];
  title: string;
  description: string;
  eyebrow: string;
  partyLabel: string;
  partyPlaceholder: string;
  referenceLabel: string;
  referencePlaceholder: string;
  detailsLabel: string;
  detailsPlaceholder: string;
  dateLabel: string;
  createLabel: string;
  emptyHint: string;
};

const configs: Record<TransactionKind, TransactionConfig> = {
  invoice: {
    kind: "invoice",
    page: "Sale Invoice",
    title: "Sales invoices",
    description: "Create invoices, track payments, and keep every sale in order.",
    eyebrow: "SALES · BILLING",
    partyLabel: "Customer name",
    partyPlaceholder: "e.g. Aditi Rao",
    referenceLabel: "Payment method",
    referencePlaceholder: "Select a payment method",
    detailsLabel: "Items / notes",
    detailsPlaceholder: "e.g. 3 items",
    dateLabel: "Invoice date",
    createLabel: "Create invoice",
    emptyHint: "No invoices found. Create your first sales invoice.",
  },
  "cash-bill": {
    kind: "cash-bill",
    page: "Cash Bill",
    title: "Cash bills",
    description: "Create retail cash bills with item stock, tax, and payment details.",
    eyebrow: "SALES · CASH BILL",
    partyLabel: "Customer name",
    partyPlaceholder: "Cash Customer",
    referenceLabel: "Payment method",
    referencePlaceholder: "Cash",
    detailsLabel: "Items / notes",
    detailsPlaceholder: "e.g. 2 items",
    dateLabel: "Document date",
    createLabel: "Create cash bill",
    emptyHint: "No cash bills found. Create your first cash bill.",
  },
  "incoming-payment": {
    kind: "incoming-payment",
    page: "Payment",
    title: "Incoming payments",
    description: "Record customer or supplier payments and allocate them to documents.",
    eyebrow: "ACCOUNTS · PAYMENTS IN",
    partyLabel: "Partner name",
    partyPlaceholder: "Enter customer or supplier",
    referenceLabel: "Payment mode",
    referencePlaceholder: "Cash, UPI or Card",
    detailsLabel: "Payment notes",
    detailsPlaceholder: "Invoice allocation or remarks",
    dateLabel: "Document date",
    createLabel: "Add payment",
    emptyHint: "No incoming payments found. Record your first payment.",
  },
  "ar-credit-note": {
    kind: "ar-credit-note",
    page: "AR Credit Note",
    title: "AR credit notes",
    description: "Create customer credit notes linked to the original invoice and return details.",
    eyebrow: "SALES · AR CREDIT NOTES",
    partyLabel: "Customer name",
    partyPlaceholder: "Enter customer name",
    referenceLabel: "Original invoice",
    referencePlaceholder: "Invoice number",
    detailsLabel: "Return details",
    detailsPlaceholder: "Reason for credit",
    dateLabel: "Document date",
    createLabel: "Add AR credit note",
    emptyHint: "No AR credit notes found. Create your first credit note.",
  },
  "goods-return": {
    kind: "goods-return",
    page: "Goods Return",
    title: "Goods returns",
    description: "Record supplier returns with item, warehouse, tax, and total details.",
    eyebrow: "PURCHASING · GOODS RETURNS",
    partyLabel: "Supplier name",
    partyPlaceholder: "Enter supplier name",
    referenceLabel: "Vendor reference",
    referencePlaceholder: "Supplier invoice number",
    detailsLabel: "Return details",
    detailsPlaceholder: "Returned quantity and reason",
    dateLabel: "Received date",
    createLabel: "Add Goods Return",
    emptyHint: "No goods returns found. Record your first supplier return.",
  },
  "ap-invoice": {
    kind: "ap-invoice",
    page: "AP Invoice",
    title: "AP invoices",
    description: "Record supplier invoices with tax, freight, applied amounts, and balance due.",
    eyebrow: "PURCHASING · ACCOUNTS PAYABLE",
    partyLabel: "Supplier name",
    partyPlaceholder: "Enter supplier name",
    referenceLabel: "Vendor reference",
    referencePlaceholder: "Supplier invoice number",
    detailsLabel: "Invoice details",
    detailsPlaceholder: "Invoice quantity and notes",
    dateLabel: "Received date",
    createLabel: "Add AP Invoice",
    emptyHint: "No AP invoices found. Record your first supplier invoice.",
  },
  "ap-credit-note": {
    kind: "ap-credit-note",
    page: "AP Credit Note",
    title: "AP credit notes",
    description: "Record supplier credits with returned items, tax, freight, and adjustments.",
    eyebrow: "PURCHASING · ACCOUNTS PAYABLE",
    partyLabel: "Supplier name",
    partyPlaceholder: "Enter supplier name",
    referenceLabel: "Vendor reference",
    referencePlaceholder: "Supplier invoice number",
    detailsLabel: "Credit note details",
    detailsPlaceholder: "Returned quantity and notes",
    dateLabel: "Received date",
    createLabel: "Add AP Credit Note",
    emptyHint: "No AP credit notes found. Record your first supplier credit note.",
  },
  "stock-transfer": {
    kind: "stock-transfer",
    page: "Stock Transfer",
    title: "Stock transfers",
    description: "Move stock between warehouses and track transit and transport details.",
    eyebrow: "INVENTORY · STOCK MOVEMENT",
    partyLabel: "Transfer name",
    partyPlaceholder: "Optional transfer name",
    referenceLabel: "In-transit document",
    referencePlaceholder: "Transit document number",
    detailsLabel: "Items / notes",
    detailsPlaceholder: "Items and transfer remarks",
    dateLabel: "Posting date",
    createLabel: "Add Stock Transfer",
    emptyHint: "No stock transfers found. Create your first warehouse transfer.",
  },
  "goods-receipt": {
    kind: "goods-receipt",
    page: "Goods Receipt",
    title: "Goods receipts",
    description: "Receive supplier items into a selected warehouse and track receipt documents.",
    eyebrow: "INVENTORY · GOODS RECEIPT",
    partyLabel: "Supplier name",
    partyPlaceholder: "Enter supplier name",
    referenceLabel: "Receipt reference",
    referencePlaceholder: "Supplier or goods reference",
    detailsLabel: "Received items",
    detailsPlaceholder: "Items and receipt notes",
    dateLabel: "Posting date",
    createLabel: "Add Goods Receipt",
    emptyHint: "No goods receipts found. Record your first inventory receipt.",
  },
  "damage-stock": {
    kind: "damage-stock",
    page: "Damage Stock",
    title: "Damage stock",
    description: "Record damaged inventory and track its warehouse, brand, and inspection status.",
    eyebrow: "INVENTORY · DAMAGE CONTROL",
    partyLabel: "Name",
    partyPlaceholder: "Supplier or responsible party",
    referenceLabel: "Reference",
    referencePlaceholder: "Damage reference",
    detailsLabel: "Damaged items",
    detailsPlaceholder: "Item count and damage notes",
    dateLabel: "Posting date",
    createLabel: "Add Damage Stock",
    emptyHint: "No damage stock records found. Record damaged inventory.",
  },
  deposit: {
    kind: "deposit",
    page: "Deposit",
    title: "Deposits",
    description: "Record and search cash, cheque, card, and UPI deposits.",
    eyebrow: "ACCOUNTS · DEPOSITS",
    partyLabel: "Ledger",
    partyPlaceholder: "Enter ledger name",
    referenceLabel: "Document number",
    referencePlaceholder: "Deposit document number",
    detailsLabel: "Payment mode / remarks",
    detailsPlaceholder: "Deposit details",
    dateLabel: "Deposit date",
    createLabel: "Add Deposit",
    emptyHint: "No deposits found. Add your first deposit.",
  },
  "inventory-count": {
    kind: "inventory-count",
    page: "Inventory Count",
    title: "Inventory counts",
    description: "Count items by godown and compare counted quantities with sample book stock.",
    eyebrow: "INVENTORY · STOCK COUNTING",
    partyLabel: "Godown",
    partyPlaceholder: "Select godown",
    referenceLabel: "Document number",
    referencePlaceholder: "Inventory count document number",
    detailsLabel: "Count details",
    detailsPlaceholder: "Counted item quantities",
    dateLabel: "Posting date",
    createLabel: "Add Inventory Count",
    emptyHint: "No inventory counts found. Create your first stock count.",
  },
  "sales-quotation": {
    kind: "sales-quotation",
    page: "Sales Quotation",
    title: "Sales quotations",
    description: "Prepare customer quotations and turn approved quotes into sales orders.",
    eyebrow: "SALES · QUOTATIONS",
    partyLabel: "Customer name",
    partyPlaceholder: "e.g. Aditi Rao",
    referenceLabel: "Quotation validity",
    referencePlaceholder: "e.g. Valid for 7 days",
    detailsLabel: "Items / quotation notes",
    detailsPlaceholder: "e.g. 4 items",
    dateLabel: "Quotation date",
    createLabel: "Create quotation",
    emptyHint: "No quotations found. Create your first sales quotation.",
  },
  "sales-order": {
    kind: "sales-order",
    page: "Sales Order",
    title: "Sales orders",
    description: "Manage customer orders from confirmation to fulfilment.",
    eyebrow: "SALES · FULFILMENT",
    partyLabel: "Customer name",
    partyPlaceholder: "e.g. Aditi Rao",
    referenceLabel: "Delivery / pickup reference",
    referencePlaceholder: "e.g. Delivery · Oct 16",
    detailsLabel: "Items / order notes",
    detailsPlaceholder: "e.g. 4 items",
    dateLabel: "Order date",
    createLabel: "Create sales order",
    emptyHint: "No sales orders found. Create your first customer order.",
  },
  grpo: {
    kind: "grpo",
    page: "GRPO",
    title: "Goods received (GRPO)",
    description: "Record supplier deliveries and keep incoming stock accountable.",
    eyebrow: "PURCHASING · STOCK IN",
    partyLabel: "Supplier name",
    partyPlaceholder: "e.g. Fresh Farms Supply",
    referenceLabel: "Supplier bill number",
    referencePlaceholder: "e.g. BILL-FF-9282",
    detailsLabel: "Products received",
    detailsPlaceholder: "e.g. 12 products",
    dateLabel: "Received date",
    createLabel: "Record goods received",
    emptyHint: "No goods receipts found. Record your first supplier delivery.",
  },
  "sales-return": {
    kind: "sales-return",
    page: "Sales Return",
    title: "Sales returns",
    description: "Review returned items, link original invoices, and track refunds.",
    eyebrow: "SALES · RETURNS",
    partyLabel: "Customer name",
    partyPlaceholder: "e.g. Aditi Rao",
    referenceLabel: "Original invoice number",
    referencePlaceholder: "e.g. INV-2026-0128",
    detailsLabel: "Return reason / items",
    detailsPlaceholder: "e.g. 1 item · Damaged",
    dateLabel: "Return date",
    createLabel: "Record sale return",
    emptyHint: "No sales returns found. Record a return when needed.",
  },
};

type TransactionPageProps = {
  kind: TransactionKind;
  mode?: "list" | "create";
};

export default function TransactionPage({ kind, mode = "list" }: TransactionPageProps) {
  const config = configs[kind];
  const isCreatePage = mode === "create";
  const activePage = config.page;
  const [records, setRecords] = useState<BusinessTransaction[]>([]);
  const [invoiceRecords, setInvoiceRecords] = useState<BusinessTransaction[]>([]);
  const [goodsReceiptRecords, setGoodsReceiptRecords] = useState<BusinessTransaction[]>([]);
  const [goodsReturnRecords, setGoodsReturnRecords] = useState<BusinessTransaction[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<BusinessTransaction | null>(null);
  const { notify } = useToast();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    getTransactions(kind)
      .then((data) => {
        if (!cancelled) setRecords(data);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kind, notify]);

  useEffect(() => {
    if (kind !== "ap-credit-note") {
      setGoodsReturnRecords([]);
      return;
    }

    let cancelled = false;
    getTransactions("goods-return")
      .then((data) => {
        if (!cancelled) setGoodsReturnRecords(data);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, notify]);

  useEffect(() => {
    if (kind !== "goods-return" && kind !== "ap-invoice") {
      setGoodsReceiptRecords([]);
      return;
    }

    let cancelled = false;
    getTransactions("grpo")
      .then((data) => {
        if (!cancelled) setGoodsReceiptRecords(data);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, notify]);

  useEffect(() => {
    if (kind !== "incoming-payment" && kind !== "ar-credit-note") {
      setInvoiceRecords([]);
      return;
    }

    let cancelled = false;
    getTransactions("invoice")
      .then((data) => {
        if (!cancelled) setInvoiceRecords(data);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, notify]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;
    return records.filter((record) =>
      [record.id, record.party, record.status, record.reference, record.deposit?.documentNumber ?? "", record.inventoryCount?.documentNumber ?? ""]
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [records, search]);

  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) {
      router.push(item.target);
      return;
    }
    if (item.name === "Overview") {
      router.push("/");
      return;
    }
    if (item.name === "Reports") {
      router.push(`/${item.target.slice(1)}`);
    }
  }

  async function submitTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const input: CreateBusinessTransactionInput = {
      party: String(form.get("party") ?? "").trim(),
      amount: Number(form.get("amount")),
      date: String(form.get("date") ?? ""),
      reference: String(form.get("reference") ?? "").trim(),
      details: String(form.get("details") ?? "").trim(),
    };

    try {
      const record = await createTransaction(kind, input);
      setRecords((current) => [record, ...current]);
      setCreateOpen(false);
      formElement.reset();
      notify(`${config.page} ${record.id} created successfully.`);
      if (isCreatePage) router.push(TRANSACTION_LIST_ROUTES[kind]);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save this record.");
    }
  }
  async function submitSalesInvoice(input: CreateBusinessTransactionInput) {
    try {
      const record = await createTransaction(kind, input);
      setRecords((current) => [record, ...current]);
      setCreateOpen(false);
      notify(`${config.page} ${record.id} created successfully.`);
      if (isCreatePage) router.push(TRANSACTION_LIST_ROUTES[kind]);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save this record.");
    }
  }

  async function submitSalesOrder(input: CreateBusinessTransactionInput) {
    try {
      const record = await createTransaction(kind, input);
      setRecords((current) => [record, ...current]);
      setCreateOpen(false);
      notify(`${config.page} ${record.id} created successfully.`);
      if (isCreatePage) router.push(TRANSACTION_LIST_ROUTES[kind]);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save this record.");
    }
  }

  const total = records.reduce((sum, record) => sum + record.amount, 0);
  const currentDate = '2026-12-14';
  const isSinglePageEntry =
    isCreatePage &&
    (kind === "stock-transfer" ||
      kind === "damage-stock" ||
      kind === "goods-receipt" ||
      kind === "grpo");

  return (
    <div className={`app-shell${isSinglePageEntry ? " st-single-page-shell" : ""}`}>
      <Sidebar activePage={activePage} onNavigate={navigateTo} />
      <main className="main-content">
        <AppBar
          activePage={activePage}
          title={
            kind === "stock-transfer"
              ? "Stock Transfer"
              : kind === "damage-stock"
                ? "Damage Stock"
                : kind === "goods-receipt"
                  ? "Goods Receipt"
                  : kind === "grpo"
                    ? "GRPO"
                    : isCreatePage
                      ? config.createLabel
                      : undefined
          }
          hideBreadcrumbPrefix={
            kind === "stock-transfer" ||
            kind === "damage-stock" ||
            kind === "goods-receipt" ||
            kind === "grpo"
          }
        />
        <div
          className={`dashboard-content transaction-content ${isCreatePage ? "transaction-entry-content" : ""}${isCreatePage && kind === "invoice" ? " sales-invoice-entry-content" : ""}${isSinglePageEntry ? " st-single-page-content" : ""}`}
        >
          {!isCreatePage && <section className="customer-welcome">
            <div>
              <div className="eyebrow"><span className="live-dot" /> {config.eyebrow}</div>
              <h1>{config.title}</h1>
              <p className="welcome-subtitle">{config.description}</p>
            </div>
            <Button onClick={() => router.push(TRANSACTION_ENTRY_ROUTES[kind])}>
              <Icon name="plus" size={18} /> {config.createLabel}
            </Button>
          </section>}

          {!isCreatePage && <>
            <section className="transaction-summary-grid" aria-label={`${config.title} summary`}>
              <article className="customer-summary-card">
                <span className="customer-summary-icon lavender-bg"><Icon name="receipt" size={18} /></span>
                <span>Total records</span>
                <strong>{records.length}</strong>
              </article>
              <article className="customer-summary-card">
                <span className="customer-summary-icon mint-bg"><Icon name="check" size={18} /></span>
                <span>{kind === "inventory-count" ? "Counts recorded" : kind === "deposit" ? "Deposited" : kind === "grpo" || kind === "goods-receipt" ? "Goods received" : kind === "goods-return" ? "Goods returned" : kind === "ap-invoice" ? "Paid invoices" : kind === "ap-credit-note" ? "Issued credits" : kind === "stock-transfer" ? "Transfers in transit" : kind === "damage-stock" ? "Pending damage records" : "Completed records"}</span>
                <strong>{records.filter((record) => kind === "inventory-count" ? record.status === "Counted" : kind === "deposit" ? record.status === "Deposited" : kind === "ap-invoice" ? record.status === "Paid" : kind === "stock-transfer" ? record.status === "In Transit" : kind === "damage-stock" ? record.status === "Pending" || Boolean(record.damageStock?.rows.some((row) => row.status === "Pending")) : ["Paid", "Received", "Completed", "Refunded", "Returned", "Issued"].includes(record.status)).length}</strong>
              </article>
              <article className="customer-summary-card">
                <span className="customer-summary-icon peach-bg"><Icon name="wallet" size={18} /></span>
                <span>{kind === "inventory-count" ? "Total counted units" : kind === "deposit" ? "Total deposits" : kind === "grpo" || kind === "goods-return" || kind === "goods-receipt" ? "Total stock value" : kind === "ap-invoice" ? "Total invoice value" : kind === "ap-credit-note" ? "Total credit value" : kind === "stock-transfer" ? "Total units transferred" : kind === "damage-stock" ? "Total damaged units" : "Total transaction value"}</span>
                <strong>{kind === "stock-transfer" || kind === "damage-stock" || kind === "inventory-count" ? total.toLocaleString("en-IN") : formatCurrency(total)}</strong>
              </article>
            </section>

            <section className="panel customer-list-panel">
              <div className="customer-list-heading">
                <div>
                  <div className="section-kicker">{config.eyebrow}</div>
                  <h2>All records <span className="orders-count">{filteredRecords.length}</span></h2>
                </div>
                <SearchInput
                  aria-label={`Search ${config.title}`}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search number, name or reference..."
                  className="customer-search"
                />
              </div>
              <div className="table-scroll">
                <Table minWidth={760}>
                  <TableHead>
                    <TableRow>
                      <TableHeader>DOCUMENT</TableHeader>
                      <TableHeader>{kind === "deposit" ? "LEDGER" : kind === "inventory-count" ? "GODOWN" : kind === "stock-transfer" || kind === "damage-stock" ? "TRANSFER" : kind === "grpo" || kind === "goods-return" || kind === "goods-receipt" || kind === "ap-invoice" || kind === "ap-credit-note" ? "SUPPLIER" : kind === "incoming-payment" ? "PARTNER" : "CUSTOMER"}</TableHeader>
                      <TableHeader>DATE</TableHeader>
                      <TableHeader>{kind === "deposit" || kind === "inventory-count" ? "DOCUMENT / MODE" : kind === "stock-transfer" || kind === "damage-stock" ? "WAREHOUSES" : "REFERENCE"}</TableHeader>
                      <TableHeader>{kind === "stock-transfer" || kind === "damage-stock" || kind === "inventory-count" ? "QUANTITY" : "AMOUNT"}</TableHeader>
                      <TableHeader>STATUS</TableHeader>
                      <TableHeader aria-label="View details" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredRecords.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell><span className="order-id">{record.id}</span></TableCell>
                        <TableCell>
                          <div className="transaction-party-cell">
                            <span className="customer-avatar mint">{getInitials(record.party)}</span>
                            <span>
                              <strong>{record.party}</strong>
                              <small>{record.details}</small>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="date-cell">{record.date}</TableCell>
                        <TableCell className="date-cell">{kind === "deposit" && record.deposit ? `${record.deposit.documentNumber} · ${record.deposit.paymentMode}` : kind === "inventory-count" && record.inventoryCount ? `${record.inventoryCount.documentNumber} · ${record.inventoryCount.countTime}` : kind === "stock-transfer" && record.stockTransfer ? `${record.stockTransfer.fromWarehouse} → ${record.stockTransfer.toWarehouse}` : kind === "damage-stock" && record.damageStock ? `${record.damageStock.fromWarehouse} → ${record.damageStock.toWarehouse}` : record.reference}</TableCell>
                        <TableCell className="amount-cell">{kind === "stock-transfer" || kind === "damage-stock" || kind === "inventory-count" ? `${record.amount.toLocaleString("en-IN")} units` : formatCurrency(record.amount)}</TableCell>
                        <TableCell><span className={`status-pill ${getStatusClass(record.status)}`}><i />{record.status}</span></TableCell>
                        <TableCell>
                          <Button
                            variant="plain"
                            className="icon-button row-more"
                            aria-label={`View ${record.id}`}
                            onClick={() => setSelected(record)}
                          >
                            <Icon name="arrow-right" size={16} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredRecords.length === 0 && (
                      <TableRow>
                        <TableCell className="empty-state" colSpan={7}>
                          {loading ? "Loading records..." : config.emptyHint}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="table-footer">
                <span>Showing <strong>{filteredRecords.length ? 1 : 0}–{filteredRecords.length}</strong> of <strong>{filteredRecords.length}</strong> records</span>
              </div>
            </section>
          </>}

          {kind === "invoice" && isCreatePage && (
            <SalesInvoicePage
              userId={"1"}
              currentDate={currentDate}
              onCancel={() => router.push(TRANSACTION_LIST_ROUTES[kind])}
              onSave={submitSalesInvoice}
            />
          )}

          {(createOpen || (isCreatePage && kind !== "invoice")) && (
            <Modal
              title={config.createLabel}
              description={config.description}
              icon={kind === "grpo" || kind === "goods-receipt" || kind === "stock-transfer" || kind === "inventory-count" ? "package" : kind === "sales-return" || kind === "goods-return" || kind === "damage-stock" ? "rotate" : kind === "incoming-payment" ? "wallet" : "receipt"}
              className={`${kind === "invoice" || kind === "cash-bill" || kind === "incoming-payment" || kind === "ar-credit-note" || kind === "grpo" || kind === "goods-return" || kind === "goods-receipt" || kind === "ap-invoice" || kind === "ap-credit-note" || kind === "stock-transfer" || kind === "damage-stock" || kind === "deposit" || kind === "inventory-count" || kind === "sales-order" || kind === "sales-quotation" ? "sales-order-modal" : ""}${isCreatePage && kind === "invoice" ? " sales-invoice-page-modal" : ""}${isSinglePageEntry ? " st-page-modal" : ""}`}
              backdropClassName={`${isCreatePage ? "transaction-entry-backdrop" : ""}${isSinglePageEntry ? " st-page-backdrop" : ""}`.trim()}
              onClose={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
            >
              {kind === "ar-credit-note" ? (
                <ARCreditNoteForm
                  currentDate={currentDate}
                  invoices={invoiceRecords}
                  existingCreditNotes={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindCreditNote={(creditNote) => {
                    setCreateOpen(false);
                    setSelected(creditNote);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "incoming-payment" ? (
                <IncomingPaymentForm
                  currentDate={currentDate}
                  invoices={invoiceRecords}
                  existingPayments={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindPayment={(payment) => {
                    setCreateOpen(false);
                    setSelected(payment);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "grpo" ? (
                <GRPOForm
                  currentDate={currentDate}
                  existingGRPOs={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindGRPO={(grpo) => {
                    setCreateOpen(false);
                    setSelected(grpo);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "goods-return" ? (
                <GoodsReturnForm
                  currentDate={currentDate}
                  existingReturns={records}
                  goodsReceipts={goodsReceiptRecords}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindReturn={(record) => {
                    setCreateOpen(false);
                    setSelected(record);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "ap-invoice" ? (
                <APInvoiceForm
                  currentDate={currentDate}
                  existingInvoices={records}
                  goodsReceipts={goodsReceiptRecords}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindInvoice={(invoice) => {
                    setCreateOpen(false);
                    setSelected(invoice);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "ap-credit-note" ? (
                <APCreditNoteForm
                  currentDate={currentDate}
                  existingCreditNotes={records}
                  goodsReturns={goodsReturnRecords}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindCreditNote={(creditNote) => {
                    setCreateOpen(false);
                    setSelected(creditNote);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "stock-transfer" ? (
                <StockTransferForm
                  key={`${kind}-${mode}`}
                  currentDate={currentDate}
                  existingTransfers={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindTransfer={(record) => {
                    setCreateOpen(false);
                    setSelected(record);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "goods-receipt" ? (
                <GoodsReceiptForm
                  currentDate={currentDate}
                  existingReceipts={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindReceipt={(record) => {
                    setCreateOpen(false);
                    setSelected(record);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "damage-stock" ? (
                <DamageStockForm
                  key={`${kind}-${mode}`}
                  currentDate={currentDate}
                  existingDamageStocks={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindDamageStock={(record) => {
                    setCreateOpen(false);
                    setSelected(record);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "deposit" ? (
                <DepositForm
                  currentDate={currentDate}
                  existingDeposits={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindDeposit={(record) => {
                    setCreateOpen(false);
                    setSelected(record);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "cash-bill" ? (
                <CashBillForm
                  currentDate={currentDate}
                  existingBills={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindBill={(bill) => {
                    setCreateOpen(false);
                    setSelected(bill);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "sales-order" || kind === "sales-quotation" ? (
                <SalesOrderForm
                  kind={kind}
                  currentDate={currentDate}
                  existingOrders={records}
                  onCancel={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}
                  onFindOrder={(order) => {
                    setCreateOpen(false);
                    setSelected(order);
                  }}
                  onSave={submitSalesOrder}
                />
              ) : kind === "invoice" ? (
                <SalesInvoicePage
                  userId={"1"}
                  currentDate={currentDate}
                  onCancel={() => setCreateOpen(false)}
                  onSave={submitSalesInvoice}
                />
              ) : (
                <form className="customer-form" onSubmit={submitTransaction}>
                  <label className="form-field">
                    <span>{config.partyLabel}</span>
                    <Input name="party" placeholder={config.partyPlaceholder} minLength={2} maxLength={100} required />
                  </label>
                  <div className="transaction-form-row">
                    <label className="form-field">
                      <span>{kind === "grpo" ? "Receipt value" : "Total amount"}</span>
                      <span className="input-with-prefix">
                        <span>₹</span>
                        <Input name="amount" type="number" min="1" step="0.01" placeholder="0.00" required />
                      </span>
                    </label>
                    <label className="form-field">
                      <span>{config.dateLabel}</span>
                      <Input name="date" type="date" defaultValue={currentDate} required />
                    </label>
                  </div>
                  <label className="form-field">
                    <span>{config.referenceLabel}</span>
                    <Input name="reference" placeholder={config.referencePlaceholder} maxLength={100} />
                  </label>
                  <label className="form-field">
                    <span>{config.detailsLabel}</span>
                    <Input name="details" placeholder={config.detailsPlaceholder} maxLength={180} />
                  </label>
                  <div className="modal-actions">
                    <Button type="button" variant="secondary" onClick={() => isCreatePage ? router.push(TRANSACTION_LIST_ROUTES[kind]) : setCreateOpen(false)}>Cancel</Button>
                    <Button type="submit"><Icon name="check" size={16} /> Save record</Button>
                  </div>
                </form>
              )}
            </Modal>
          )}
        </div>
      </main>

      {selected && (
        <Modal
          title={`${config.page} details`}
          description={selected.id}
          icon={kind === "grpo" || kind === "goods-receipt" || kind === "stock-transfer" || kind === "inventory-count" ? "package" : kind === "sales-return" || kind === "goods-return" || kind === "damage-stock" ? "rotate" : kind === "incoming-payment" || kind === "deposit" ? "wallet" : "receipt"}
          className={selected.salesOrder || selected.salesInvoice || selected.cashBill || selected.incomingPayment || selected.arCreditNote || selected.grpo || selected.goodsReturn || selected.apInvoice || selected.apCreditNote || selected.stockTransfer || selected.goodsReceipt || selected.damageStock || selected.deposit || selected.inventoryCount ? "sales-order-modal" : ""}
          onClose={() => setSelected(null)}
        >
          <div className="transaction-detail">
            <div className="transaction-detail-total">
              <span>{kind === "inventory-count" ? "Counted units" : kind === "grpo" || kind === "goods-receipt" ? "Receipt value" : kind === "goods-return" ? "Goods return total" : kind === "ap-invoice" ? "Invoice total" : kind === "ap-credit-note" ? "Credit note total" : kind === "stock-transfer" ? "Units transferred" : kind === "damage-stock" ? "Damaged units" : "Document total"}</span>
              <strong>{kind === "stock-transfer" || kind === "damage-stock" || kind === "inventory-count" ? `${selected.amount.toLocaleString("en-IN")} units` : formatCurrency(selected.amount)}</strong>
            </div>
            <DetailRow label={kind === "inventory-count" ? "Godown" : kind === "deposit" ? "Ledger" : kind === "grpo" || kind === "goods-return" || kind === "goods-receipt" || kind === "ap-invoice" || kind === "ap-credit-note" ? "Supplier" : kind === "stock-transfer" || kind === "damage-stock" ? "Transfer" : kind === "incoming-payment" ? "Partner" : "Customer"} value={selected.party} />
            <DetailRow label="Date" value={selected.date} />
            <DetailRow label="Reference" value={selected.reference} />
            <DetailRow label="Items / notes" value={selected.details} />
            {selected.incomingPayment && (
              <>
                <DetailRow label="Partner type" value={selected.incomingPayment.partnerType} />
                <DetailRow label="Partner code / mobile" value={[selected.incomingPayment.partnerCode, selected.incomingPayment.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Address" value={[selected.incomingPayment.street, selected.incomingPayment.block, selected.incomingPayment.city, selected.incomingPayment.zipCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="Sales order number" value={selected.incomingPayment.salesOrderNumber || "—"} />
                <DetailRow label="Due date" value={selected.incomingPayment.documentDueDate} />
                <DetailRow label="Payment on account" value={formatCurrency(selected.incomingPayment.paymentOnAccount)} />
                {selected.incomingPayment.allocations.filter((allocation) => allocation.selected).map((allocation) => (
                  <DetailRow key={allocation.lineId} label={`Allocation · ${allocation.invoiceNumber || "Invoice"} · ${allocation.location}`} value={formatCurrency(allocation.amount)} />
                ))}
                {selected.incomingPayment.payments.map((payment, index) => (
                  <DetailRow key={`${payment.mode}-${index}`} label={`Payment ${index + 1} · ${payment.mode}`} value={formatCurrency(payment.amount)} />
                ))}
                {selected.incomingPayment.remarks && <DetailRow label="Remarks" value={selected.incomingPayment.remarks} />}
              </>
            )}
            {selected.arCreditNote && (
              <>
                <DetailRow label="Customer code / mobile" value={[selected.arCreditNote.customerCode, selected.arCreditNote.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Original invoice" value={selected.arCreditNote.invoiceId} />
                <DetailRow label="Serial / transaction type" value={[selected.arCreditNote.serialNumber, selected.arCreditNote.transactionType].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Register mode" value={selected.arCreditNote.registerMode} />
                <DetailRow label="Place of supply / GST type" value={`${selected.arCreditNote.placeOfSupply} · ${selected.arCreditNote.gstType}`} />
                <DetailRow label="Delivery date" value={selected.arCreditNote.deliveryDate} />
                <DetailRow label="Type of return / credit" value={`${selected.arCreditNote.returnType} · ${selected.arCreditNote.creditType}`} />
                <DetailRow label="Finance type / number" value={[selected.arCreditNote.financeType, selected.arCreditNote.financeNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Approved by / indicator" value={[selected.arCreditNote.approvedBy, selected.arCreditNote.indicator].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Total before discount" value={formatCurrency(selected.arCreditNote.totalBeforeDiscount)} />
                <DetailRow label="Discount" value={`${selected.arCreditNote.discountPercent}% · ${formatCurrency(selected.arCreditNote.discountAmount)}`} />
                <DetailRow label="Rounding / tax / TCS" value={`${formatCurrency(selected.arCreditNote.rounding)} / ${formatCurrency(selected.arCreditNote.tax)} / ${formatCurrency(selected.arCreditNote.tcs)}`} />
                <DetailRow label="Total finance DP" value={formatCurrency(selected.arCreditNote.financeDownPayment)} />
                <DetailRow label="Export / E-Invoice" value={`${selected.arCreditNote.export ? "Yes" : "No"} / ${selected.arCreditNote.eInvoice ? "Yes" : "No"}`} />
                {selected.arCreditNote.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`Return line ${row.lineId}`} value={[row.action, row.salesEmployee, row.deliveryOrderNumber].filter(Boolean).join(" · ")} />
                ))}
                {selected.arCreditNote.remarks && <DetailRow label="Remarks" value={selected.arCreditNote.remarks} />}
              </>
            )}
            {selected.grpo && (
              <>
                <DetailRow label="Supplier code / mobile" value={[selected.grpo.supplierCode, selected.grpo.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Supplier address" value={[selected.grpo.street, selected.grpo.block, selected.grpo.city, selected.grpo.zipCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="GRN / serial number" value={[selected.grpo.grnNumber, selected.grpo.serialNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="GST number" value={selected.grpo.gstNumber || "—"} />
                <DetailRow label="Ship from / register mode" value={`${selected.grpo.shipFrom} · ${selected.grpo.registerMode}`} />
                <DetailRow label="Supplier invoice date" value={selected.grpo.supplierInvoiceDate} />
                <DetailRow label="Total quantity" value={String(selected.grpo.totalQuantity)} />
                <DetailRow label="Total before discount" value={formatCurrency(selected.grpo.totalBeforeDiscount)} />
                <DetailRow label="Freight / discount" value={`${formatCurrency(selected.grpo.freight)} / ${formatCurrency(selected.grpo.discountAmount)} (${selected.grpo.discountPercent}%)`} />
                <DetailRow label="Rounding / tax" value={`${formatCurrency(selected.grpo.rounding)} / ${formatCurrency(selected.grpo.tax)}`} />
                <DetailRow label="Vendor reference" value={selected.grpo.vendorReference || "—"} />
                {selected.grpo.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} × ${formatCurrency(row.unitCost)} · ${row.taxCode} · ${row.warehouse}`} />
                ))}
                {selected.grpo.remarks && <DetailRow label="Remarks" value={selected.grpo.remarks} />}
              </>
            )}
            {selected.goodsReturn && (
              <>
                <DetailRow label="Supplier code / mobile" value={[selected.goodsReturn.supplierCode, selected.goodsReturn.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Supplier address" value={[selected.goodsReturn.street, selected.goodsReturn.block, selected.goodsReturn.city, selected.goodsReturn.zipCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="Serial number / register mode" value={[selected.goodsReturn.serialNumber, selected.goodsReturn.registerMode].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Ship from / indicator" value={`${selected.goodsReturn.shipFrom} · ${selected.goodsReturn.indicator}`} />
                <DetailRow label="Supplier invoice date" value={selected.goodsReturn.supplierInvoiceDate} />
                <DetailRow label="Total quantity" value={String(selected.goodsReturn.totalQuantity)} />
                <DetailRow label="Total before discount" value={formatCurrency(selected.goodsReturn.totalBeforeDiscount)} />
                <DetailRow label="Freight / discount" value={`${formatCurrency(selected.goodsReturn.freight)} / ${formatCurrency(selected.goodsReturn.discountAmount)} (${selected.goodsReturn.discountPercent}%)`} />
                <DetailRow label="Rounding / tax" value={`${formatCurrency(selected.goodsReturn.rounding)} / ${formatCurrency(selected.goodsReturn.tax)}`} />
                <DetailRow label="Vendor reference" value={selected.goodsReturn.vendorReference || "—"} />
                {selected.goodsReturn.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} × ${formatCurrency(row.unitCost)} · ${row.taxCode} · ${row.warehouse}`} />
                ))}
                {selected.goodsReturn.remarks && <DetailRow label="Remarks" value={selected.goodsReturn.remarks} />}
              </>
            )}
            {selected.apInvoice && (
              <>
                <DetailRow label="Supplier code / mobile" value={[selected.apInvoice.supplierCode, selected.apInvoice.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Supplier address" value={[selected.apInvoice.street, selected.apInvoice.block, selected.apInvoice.city, selected.apInvoice.zipCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="Document serial / register mode" value={[selected.apInvoice.serialNumber, selected.apInvoice.registerMode].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Transaction type / GST no." value={[selected.apInvoice.transactionType, selected.apInvoice.gstNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Ship from" value={selected.apInvoice.shipFrom} />
                <DetailRow label="Supplier invoice date" value={selected.apInvoice.supplierInvoiceDate} />
                <DetailRow label="Total quantity" value={String(selected.apInvoice.totalQuantity)} />
                <DetailRow label="Total before discount" value={formatCurrency(selected.apInvoice.totalBeforeDiscount)} />
                <DetailRow label="Freight / discount" value={`${formatCurrency(selected.apInvoice.freight)} / ${formatCurrency(selected.apInvoice.discountAmount)} (${selected.apInvoice.discountPercent}%)`} />
                <DetailRow label="Rounding / tax" value={`${formatCurrency(selected.apInvoice.rounding)} / ${formatCurrency(selected.apInvoice.tax)}`} />
                <DetailRow label="Applied amount / balance due" value={`${formatCurrency(selected.apInvoice.appliedAmount)} / ${formatCurrency(selected.apInvoice.balanceDue)}`} />
                <DetailRow label="Vendor reference" value={selected.apInvoice.vendorReference || "—"} />
                {selected.apInvoice.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} × ${formatCurrency(row.unitCost)} · ${row.taxCode} · ${row.warehouse}`} />
                ))}
                {selected.apInvoice.remarks && <DetailRow label="Remarks" value={selected.apInvoice.remarks} />}
              </>
            )}
            {selected.apCreditNote && (
              <>
                <DetailRow label="Supplier code / mobile" value={[selected.apCreditNote.supplierCode, selected.apCreditNote.phone].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Supplier address" value={[selected.apCreditNote.street, selected.apCreditNote.block, selected.apCreditNote.city, selected.apCreditNote.zipCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="Document serial / register mode" value={[selected.apCreditNote.serialNumber, selected.apCreditNote.registerMode].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Transaction type / GST no." value={[selected.apCreditNote.transactionType, selected.apCreditNote.gstNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Ship from / indicator" value={`${selected.apCreditNote.shipFrom} · ${selected.apCreditNote.indicator}`} />
                <DetailRow label="Supplier invoice date" value={selected.apCreditNote.supplierInvoiceDate} />
                <DetailRow label="Total quantity" value={String(selected.apCreditNote.totalQuantity)} />
                <DetailRow label="Total before discount" value={formatCurrency(selected.apCreditNote.totalBeforeDiscount)} />
                <DetailRow label="Freight / discount" value={`${formatCurrency(selected.apCreditNote.freight)} / ${formatCurrency(selected.apCreditNote.discountAmount)} (${selected.apCreditNote.discountPercent}%)`} />
                <DetailRow label="Rounding / tax" value={`${formatCurrency(selected.apCreditNote.rounding)} / ${formatCurrency(selected.apCreditNote.tax)}`} />
                <DetailRow label="E-Invoice" value={selected.apCreditNote.eInvoice ? "Yes" : "No"} />
                <DetailRow label="Vendor reference" value={selected.apCreditNote.vendorReference || "—"} />
                {selected.apCreditNote.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} × ${formatCurrency(row.unitCost)} · ${row.taxCode} · ${row.warehouse}`} />
                ))}
                {selected.apCreditNote.remarks && <DetailRow label="Remarks" value={selected.apCreditNote.remarks} />}
              </>
            )}
            {selected.stockTransfer && (
              <>
                <DetailRow label="Transfer code / name" value={[selected.stockTransfer.supplierCode, selected.stockTransfer.name].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="From warehouse" value={selected.stockTransfer.fromWarehouse} />
                <DetailRow label="To warehouse" value={selected.stockTransfer.toWarehouse} />
                <DetailRow label="In-transit document" value={selected.stockTransfer.inTransitDocumentNumber || "—"} />
                <DetailRow label="Serial number" value={selected.stockTransfer.serialNumber || "—"} />
                <DetailRow label="Posting date / document date" value={`${selected.stockTransfer.postingDate} / ${selected.stockTransfer.documentDate}`} />
                <DetailRow label="Mode of transport" value={selected.stockTransfer.modeOfTransport || "—"} />
                <DetailRow label="Vehicle / driver" value={[selected.stockTransfer.vehicleNumber, selected.stockTransfer.driverName].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Mobile / license" value={[selected.stockTransfer.mobileNumber, selected.stockTransfer.licenseNumber].filter(Boolean).join(" · ") || "—"} />
                {selected.stockTransfer.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} units`} />
                ))}
                {selected.stockTransfer.remarks && <DetailRow label="Remarks" value={selected.stockTransfer.remarks} />}
              </>
            )}
            {selected.goodsReceipt && (
              <>
                <DetailRow label="Supplier code / name" value={[selected.goodsReceipt.supplierCode, selected.goodsReceipt.supplierName].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="GR No / serial number" value={[selected.goodsReceipt.grNumber, selected.goodsReceipt.serialNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Posting date / document date" value={`${selected.goodsReceipt.postingDate} / ${selected.goodsReceipt.documentDate}`} />
                <DetailRow label="Reference" value={selected.goodsReceipt.reference || "—"} />
                {selected.goodsReceipt.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} × ${formatCurrency(row.unitCost)} · ${row.warehouse}`} />
                ))}
                <DetailRow label="Total" value={formatCurrency(selected.goodsReceipt.total)} />
                {selected.goodsReceipt.remarks && <DetailRow label="Remarks" value={selected.goodsReceipt.remarks} />}
              </>
            )}
            {selected.damageStock && (
              <>
                <DetailRow label="Supplier code / name" value={[selected.damageStock.supplierCode, selected.damageStock.name].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="From warehouse" value={selected.damageStock.fromWarehouse} />
                <DetailRow label="To warehouse" value={selected.damageStock.toWarehouse} />
                <DetailRow label="Brand" value={selected.damageStock.brand || "—"} />
                <DetailRow label="Serial number" value={selected.damageStock.serialNumber || "—"} />
                <DetailRow label="Posting date / document date" value={`${selected.damageStock.postingDate} / ${selected.damageStock.documentDate}`} />
                <DetailRow label="Reference" value={selected.damageStock.reference || "—"} />
                {selected.damageStock.rows.map((row) => (
                  <DetailRow key={row.lineId} label={`${row.itemCode} · ${row.itemName}`} value={`${row.quantity} units · ${row.status}`} />
                ))}
                {selected.damageStock.remarks && <DetailRow label="Remarks" value={selected.damageStock.remarks} />}
              </>
            )}
            {selected.deposit && (
              <>
                <DetailRow label="Document number" value={selected.deposit.documentNumber || selected.id} />
                <DetailRow label="Ledger" value={selected.deposit.ledger} />
                <DetailRow label="Payment mode" value={selected.deposit.paymentMode} />
                <DetailRow label="Deposit date" value={selected.deposit.depositDate} />
                <DetailRow label="Ledger balance (snapshot)" value={formatCurrency(selected.deposit.ledgerBalance)} />
                <DetailRow label="G/L account" value={selected.deposit.glAccount || "—"} />
                <DetailRow label="Total amount" value={formatCurrency(selected.deposit.amount)} />
                {selected.deposit.remarks && <DetailRow label="Remarks" value={selected.deposit.remarks} />}
              </>
            )}
            {selected.inventoryCount && (
              <>
                <DetailRow label="Document number" value={selected.inventoryCount.documentNumber || selected.id} />
                <DetailRow label="Count date / time" value={`${selected.inventoryCount.countDate} · ${selected.inventoryCount.countTime}`} />
                <DetailRow label="Posting date / document date" value={`${selected.inventoryCount.postingDate} / ${selected.inventoryCount.documentDate}`} />
                {selected.inventoryCount.rows.map((row) => (
                  <DetailRow
                    key={row.lineId}
                    label={`Line ${row.lineId} · ${row.itemCode} · ${row.itemName}`}
                    value={`Book ${row.systemQuantity} · Counted ${row.countedQuantity} · Variance ${row.countedQuantity - row.systemQuantity > 0 ? "+" : ""}${row.countedQuantity - row.systemQuantity}`}
                  />
                ))}
                {selected.inventoryCount.remarks && <DetailRow label="Remarks" value={selected.inventoryCount.remarks} />}
                <DetailRow label="Stock posting" value="Not applied; demo inventory count only" />
              </>
            )}
            {selected.salesInvoice && (
              <>
                <DetailRow label="Sales order" value={selected.salesInvoice.salesOrderNumber || "—"} />
                <DetailRow label="Transaction type" value={selected.salesInvoice.transactionType} />
                <DetailRow label="Invoice type" value={selected.salesInvoice.invoiceType} />
                <DetailRow label="Serial number" value={selected.salesInvoice.serialNumber || "—"} />
                <DetailRow label="Chosen invoice number" value={selected.salesInvoice.chosenInvoiceNumber || "—"} />
                <DetailRow label="Advance applied" value={formatCurrency(selected.salesInvoice.appliedAmount)} />
                <DetailRow label="Reference by" value={selected.salesInvoice.refBy || "—"} />
                <DetailRow label="Warranty / export / delivery" value={`${selected.salesInvoice.warrantyIncluded ? "Yes" : "No"} / ${selected.salesInvoice.export ? "Yes" : "No"} / ${selected.salesInvoice.delivery ? "Yes" : "No"}`} />
              </>
            )}
            {selected.cashBill && (
              <>
                <DetailRow label="Cash bill serial" value={selected.cashBill.serialNumber || "—"} />
                <DetailRow label="Applied amount" value={formatCurrency(selected.cashBill.appliedAmount)} />
                <DetailRow label="Ref By" value={selected.cashBill.refBy || "—"} />
              </>
            )}
            {selected.salesOrder && (
              <>
                <DetailRow label="Customer code" value={selected.salesOrder.customerCode || "—"} />
                <DetailRow label="Mobile" value={selected.salesOrder.phone || "—"} />
                <DetailRow label="Customer balance" value={formatCurrency(selected.salesOrder.customerBalance)} />
                <DetailRow
                  label="Customer address"
                  value={[selected.salesOrder.street, selected.salesOrder.block, selected.salesOrder.city, selected.salesOrder.zipCode].filter(Boolean).join(", ") || "—"}
                />
                <DetailRow label="GSTIN / PAN" value={[selected.salesOrder.gstin, selected.salesOrder.panNumber].filter(Boolean).join(" / ") || "—"} />
                <DetailRow label="Place of supply / GST type" value={[selected.salesOrder.placeOfSupply, selected.salesOrder.gstType].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Sales employee" value={selected.salesOrder.salesEmployee || "—"} />
                <DetailRow label="Delivery date" value={selected.salesOrder.deliveryDate || "—"} />
                <DetailRow label="Delivery address" value={[selected.salesOrder.deliveryAddress, selected.salesOrder.deliveryPinCode].filter(Boolean).join(", ") || "—"} />
                <DetailRow label="Payment mode" value={selected.salesOrder.paymentMode || "—"} />
                <DetailRow label="Finance type / number" value={[selected.salesOrder.financeType, selected.salesOrder.financeNumber].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Credit type / approved by" value={[selected.salesOrder.creditType, selected.salesOrder.approvedBy].filter(Boolean).join(" · ") || "—"} />
                <DetailRow label="Discount / tax" value={`${selected.salesOrder.discountPercent}% / ${selected.salesOrder.taxPercent}%`} />
                <DetailRow label="TCS / rounding" value={`${selected.salesOrder.tcsPercent}% / ${formatCurrency(selected.salesOrder.rounding)}`} />
                {selected.salesOrder.exchange && <DetailRow label="Exchange amount" value={formatCurrency(selected.salesOrder.exchangeAmount)} />}
                <DetailRow label="Finance down payment" value={formatCurrency(selected.salesOrder.financeDownPayment)} />
                <DetailRow
                  label="Total before discount"
                  value={formatCurrency(selected.salesOrder.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0))}
                />
                <DetailRow label="Balance due" value={formatCurrency(Math.max(
                  0,
                  selected.amount -
                  (selected.salesInvoice?.appliedAmount ?? 0) -
                  selected.salesOrder.payments.reduce((sum, payment) => sum + payment.amount, 0) -
                  selected.salesOrder.financeDownPayment,
                ))} />
                {selected.salesOrder.remarks && <DetailRow label="Remarks" value={selected.salesOrder.remarks} />}
                <div className="sales-order-detail-items">
                  <strong>Order items</strong>
                  {selected.salesOrder.items.map((item, index) => (
                    <div key={`${item.name}-${index}`}>
                      <span>{item.name} × {item.quantity}</span>
                      <span>{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                  ))}
                </div>
                {selected.salesOrder.payments.map((payment, index) => (
                  <DetailRow
                    key={`${payment.mode}-${index}`}
                    label={`Payment ${index + 1} · ${payment.mode}`}
                    value={`${formatCurrency(payment.amount)}${payment.reference ? ` · ${payment.reference}` : ""}`}
                  />
                ))}
              </>
            )}
            <DetailRow label="Status" value={selected.status} />
          </div>
          <div className="modal-actions transaction-detail-actions">
            {(selected.salesOrder || selected.incomingPayment || selected.arCreditNote || selected.grpo || selected.goodsReturn || selected.apInvoice || selected.apCreditNote || selected.stockTransfer || selected.goodsReceipt || selected.damageStock || selected.deposit || selected.inventoryCount) && <Button variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>}
            <Button className="sales-order-close" variant="secondary" onClick={() => setSelected(null)}>Close</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="transaction-detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getStatusClass(status: string) {
  if (["Paid", "Received", "Completed", "Refunded", "Returned", "Issued", "Counted", "Deposited"].includes(status)) {
    return "status-completed";
  }
  if (["Pending", "Under review"].includes(status)) {
    return "status-pending";
  }
  return "status-processing";
}
