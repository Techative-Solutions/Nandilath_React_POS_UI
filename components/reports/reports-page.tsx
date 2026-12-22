// "use client";

// import { useEffect, useMemo, useState } from "react";
// import { useRouter } from "next/navigation";
// import { AppBar } from "@/components/layout/app-bar";
// import { Sidebar, type NavigationItem } from "@/components/layout/sidebar";
// import { Button } from "@/components/ui/button";
// import { Icon } from "@/components/ui/icon";
// import { Input, Select } from "@/components/ui/fields";
// import { useToast } from "@/hooks/use-toast";
// import { getTransactions } from "@/services/api";
// import { formatCurrency } from "@/services/orders";
// import type { BusinessTransaction, TransactionKind } from "@/types/pos";
// import { getSOTypes, getRepDocStatus, SOType, DocStatus } from "@/services/report-api";

// const reportTypes = [
//   { value: "advance-booking", label: "Advance Booking Details" },
//   { value: "all", label: "All Transactions" },
//   { value: "ABD", label: "Advance Booking Details" },
//   { value: "ABI", label: "Advance Booking Items" },
//   { value: "POD", label: "Purchase Order Details" },
//   { value: "PR", label: "Purchase Register" },
//   { value: "OGRPO", label: "Open Goods Received PO" },
//   { value: "PRD", label: "Purchase Return Details" },
//   { value: "SRWGPB", label: "SALES REPORT WITH GP-BRANCH" },
//   { value: "FINOR", label: "Finance Outstanding Report" },
//   { value: "SIALL", label: "Stock In all whs Brand and Priority wise" },
//   { value: "SIOD", label: "Stock In Out Details" },
//   { value: "SMCDR", label: "Sales Man Commission Detailed Report" },
//   { value: "STOR", label: "Stock Transfer Outward Report" },
//   { value: "STIR", label: "Stock Transfer Inward Report" },
//   { value: "EWDR", label: "Extended Warranty Details Report" },
//   { value: "CLR", label: "Customer Ledger Report" },
//   { value: "DBER", label: "Daily Branch Expense Report" },
//   { value: "SHLDR", label: "Sales Header Level Details Report" },
//   { value: "PPLDR", label: "Purchase Product Level Details Register" },
//   { value: "EWR", label: "Extended Warranty Register" },
//   { value: "BPR", label: "BranchWise Price Report" },
//   { value: "CBR", label: "Cash Book Report" },
//   { value: "CBOR", label: "Customer BillWise Outstanding Report" },
//   { value: "UCRI", label: "Unreconciled Cheque Report-Incoming" },
//   { value: "PCR", label: "Postdated Cheque Report" },
//   { value: "IPD", label: "Incoming Payment Details" },
//   { value: "OPD", label: "Outgoing Payment Details" },
//   { value: "CCPD", label: "Credit Card Payment Details" },
//   { value: "RCD", label: "Received Cheque Details" },
//   { value: "GRPD", label: "Goods Receipt Details" },
//   { value: "GRTD", label: "Goods Return Details" },
//   { value: "DSTD", label: "Damage Stock Transfer Details" },
//   { value: "PRHD", label: "Purchase Return Header Details" },
//   { value: "GRTHD", label: "Goods Return Header Details" },
//   { value: "GRCHD", label: "Goods Receipt Header Details" },
//   { value: "CDSQR", label: "Categorywise Dailey Sales Quantity Report" },
//   { value: "CSR", label: "Committed Stock Report" },
//   { value: "DBR", label: "Day Book Report" },
//   { value: "EWBSR", label: "EWay Bill Sales Report" },
//   { value: "FINORN", label: "Finanace Outstanding Report-New" },
//   { value: "CBRN", label: "Cash Book Report New" },
//   { value: "SQT", label: "Sales Quotation Details" },
//   { value: "INCR", label: "Inventory Counting Report" },
//   { value: "DOS", label: "Daily Offer Status" }
// ] as const;

// type ReportType = (typeof reportTypes)[number]["value"];
// type ReportRecord = BusinessTransaction & { kind: TransactionKind };

// const transactionKinds: TransactionKind[] = [
//   "invoice", "cash-bill", "incoming-payment", "ar-credit-note", "sales-quotation",
//   "sales-order", "grpo", "goods-return", "ap-invoice", "ap-credit-note",
//   "stock-transfer", "goods-receipt", "damage-stock", "deposit",
//   "inventory-count", "sales-return",
// ];

