"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppBar } from "@/components/layout/app-bar";
import { Sidebar, type NavigationItem } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input, Select } from "@/components/ui/fields";
import { useToast } from "@/hooks/use-toast";
import { getTransactions } from "@/services/api";
import { formatCurrency } from "@/services/orders";
import type { BusinessTransaction, TransactionKind } from "@/types/pos";
import { getSOTypes, getRepDocStatus, SOType, DocStatus } from "@/services/report-api";

const reportTypes = [
  { value: "advance-booking", label: "Advance Booking Details" },
  { value: "all", label: "All Transactions" },
  { value: "ABD", label: "Advance Booking Details" },
  { value: "ABI", label: "Advance Booking Items" },
  { value: "POD", label: "Purchase Order Details" },
  { value: "PR", label: "Purchase Register" },
  { value: "OGRPO", label: "Open Goods Received PO" },
  { value: "PRD", label: "Purchase Return Details" },
  { value: "SRWGPB", label: "SALES REPORT WITH GP-BRANCH" },
  { value: "FINOR", label: "Finance Outstanding Report" },
  { value: "SIALL", label: "Stock In all whs Brand and Priority wise" },
  { value: "SIOD", label: "Stock In Out Details" },
  { value: "SMCDR", label: "Sales Man Commission Detailed Report" },
  { value: "STOR", label: "Stock Transfer Outward Report" },
  { value: "STIR", label: "Stock Transfer Inward Report" },
  { value: "EWDR", label: "Extended Warranty Details Report" },
  { value: "CLR", label: "Customer Ledger Report" },
  { value: "DBER", label: "Daily Branch Expense Report" },
  { value: "SHLDR", label: "Sales Header Level Details Report" },
  { value: "PPLDR", label: "Purchase Product Level Details Register" },
  { value: "EWR", label: "Extended Warranty Register" },
  { value: "BPR", label: "BranchWise Price Report" },
  { value: "CBR", label: "Cash Book Report" },
  { value: "CBOR", label: "Customer BillWise Outstanding Report" },
  { value: "UCRI", label: "Unreconciled Cheque Report-Incoming" },
  { value: "PCR", label: "Postdated Cheque Report" },
  { value: "IPD", label: "Incoming Payment Details" },
  { value: "OPD", label: "Outgoing Payment Details" },
  { value: "CCPD", label: "Credit Card Payment Details" },
  { value: "RCD", label: "Received Cheque Details" },
  { value: "GRPD", label: "Goods Receipt Details" },
  { value: "GRTD", label: "Goods Return Details" },
  { value: "DSTD", label: "Damage Stock Transfer Details" },
  { value: "PRHD", label: "Purchase Return Header Details" },
  { value: "GRTHD", label: "Goods Return Header Details" },
  { value: "GRCHD", label: "Goods Receipt Header Details" },
  { value: "CDSQR", label: "Categorywise Dailey Sales Quantity Report" },
  { value: "CSR", label: "Committed Stock Report" },
  { value: "DBR", label: "Day Book Report" },
  { value: "EWBSR", label: "EWay Bill Sales Report" },
  { value: "FINORN", label: "Finanace Outstanding Report-New" },
  { value: "CBRN", label: "Cash Book Report New" },
  { value: "SQT", label: "Sales Quotation Details" },
  { value: "INCR", label: "Inventory Counting Report" },
  { value: "DOS", label: "Daily Offer Status" }
] as const;

type ReportType = (typeof reportTypes)[number]["value"];
type ReportRecord = BusinessTransaction & { kind: TransactionKind };

const transactionKinds: TransactionKind[] = [
  "invoice", "cash-bill", "incoming-payment", "ar-credit-note", "sales-quotation",
  "sales-order", "grpo", "goods-return", "ap-invoice", "ap-credit-note",
  "stock-transfer", "goods-receipt", "damage-stock", "deposit",
  "inventory-count", "sales-return",
];

const kindLabels: Record<TransactionKind, string> = {
  invoice: "Sales Invoice",
  "cash-bill": "Cash Bill",
  "incoming-payment": "Payment",
  "ar-credit-note": "AR Credit Note",
  "sales-quotation": "Sales Quotation",
  "sales-order": "Sales Order",
  grpo: "GRPO",
  "goods-return": "Goods Return",
  "ap-invoice": "AP Invoice",
  "ap-credit-note": "AP Credit Note",
  "stock-transfer": "Stock Transfer",
  "goods-receipt": "Goods Receipt",
  "damage-stock": "Damage Stock",
  deposit: "Deposit",
  "inventory-count": "Inventory Count",
  "sales-return": "Sale Return",
};