// const kindLabels: Record<TransactionKind, string> = {
//   invoice: "Sales Invoice",
//   "cash-bill": "Cash Bill",
//   "incoming-payment": "Payment",
//   "ar-credit-note": "AR Credit Note",
//   "sales-quotation": "Sales Quotation",
//   "sales-order": "Sales Order",
//   grpo: "GRPO",
//   "goods-return": "Goods Return",
//   "ap-invoice": "AP Invoice",
//   "ap-credit-note": "AP Credit Note",
//   "stock-transfer": "Stock Transfer",
//   "goods-receipt": "Goods Receipt",
//   "damage-stock": "Damage Stock",
//   deposit: "Deposit",
//   "inventory-count": "Inventory Count",
//   "sales-return": "Sale Return",
// };

// function getRecordDate(record: ReportRecord) {
//   const parsed = new Date(record.date);
//   if (Number.isNaN(parsed.getTime())) return "";
//   const year = parsed.getFullYear();
//   const month = String(parsed.getMonth() + 1).padStart(2, "0");
//   const day = String(parsed.getDate()).padStart(2, "0");
//   return `${year}-${month}-${day}`;
// }

// function csvCell(value: string | number) {
//   const safeValue = String(value).replace(/^[-=+@]/, "'$&");
//   return `"${safeValue.replaceAll('"', '""')}"`;
// }

// export default function ReportsPage() {
//   const { notify } = useToast();
//   const router = useRouter();
//   const [reportType, setReportType] = useState<ReportType>("advance-booking");
//   const [salesOrderType, setSalesOrderType] = useState("All");
//   const [fromDate, setFromDate] = useState(() => {
//     const today = new Date();
//     return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
//   });
//   const [toDate, setToDate] = useState(() => {
//     const today = new Date();
//     return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
//   });
//   const [documentStatus, setDocumentStatus] = useState("All");
//   const [records, setRecords] = useState<ReportRecord[]>([]);
//   const [loaded, setLoaded] = useState(false);
//   const [loading, setLoading] = useState(false);

//   const [soTypes, setSoTypes] = useState<SOType[]>([]);
//   const [soTypeLoading, setSoTypeLoading] = useState(false);
//   const [soTypeError, setSoTypeError] = useState<string | null>(null);

//   const [docStatuses, setDocStatuses] = useState<DocStatus[]>([]);
//   const [docStatusLoading, setDocStatusLoading] = useState(false);
//   const [docStatusError, setDocStatusError] = useState<String | null>(null);

//   const statuses = useMemo(
//     () => [...new Set(records.map((record) => record.status))].sort(),
//     [records],
//   );

//   const filteredRecords = useMemo(() => {
//     if (!loaded) return [];
//     return records.filter((record) => {
//       const date = getRecordDate(record);
//       if (!date || date < fromDate || date > toDate) return false;
//       if (documentStatus !== "All" && record.status !== documentStatus) return false;
//       if (reportType === "advance-booking") {
//         if (record.kind !== "sales-order" && record.kind !== "sales-quotation") return false;
//         return salesOrderType === "All" ||
//           (salesOrderType === "Sales Order" && record.kind === "sales-order") ||
//           (salesOrderType === "Sales Quotation" && record.kind === "sales-quotation");
//       }
//       return reportType === "all" || record.kind === reportType;
//     });
//   }, [documentStatus, fromDate, loaded, records, reportType, salesOrderType, toDate]);


//   useEffect(() => {
//     let cancelled = false;

//     async function loadDropdowns() {
//       setSoTypeLoading(true);
//       setDocStatusLoading(true);
//       setSoTypeError(null);
//       setDocStatusError(null);
//       debugger;
//       const [soResult, statusResult] = await Promise.allSettled([
//         getSOTypes("1"),
//         getRepDocStatus("1"),
//       ]);

//       if (cancelled) return;

//       if (soResult.status === "fulfilled") {
//         setSoTypes(soResult.value);
//       } else {
//         setSoTypeError(
//           soResult.reason instanceof Error
//             ? soResult.reason.message
//             : "Failed to load SO Types.",
//         );
//       }

//       if (statusResult.status === "fulfilled") {
//         setDocStatuses(statusResult.value);
//       } else {
//         setDocStatusError(
//           statusResult.reason instanceof Error
//             ? statusResult.reason.message
//             : "Failed to load document statuses.",
//         );
//       }

//       setSoTypeLoading(false);
//       setDocStatusLoading(false);
//     }

//     loadDropdowns();

//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   async function loadReport() {
//     if (!fromDate || !toDate || fromDate > toDate) {
//       notify("Choose a valid date range. From Date cannot be after To Date.");
//       return;
//     }
//     setLoading(true);
//     try {
//       const responses = await Promise.all(
//         transactionKinds.map(async (kind) => ({
//           kind,
//           records: await getTransactions(kind),
//         })),
//       );
//       setRecords(responses.flatMap(({ kind, records: items }) =>
//         items.map((record) => ({ ...record, kind })),
//       ));
//       setLoaded(true);
//       notify("Report data loaded.");
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Could not load report data.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   function exportReport() {
//     if (!filteredRecords.length) {
//       notify("Load a report with matching records before exporting.");
//       return;
//     }
//     const header = ["Document", "Report Type", "Party / Godown", "Date", "Reference", "Status", "Amount / Units", "Details"];
//     const rows = filteredRecords.map((record) => [
//       record.id,
//       kindLabels[record.kind],
//       record.party,
//       getRecordDate(record),
//       record.reference,
//       record.status,
//       record.kind === "stock-transfer" || record.kind === "damage-stock" || record.kind === "inventory-count"
//         ? `${record.amount} units`
//         : record.amount,
//       record.details,
//     ]);
//     const file = new Blob(
//       ["\uFEFF", [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")],
//       { type: "text/csv;charset=utf-8" },
//     );
//     const url = URL.createObjectURL(file);
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `gmart-${reportType}-report-${fromDate}-to-${toDate}.csv`;
//     link.click();
//     URL.revokeObjectURL(url);
//     notify(`${filteredRecords.length} report rows exported for Excel.`);
//   }

//   function navigateTo(item: NavigationItem) {
//     if (item.target.startsWith("/")) router.push(item.target);
//     else if (item.name === "Overview") router.push("/");
//   }

//   const selectedReport = reportTypes.find((item) => item.value === reportType)?.label ?? "Report";

//   return (
//     <div className="app-shell">
//       <Sidebar activePage="Reports" onNavigate={navigateTo} />
//       <main className="main-content">
//         <AppBar activePage="Reports" />
//         <div className="dashboard-content report-content">
//           <section className="customer-welcome">
//             <div>
//               <div className="eyebrow"><span className="live-dot" /> REPORTING · TRANSACTIONS</div>
//               <h1>Reports</h1>
//               <p className="welcome-subtitle">Filter transaction records by report type, date, and document status.</p>
//             </div>
//           </section>

//           <section className="panel reports-panel">
//             <div className="report-filters">
//               <label className="form-field report-type-field">
//                 <span>Report Type</span>
//                 <Select value={reportType} onChange={(event) => setReportType(event.target.value as ReportType)}>
//                   {reportTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
//                 </Select>
//               </label>
//               <Button className="report-load-button" type="button" onClick={loadReport} disabled={loading}>
//                 <Icon name="activity" size={15} /> {loading ? "Loading..." : "Load"}
//               </Button>
//               <label className="form-field report-so-type-field">
//                 <span>SO Type</span>
//                 <Select
//                   value={salesOrderType}
//                   onChange={(event) => setSalesOrderType(event.target.value)}
//                   disabled={reportType !== "advance-booking"}
//                 >
//                   <option>All</option>
//                   <option>Sales Order</option>
//                   <option>Sales Quotation</option>
//                 </Select>
//               </label>
//               <label className="form-field report-from-date">
//                 <span>From Date</span>
//                 <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} required />
//               </label>
//               <label className="form-field report-to-date">
//                 <span>To Date</span>
//                 <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} required />
//               </label>
//               <label className="form-field report-document-status">
//                 <span>DocStatus</span>

//                 <Select
//                   value={documentStatus}
//                   onChange={(event) => setDocumentStatus(event.target.value)}
//                   disabled={docStatusLoading}
//                 >
//                   <option value="All">All</option>

//                   {docStatuses.map((status) => (
//                     <option key={status.code} value={status.code}>
//                       {status.name}
//                     </option>
//                   ))}
//                 </Select>

//                 {docStatusError && (
//                   <p className="error-message">{docStatusError}</p>
//                 )}

//               </label>
//             </div>

//             <div className="report-results-heading">
//               <div>
//                 <strong>{selectedReport}</strong>
//                 <span>{loaded ? `${filteredRecords.length} record${filteredRecords.length === 1 ? "" : "s"}` : "Set filters, then select Load."}</span>
//               </div>
//               <span className="report-demo-note">Demo transaction data</span>
//             </div>

//             <div className="report-table-wrap">
//               <table className="report-table">
//                 <thead>
//                   <tr>
//                     <th>DOCUMENT</th><th>TYPE</th><th>PARTY / GODOWN</th><th>DATE</th>
//                     <th>REFERENCE</th><th>STATUS</th><th>AMOUNT / UNITS</th><th>DETAILS</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {filteredRecords.map((record) => (
//                     <tr key={`${record.kind}-${record.id}`}>
//                       <td>{record.id}</td>
//                       <td>{kindLabels[record.kind]}</td>
//                       <td>{record.party}</td>
//                       <td>{getRecordDate(record)}</td>
//                       <td>{record.reference}</td>
//                       <td><span className={`status-pill ${["Paid", "Received", "Completed", "Refunded", "Returned", "Issued", "Counted", "Deposited"].includes(record.status) ? "status-completed" : "status-pending"}`}><i />{record.status}</span></td>
//                       <td>{record.kind === "stock-transfer" || record.kind === "damage-stock" || record.kind === "inventory-count" ? `${record.amount.toLocaleString("en-IN")} units` : formatCurrency(record.amount)}</td>
//                       <td>{record.details}</td>
//                     </tr>
//                   ))}
//                   {!filteredRecords.length && (
//                     <tr><td className="report-empty" colSpan={8}>
//                       {loaded ? "No records match the selected report and filters." : "Load a report to display matching transaction records."}
//                     </td></tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="report-actions">
//               <Button type="button" onClick={exportReport} disabled={!filteredRecords.length}>
//                 <Icon name="download" size={15} /> Export To Excel
//               </Button>
//               <Button type="button" variant="secondary" onClick={() => {
//                 setLoaded(false);
//                 setRecords([]);
//                 setReportType("advance-booking");
//                 setSalesOrderType("All");
//                 setDocumentStatus("All");
//                 notify("Report filters cleared.");
//               }}>Cancel</Button>
//             </div>
//             <p className="report-footnote">Export creates an Excel-compatible CSV file. Data is stored in memory and is not connected to a live accounting system.</p>
//           </section>
//         </div>
//       </main>
//     </div>
//   );
// }
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppBar } from "@/components/layout/app-bar";
import { Sidebar, type NavigationItem } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input, Select } from "@/components/ui/fields";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";