function getRecordDate(record: ReportRecord) {
  const parsed = new Date(record.date);
  if (Number.isNaN(parsed.getTime())) return "";
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function csvCell(value: string | number) {
  const safeValue = String(value).replace(/^[-=+@]/, "'$&");
  return `"${safeValue.replaceAll('"', '""')}"`;
}

export default function ReportsPage() {
  const { notify } = useToast();
  const router = useRouter();
  const [reportType, setReportType] = useState<ReportType>("advance-booking");
  const [salesOrderType, setSalesOrderType] = useState("All");
  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [toDate, setToDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  });
  const [documentStatus, setDocumentStatus] = useState("All");
  const [records, setRecords] = useState<ReportRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);

  const [soTypes, setSoTypes] = useState<SOType[]>([]);
  const [soTypeLoading, setSoTypeLoading] = useState(false);
  const [soTypeError, setSoTypeError] = useState<string | null>(null);

  const [docStatuses, setDocStatuses] = useState<DocStatus[]>([]);
  const [docStatusLoading, setDocStatusLoading] = useState(false);
  const [docStatusError, setDocStatusError] = useState<String | null>(null);

  const statuses = useMemo(
    () => [...new Set(records.map((record) => record.status))].sort(),
    [records],
  );

  const filteredRecords = useMemo(() => {
    if (!loaded) return [];
    return records.filter((record) => {
      const date = getRecordDate(record);
      if (!date || date < fromDate || date > toDate) return false;
      if (documentStatus !== "All" && record.status !== documentStatus) return false;
      if (reportType === "advance-booking") {
        if (record.kind !== "sales-order" && record.kind !== "sales-quotation") return false;
        return salesOrderType === "All" ||
          (salesOrderType === "Sales Order" && record.kind === "sales-order") ||
          (salesOrderType === "Sales Quotation" && record.kind === "sales-quotation");
      }
      return reportType === "all" || record.kind === reportType;
    });
  }, [documentStatus, fromDate, loaded, records, reportType, salesOrderType, toDate]);


  useEffect(() => {
    let cancelled = false;

    async function loadDropdowns() {
      setSoTypeLoading(true);
      setDocStatusLoading(true);
      setSoTypeError(null);
      setDocStatusError(null);
      debugger;
      const [soResult, statusResult] = await Promise.allSettled([
        getSOTypes("1"),
        getRepDocStatus("1"),
      ]);

      if (cancelled) return;

      if (soResult.status === "fulfilled") {
        setSoTypes(soResult.value);
      } else {
        setSoTypeError(
          soResult.reason instanceof Error
            ? soResult.reason.message
            : "Failed to load SO Types.",
        );
      }

      if (statusResult.status === "fulfilled") {
        setDocStatuses(statusResult.value);
      } else {
        setDocStatusError(
          statusResult.reason instanceof Error
            ? statusResult.reason.message
            : "Failed to load document statuses.",
        );
      }

      setSoTypeLoading(false);
      setDocStatusLoading(false);
    }

    loadDropdowns();

    return () => {
      cancelled = true;
    };
  }, []);

  async function loadReport() {
    if (!fromDate || !toDate || fromDate > toDate) {
      notify("Choose a valid date range. From Date cannot be after To Date.");
      return;
    }
    setLoading(true);
    try {
      const responses = await Promise.all(
        transactionKinds.map(async (kind) => ({
          kind,
          records: await getTransactions(kind),
        })),
      );
      setRecords(responses.flatMap(({ kind, records: items }) =>
        items.map((record) => ({ ...record, kind })),
      ));
      setLoaded(true);
      notify("Report data loaded.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load report data.");
    } finally {
      setLoading(false);
    }
  }

  function exportReport() {
    if (!filteredRecords.length) {
      notify("Load a report with matching records before exporting.");
      return;
    }
    const header = ["Document", "Report Type", "Party / Godown", "Date", "Reference", "Status", "Amount / Units", "Details"];
    const rows = filteredRecords.map((record) => [
      record.id,
      kindLabels[record.kind],
      record.party,
      getRecordDate(record),
      record.reference,
      record.status,
      record.kind === "stock-transfer" || record.kind === "damage-stock" || record.kind === "inventory-count"
        ? `${record.amount} units`
        : record.amount,
      record.details,
    ]);
    const file = new Blob(
      ["\uFEFF", [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gmart-${reportType}-report-${fromDate}-to-${toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`${filteredRecords.length} report rows exported for Excel.`);
  }

  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) router.push(item.target);
    else if (item.name === "Overview") router.push("/");
  }

  const selectedReport = reportTypes.find((item) => item.value === reportType)?.label ?? "Report";

  return (
    <div className="app-shell">
      <Sidebar activePage="Reports" onNavigate={navigateTo} />
      <main className="main-content">
        <AppBar activePage="Reports" />
        <div className="dashboard-content report-content">
          <section className="customer-welcome">
            <div>
              <div className="eyebrow"><span className="live-dot" /> REPORTING · TRANSACTIONS</div>
              <h1>Reports</h1>
              <p className="welcome-subtitle">Filter transaction records by report type, date, and document status.</p>
            </div>
          </section>

          <section className="panel reports-panel">
            <div className="report-filters">
              <label className="form-field report-type-field">
                <span>Report Type</span>
                <Select value={reportType} onChange={(event) => setReportType(event.target.value as ReportType)}>
                  {reportTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </Select>
              </label>
              <Button className="report-load-button" type="button" onClick={loadReport} disabled={loading}>
                <Icon name="activity" size={15} /> {loading ? "Loading..." : "Load"}
              </Button>
              <label className="form-field report-so-type-field">
                <span>SO Type</span>
                <Select
                  value={salesOrderType}
                  onChange={(event) => setSalesOrderType(event.target.value)}
                  disabled={reportType !== "advance-booking"}
                >
                  <option>All</option>
                  <option>Sales Order</option>
                  <option>Sales Quotation</option>
                </Select>
              </label>
              <label className="form-field report-from-date">
                <span>From Date</span>
                <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} required />
              </label>
              <label className="form-field report-to-date">
                <span>To Date</span>
                <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} required />
              </label>
              <label className="form-field report-document-status">
                <span>DocStatus</span>

                <Select
                  value={documentStatus}
                  onChange={(event) => setDocumentStatus(event.target.value)}
                  disabled={docStatusLoading}
                >
                  <option value="All">All</option>

                  {docStatuses.map((status) => (
                    <option key={status.code} value={status.code}>
                      {status.name}
                    </option>
                  ))}
                </Select>

                {docStatusError && (
                  <p className="error-message">{docStatusError}</p>
                )}

              </label>
            </div>

            <div className="report-results-heading">
              <div>
                <strong>{selectedReport}</strong>
                <span>{loaded ? `${filteredRecords.length} record${filteredRecords.length === 1 ? "" : "s"}` : "Set filters, then select Load."}</span>
              </div>
              <span className="report-demo-note">Demo transaction data</span>
            </div>

            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>DOCUMENT</th><th>TYPE</th><th>PARTY / GODOWN</th><th>DATE</th>
                    <th>REFERENCE</th><th>STATUS</th><th>AMOUNT / UNITS</th><th>DETAILS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={`${record.kind}-${record.id}`}>
                      <td>{record.id}</td>
                      <td>{kindLabels[record.kind]}</td>
                      <td>{record.party}</td>
                      <td>{getRecordDate(record)}</td>
                      <td>{record.reference}</td>
                      <td><span className={`status-pill ${["Paid", "Received", "Completed", "Refunded", "Returned", "Issued", "Counted", "Deposited"].includes(record.status) ? "status-completed" : "status-pending"}`}><i />{record.status}</span></td>
                      <td>{record.kind === "stock-transfer" || record.kind === "damage-stock" || record.kind === "inventory-count" ? `${record.amount.toLocaleString("en-IN")} units` : formatCurrency(record.amount)}</td>
                      <td>{record.details}</td>
                    </tr>
                  ))}
                  {!filteredRecords.length && (
                    <tr><td className="report-empty" colSpan={8}>
                      {loaded ? "No records match the selected report and filters." : "Load a report to display matching transaction records."}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="report-actions">
              <Button type="button" onClick={exportReport} disabled={!filteredRecords.length}>
                <Icon name="download" size={15} /> Export To Excel
              </Button>
              <Button type="button" variant="secondary" onClick={() => {
                setLoaded(false);
                setRecords([]);
                setReportType("advance-booking");
                setSalesOrderType("All");
                setDocumentStatus("All");
                notify("Report filters cleared.");
              }}>Cancel</Button>
            </div>
            <p className="report-footnote">Export creates an Excel-compatible CSV file. Data is stored in memory and is not connected to a live accounting system.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