/* ------------------------------------------------------------------ */
/* CONFIG                                                              */
/* ------------------------------------------------------------------ */

// Address of your API (the same one that opens Swagger).
const API_BASE = "https://localhost:44339";

// Same user id you were already using.
const USER_ID = "1";

// value = dropdown code, apiName = exact stored procedure name allowed by the backend.
// apiName: null = the backend has no procedure for this report yet.
const reportTypes: { value: string; label: string; apiName: string | null }[] = [
  { value: "ABD", label: "Advance Booking Details", apiName: "Advance Booking Details" },
  { value: "ABI", label: "Advance Booking Items", apiName: "Advance Booking Items" },
  { value: "POD", label: "Purchase Order Details", apiName: "Purchase order Details" },
  { value: "PR", label: "Purchase Register", apiName: "Purchase Register" },
  { value: "OGRPO", label: "Open Goods Received PO", apiName: "Open Goods Received PO" },
  { value: "PRD", label: "Purchase Return Details", apiName: "Purchase Return Details" },
  { value: "SRWGPB", label: "SALES REPORT WITH GP-BRANCH", apiName: null },
  { value: "FINOR", label: "Finance Outstanding Report", apiName: "Finance Outstanding Report" },
  { value: "SIALL", label: "Stock In all whs Brand and Priority wise", apiName: "Stock In all Whs Brand and Priority wise" },
  { value: "SIOD", label: "Stock In Out Details", apiName: "Stock In Out Details" },
  { value: "SMCDR", label: "Sales Man Commission Detailed Report", apiName: "Sales Man Commission Detailed Report" },
  { value: "STOR", label: "Stock Transfer Outward Report", apiName: "Stock Transfer Outward Report" },
  { value: "STIR", label: "Stock Transfer Inward Report", apiName: "Stock Transfer Inward Report" },
  { value: "EWDR", label: "Extended Warranty Details Report", apiName: "Extended Warranty Details Report" },
  { value: "CLR", label: "Customer Ledger Report", apiName: "Customer Ledger Report" },
  { value: "DBER", label: "Daily Branch Expense Report", apiName: null },
  { value: "SHLDR", label: "Sales Header Level Details Report", apiName: null },
  { value: "PPLDR", label: "Purchase Product Level Details Register", apiName: "Purchase Product Level Details Register" },
  { value: "EWR", label: "Extended Warranty Register", apiName: "Extended Warranty Register" },
  { value: "BPR", label: "BranchWise Price Report", apiName: "BranchWise Price Report" },
  { value: "CBR", label: "Cash Book Report", apiName: "Cash Book Report" },
  { value: "CBOR", label: "Customer BillWise Outstanding Report", apiName: null },
  { value: "UCRI", label: "Unreconciled Cheque Report-Incoming", apiName: "Unreconciled Cheque Report-Incoming" },
  { value: "PCR", label: "Postdated Cheque Report", apiName: "Postdated Cheque Report" },
  { value: "IPD", label: "Incoming Payment Details", apiName: "Incoming Payment Details" },
  { value: "OPD", label: "Outgoing Payment Details", apiName: "Outgoing Payment Details" },
  { value: "CCPD", label: "Credit Card Payment Details", apiName: null },
  { value: "RCD", label: "Received Cheque Details", apiName: null },
  { value: "GRPD", label: "Goods Receipt Details", apiName: "Goods Receipt Details" },
  { value: "GRTD", label: "Goods Return Details", apiName: "Goods Return Details" },
  { value: "DSTD", label: "Damage Stock Transfer Details", apiName: "Damage Stock Transfer Details" },
  { value: "PRHD", label: "Purchase Return Header Details", apiName: "Purchase Return Header Details" },
  { value: "GRTHD", label: "Goods Return Header Details", apiName: "Goods Return Header Details" },
  { value: "GRCHD", label: "Goods Receipt Header Details", apiName: "Goods Receipt Header Details" },
  { value: "CDSQR", label: "Categorywise Dailey Sales Quantity Report", apiName: "Categorywise Daily Sales Quantity Report" },
  { value: "CSR", label: "Committed Stock Report", apiName: "Committed Stock Report" },
  { value: "DBR", label: "Day Book Report", apiName: null },
  { value: "EWBSR", label: "EWay Bill Sales Report", apiName: "EWay Bill Sales Report" },
  { value: "FINORN", label: "Finanace Outstanding Report-New", apiName: "Finance Outstanding Report-New" },
  { value: "CBRN", label: "Cash Book Report New", apiName: "Cash Book Report New" },
  { value: "SQT", label: "Sales Quotation Details", apiName: "Sales Quotation Details" },
  { value: "INCR", label: "Inventory Counting Report", apiName: "Inventory Counting Report" },
  { value: "DOS", label: "Daily Offer Status", apiName: "Daily Offer Status" },
];

// Reports that use the SO Type filter.
const SO_TYPE_REPORTS = ["ABD", "ABI"];

type ReportRow = Record<string, unknown>;
type SOType = { code: string | null; name: string | null };
type DocStatus = { code: string | null; name: string | null };

/* ------------------------------------------------------------------ */
/* API HELPERS                                                         */
/* ------------------------------------------------------------------ */

// Turns the browser's vague "Failed to fetch" into something useful.
function describeError(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return `Cannot reach the API at ${API_BASE}. Check that it is running and that CORS allows this site.`;
  }
  return error instanceof Error ? error.message : fallback;
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.message === "string" && body.message) return body.message;
    if (typeof body?.title === "string" && body.title) {
      const details = body.errors
        ? Object.values(body.errors as Record<string, string[]>).flat().join(" ")
        : "";
      return `${body.title} ${details}`.trim();
    }
  } catch {
    // response had no JSON body
  }
  return `${fallback} (HTTP ${response.status})`;
}

async function getSOTypes(userId: string): Promise<SOType[]> {
  const response = await fetch(`${API_BASE}/api/Report/${encodeURIComponent(userId)}`);
  if (!response.ok) throw new Error(await readError(response, "Failed to load SO Types"));
  return (await response.json()) as SOType[];
}

async function getRepDocStatus(userId: string): Promise<DocStatus[]> {
  const response = await fetch(
    `${API_BASE}/api/Report/DocStatus?userId=${encodeURIComponent(userId)}`,
  );
  if (!response.ok) throw new Error(await readError(response, "Failed to load document statuses"));
  return (await response.json()) as DocStatus[];
}

async function getReportData(payload: Record<string, unknown>): Promise<ReportRow[]> {
  const response = await fetch(`${API_BASE}/api/Report/data`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Unable to retrieve report data"));
  }

  const body = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: ReportRow[];
  };

  if (body.success === false) {
    throw new Error(body.message ?? "Unable to retrieve report data.");
  }

  return Array.isArray(body.data) ? body.data : [];
}

/* ------------------------------------------------------------------ */
/* FORMAT HELPERS                                                      */
/* ------------------------------------------------------------------ */

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2}):\d{2}/;

// Table display: dates as dd/mm/yyyy, decimal columns with 2 digits and separators.
function displayCell(value: unknown, isDecimalColumn: boolean): string {
  if (typeof value === "string") {
    const match = ISO_DATE.exec(value);
    if (match) {
      const [, year, month, day, time] = match;
      return time === "00:00" ? `${day}/${month}/${year}` : `${day}/${month}/${year} ${time}`;
    }
  }

  if (typeof value === "number" && isDecimalColumn) {
    return value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return formatCell(value);
}

function csvCell(value: unknown) {
  const text = formatCell(value).replace(/^[-=+@]/, "'$&");
  return `"${text.replaceAll('"', '""')}"`;
}

function toInputDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const { notify } = useToast();
  const router = useRouter();

  const [reportType, setReportType] = useState("");
  const [salesOrderType, setSalesOrderType] = useState("All");
  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    return toInputDate(new Date(today.getFullYear(), 0, 1)); // 1 January of this year
  });
  const [toDate, setToDate] = useState(() => toInputDate(new Date()));
  const [documentStatus, setDocumentStatus] = useState("All");

  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [soTypes, setSoTypes] = useState<SOType[]>([]);
  const [soTypeLoading, setSoTypeLoading] = useState(false);
  const [soTypeError, setSoTypeError] = useState<string | null>(null);

  const [docStatuses, setDocStatuses] = useState<DocStatus[]>([]);
  const [docStatusLoading, setDocStatusLoading] = useState(false);
  const [docStatusError, setDocStatusError] = useState<string | null>(null);

  // Ignores slow responses when the user switches reports quickly.
  const requestId = useRef(0);

  const selectedReport = reportTypes.find((item) => item.value === reportType);
  const usesSoType = SO_TYPE_REPORTS.includes(reportType);

  const columns = useMemo(() => {
    const names = new Set<string>();
    rows.forEach((row) => Object.keys(row).forEach((key) => names.add(key)));
    return [...names];
  }, [rows]);

  /* Load SO Type and DocStatus dropdowns once */
  useEffect(() => {
    let cancelled = false;

    async function loadDropdowns() {
      setSoTypeLoading(true);
      setDocStatusLoading(true);
      setSoTypeError(null);
      setDocStatusError(null);

      const [soResult, statusResult] = await Promise.allSettled([
        getSOTypes(USER_ID),
        getRepDocStatus(USER_ID),
      ]);

      if (cancelled) return;

      if (soResult.status === "fulfilled") {
        setSoTypes(soResult.value);
      } else {
        setSoTypeError(describeError(soResult.reason, "Failed to load SO Types."));
      }

      if (statusResult.status === "fulfilled") {
        setDocStatuses(statusResult.value);
      } else {
        setDocStatusError(
          describeError(statusResult.reason, "Failed to load document statuses."),
        );
      }

      setSoTypeLoading(false);
      setDocStatusLoading(false);
    }

    void loadDropdowns();

    return () => {
      cancelled = true;
    };
  }, []);

  // Columns holding amounts (any decimal value) are formatted with 2 digits and right-aligned.
  const decimalColumns = useMemo(() => {
    const names = new Set<string>();
    rows.forEach((row) =>
      Object.entries(row).forEach(([key, value]) => {
        if (typeof value === "number" && !Number.isInteger(value)) names.add(key);
      }),
    );
    return names;
  }, [rows]);

  /* Reload automatically when a filter changes (only after a report is selected) */
  useEffect(() => {
    if (!reportType) return;
    const timer = window.setTimeout(() => void loadReport(reportType), 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate, documentStatus, salesOrderType]);

  /* Fetch the table records for a report */
  async function loadReport(type: string = reportType) {
    const report = reportTypes.find((item) => item.value === type);

    if (!report) {
      notify("Select a report type first.");
      return;
    }

    if (!report.apiName) {
      setRows([]);
      setLoaded(true);
      setMessage("This report is not available yet.");
      return;
    }

    if (!fromDate || !toDate || fromDate > toDate) {
      notify("Choose a valid date range. From Date cannot be after To Date.");
      return;
    }

    const currentRequest = ++requestId.current;
    setLoading(true);
    setMessage(null);

    try {
      // Only send what the screen knows. The backend fills the other fields with its defaults.
      const data = await getReportData({
        reportName: report.apiName,
        userId: USER_ID,
        fromDate,
        toDate,
        reportDate: toDate, // used by Cash Book reports
        documentStatus: documentStatus === "All" ? "-1" : documentStatus,
        soType:
          SO_TYPE_REPORTS.includes(type) && salesOrderType !== "All"
            ? salesOrderType
            : "-1",
      });

      if (currentRequest !== requestId.current) return;

      setRows(data);
      setLoaded(true);
      setMessage(data.length ? null : "No Data Found");
    } catch (error) {
      if (currentRequest !== requestId.current) return;

      setRows([]);
      setLoaded(true);
      const text = describeError(error, "Could not load report data.");
      setMessage(text);
      notify(text);
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }

  function handleReportChange(value: string) {
    setReportType(value);
    setRows([]);
    setLoaded(false);
    setMessage(null);

    if (value) void loadReport(value);
  }

  // function exportReport() {
  //   if (!rows.length) {
  //     notify("Load a report with records before exporting.");
  //     return;
  //   }

  //   const csv = [columns, ...rows.map((row) => columns.map((column) => row[column]))]
  //     .map((line) => line.map(csvCell).join(","))
  //     .join("\r\n");

  //   const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  //   const url = URL.createObjectURL(file);
  //   const link = document.createElement("a");
  //   link.href = url;
  //   link.download = `rmart-${selectedReport?.value ?? "report"}-${fromDate}-to-${toDate}.csv`;
  //   link.click();
  //   URL.revokeObjectURL(url);
  //   notify(`${rows.length} report rows exported for Excel.`);
  // }
  
// function exportReport() {
//   if (!rows.length) {
//     notify("Load a report with records before exporting.");
//     return;
//   }

//   try {
//     const worksheet = XLSX.utils.json_to_sheet(rows);

//     // Automatically adjust column widths.
//     worksheet["!cols"] = columns.map((column) => ({
//       wch: Math.max(
//         column.length + 3,
//         ...rows.map((row) => String(row[column] ?? "").length + 2),
//         12
//       ),
//     }));

//     // Enable Excel filters.
//     worksheet["!autofilter"] = {
//       ref: XLSX.utils.encode_range({
//         s: { r: 0, c: 0 },
//         e: { r: rows.length, c: columns.length - 1 },
//       }),
//     };

//     const workbook = XLSX.utils.book_new();

//     XLSX.utils.book_append_sheet(
//       workbook,
//       worksheet,
//       "Report"
//     );

//     const fileName =
//       `rmart-${selectedReport?.value ?? "report"}-${fromDate}-to-${toDate}.xlsx`;

//     // Generate actual Excel file.
//     const excelBuffer = XLSX.write(workbook, {
//       bookType: "xlsx",
//       type: "array",
//     });

//     const blob = new Blob([excelBuffer], {
//       type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//     });

//     const url = URL.createObjectURL(blob);

//     const link = document.createElement("a");
//     link.href = url;
//     link.download = fileName;

//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);

//     setTimeout(() => URL.revokeObjectURL(url), 1000);

//     notify(`${rows.length} report rows exported successfully to Excel.`);
//   } catch (error) {
//     console.error("Excel export error:", error);
//     notify("Unable to export Excel file.");
//   }
// }
function exportReport() {
  if (!rows.length) {
    notify("Load a report with records before exporting.");
    return;
  }

  try {
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Automatically adjust column widths.
    worksheet["!cols"] = columns.map((column) => ({
      wch: Math.max(
        column.length + 3,
        ...rows.map((row) => String(row[column] ?? "").length + 2),
        12
      ),
    }));

    // Enable Excel filters.
    worksheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: rows.length, c: columns.length - 1 },
      }),
    };

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");

    // Use the exact report display name (like strRepName in the Windows app)
    const rawReportName = (
      selectedReport?.label ??
      selectedReport?.value ??
      "Report"
    )
      .replace(/[<>:"/\\|?*]+/g, "")
      .trim();

    const fileName =
      fromDate && toDate
        ? `${rawReportName}_${fromDate}_to_${toDate}.xlsx`
        : `${rawReportName}.xlsx`;

    // Generate actual Excel file.
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    notify(`${rows.length} report rows exported successfully to Excel.`);
  } catch (error) {
    console.error("Excel export error:", error);
    notify("Unable to export Excel file.");
  }
}


  function navigateTo(item: NavigationItem) {
    if (item.target.startsWith("/")) router.push(item.target);
    else if (item.name === "Overview") router.push("/");
  }

  const emptyText = loading
    ? "Loading report data..."
    : message
      ? message
      : loaded
        ? "No Data Found"
        : "Select a report type to display its records.";

  return (
    <div className="app-shell">
      <Sidebar activePage="Reports" onNavigate={navigateTo} />
      <main className="main-content">
        <AppBar activePage="Reports" />
        <div className="dashboard-content report-content">
          <section className="customer-welcome">
            <div>
              <div className="eyebrow">
                <span className="live-dot" /> REPORTING · TRANSACTIONS
              </div>
              <h1>Reports</h1>
              <p className="welcome-subtitle">
                Select a report type to view its records. Use the filters to narrow the results.
              </p>
            </div>
          </section>

          <section className="panel reports-panel">
            <div className="report-filters">
              <label className="form-field report-type-field">
                <span>Report Type</span>
                <Select
                  value={reportType}
                  onChange={(event) => handleReportChange(event.target.value)}
                >
                  <option value="">Select a report</option>
                  {reportTypes.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </label>

              <Button
                className="report-load-button"
                type="button"
                onClick={() => void loadReport()}
                disabled={loading || !reportType}
              >
                <Icon name="activity" size={15} /> {loading ? "Loading..." : "Load"}
              </Button>

              <label className="form-field report-so-type-field">
                <span>SO Type</span>
                <Select
                  value={salesOrderType}
                  onChange={(event) => setSalesOrderType(event.target.value)}
                  disabled={!usesSoType || soTypeLoading}
                >
                  <option value="All">All</option>
                  {soTypes.map((type, index) => (
                    <option key={type.code ?? index} value={type.code ?? ""}>
                      {type.name}
                    </option>
                  ))}
                </Select>
                {soTypeError && <p className="error-message">{soTypeError}</p>}
              </label>

              <label className="form-field report-from-date">
                <span>From Date</span>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field report-to-date">
                <span>To Date</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field report-document-status">
                <span>DocStatus</span>
                <Select
                  value={documentStatus}
                  onChange={(event) => setDocumentStatus(event.target.value)}
                  disabled={docStatusLoading}
                >
                  <option value="All">All</option>
                  {docStatuses.map((status, index) => (
                    <option key={status.code ?? index} value={status.code ?? ""}>
                      {status.name}
                    </option>
                  ))}
                </Select>
                {docStatusError && <p className="error-message">{docStatusError}</p>}
              </label>
            </div>

            <div className="report-results-heading">
              <div>
                <strong>{selectedReport?.label ?? "Report"}</strong>
                <span>
                  {loading
                    ? "Loading..."
                    : loaded && rows.length
                      ? `${rows.length} record${rows.length === 1 ? "" : "s"}`
                      : "Select a report type to load records."}
                </span>
              </div>
            </div>

            <div className="report-table-wrap" style={{ overflow: "auto" }}>
              <table className="report-table">
                {columns.length > 0 && (
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th
                          key={column}
                          style={{
                            whiteSpace: "nowrap",
                            textAlign: decimalColumns.has(column) ? "right" : undefined,
                          }}
                        >
                          {column.toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td
                          key={column}
                          style={{
                            whiteSpace: "nowrap",
                            textAlign: decimalColumns.has(column) ? "right" : undefined,
                          }}
                        >
                          {displayCell(row[column], decimalColumns.has(column))}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td className="report-empty" colSpan={Math.max(columns.length, 1)}>
                        {emptyText}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="report-actions">
              <Button type="button" onClick={exportReport} disabled={!rows.length}>
                <Icon name="download" size={15} /> Export To Excel
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  requestId.current += 1;
                  setLoading(false);
                  setLoaded(false);
                  setRows([]);
                  setMessage(null);
                  setReportType("");
                  setSalesOrderType("All");
                  setDocumentStatus("All");
                  notify("Report filters cleared.");
                }}
              >
                Cancel
              </Button>
            </div>
            <p className="report-footnote">
              Export creates an Excel-compatible CSV file of the records shown above.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

