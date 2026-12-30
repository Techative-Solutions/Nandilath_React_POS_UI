
// "use client";

// import React, { useEffect, useMemo, useRef, useState } from "react";
// import axios from "axios";
// import type { CreateBusinessTransactionInput } from "@/types/pos";
// import {
//     getCustomerCodes,
//     getCustomerDetails,
//     type SalesInvoiceCustomerDetails,
//     type GSTTypeOption,
//     type PlaceOfSupplyOption,
//     searchItems,
//     TaxCodeOption,
//     FinanceTypeOption,
// } from "@/services/api";
// import { API_ROUTES } from "@/constants/api-routes";
// import { getDeliveryWarehouses, type DeliveryWarehouse } from "@/services/common-api";
// import ThemePopup from "../ui/ThemePopup";

// interface CustomerCodeOption {
//     custId: string;
// }

// function normalizeCustomerDetails(value: unknown): SalesInvoiceCustomerDetails {
//     const raw = (value ?? {}) as Record<string, unknown>;

//     const read = (camel: string, pascal: string): string | null => {
//         const result = raw[camel] ?? raw[pascal];
//         return result === null || result === undefined ? null : String(result);
//     };

//     const balanceValue = raw.balance ?? raw.Balance;
//     const balance =
//         balanceValue === null || balanceValue === undefined || balanceValue === ""
//             ? 0
//             : Number(balanceValue);

//     return {
//         CardCode: read("cardCode", "CardCode") ?? "",
//         CardName: read("cardName", "CardName") ?? "",
//         County: read("county", "County"),
//         Street: read("street", "Street"),
//         Block: read("block", "Block"),
//         ZipCode: read("zipCode", "ZipCode"),
//         PANNo: read("panNo", "PANNo"),
//         GSTinNo: read("gsTinNo", "GSTinNo"),
//         GSTType: read("gstType", "GSTType"),
//         PlaceSupply: read("placeSupply", "PlaceSupply"),
//         City: read("city", "City"),
//         State: read("state", "State"),
//         Country: read("country", "Country"),
//         Balance: Number.isFinite(balance) ? balance : 0,
//     };
// }
// interface InvoiceList {
//     rowId: string;
//     docEntry: string;
//     docNum: string;
// }
// interface SalesInvoicePageProps {
//     currentDate: string;
//     userId: string;
//     onCancel: () => void;
//     onSave: (input: CreateBusinessTransactionInput) => void | Promise<void>;
// }

// export default function SalesInvoicePage({
//     currentDate,
//     userId,
//     onCancel,
// }: SalesInvoicePageProps) {
//     const [customerCode, setCustomerCode] = useState("");
//     const searchRequestId = useRef(0);
//     const selectedCustomerCodeRef = useRef("");

//     const [customerDetails, setCustomerDetails] =
//         useState<SalesInvoiceCustomerDetails | null>(null);

//     const [invoiceDate, setInvoiceDate] = useState(currentDate);
//     const [amount, setAmount] = useState("");
//     const [paymentMethod, setPaymentMethod] = useState("Cash");
//     const [notes, setNotes] = useState("");
//     const [transType, setTransType] = useState("");
//     const [invoiceList, setInvoiceList] = useState<InvoiceList[]>([]);
//     // Item search UI state. API integration can be added without changing this layout.
//     const [itemSearchBy, setItemSearchBy] = useState("Item");
//     const [itemSearchText, setItemSearchText] = useState("");
//     const [showItemDropdown, setShowItemDropdown] = useState(false);
//     const [itemSuggestions, setItemSuggestions] = useState<any[]>([]);
//     const [searchingItems, setSearchingItems] = useState(false);
//     const [loadingSelectedItem, setLoadingSelectedItem] = useState(false);
//     const [itemSelectionError, setItemSelectionError] = useState("");
//     const itemRequestId = useRef(0);
//     const [selectedSalesEmployee, setSelectedSalesEmployee] = useState("");
//     const [taxCode, setTaxCode] = useState<TaxCodeOption[]>([]);
//     const [financeType, setFinanceType] = useState<FinanceTypeOption[]>([]);
//     const [creditType, setCreditType] = useState<string[]>([]);
//     const [approvalList, setApprovalList] = useState<{ descr: string }[]>([]);
//     const [popup, setPopup] = useState({
//         open: false,
//         message: "",
//         type: "info" as "success" | "error" | "warning" | "info",
//     });

//     const showPopup = (
//         message: string,
//         type: "success" | "error" | "warning" | "info" = "info"
//     ) => {
//         setPopup({ open: true, message, type });
//     };
//     type InvoiceItemRow = Record<string, any> & {
//         code: string;
//         description: string;
//         quantity: number;
//         price: number;
//     };
//     // const [salesEmployees, setSalesEmployees] = useState<
//     //     Array<{ Code: string; Name: string }>
//     // >([]);
//     const [salesEmployees, setSalesEmployees] = useState<string[]>([])
//     const [insType, setInsType] = useState<string[]>([]);
//     const [deliveryWarehouses, setDeliveryWarehouses] = useState<DeliveryWarehouse[]>([]);
//     const [selectedItems, setSelectedItems] = useState<InvoiceItemRow[]>([]);
//     const recalculateTotals = async (rows: any[]) => {
//         try {
//             const requestData = {
//                 Rows: rows,
//                 DiscountPercent: documentTotals.discountPercent,
//                 DiscountValue: documentTotals.discountValue,
//                 DocumentMode: "SalesInvoice",
//             };

//             const response = await axios.post(
//                 API_ROUTES.calculateTotals,
//                 requestData
//             );

//             const result = response.data?.data ?? response.data;

//             if (result?.success === false || result?.Success === false) {
//                 throw new Error(result?.message ?? "Total calculation failed.");
//             }

//             const totals = result?.totals ?? result?.Totals ?? result;

//             setDocumentTotals({
//                 totalBeforeDiscount: Number(totals.totalBeforeDiscount ?? totals.TotalBeforeDiscount ?? 0),
//                 discountPercent: Number(totals.discountPercent ?? totals.DiscountPercent ?? 0),
//                 discountValue: Number(totals.discountValue ?? totals.DiscountValue ?? 0),
//                 tax: Number(totals.tax ?? totals.Tax ?? 0),
//                 rounding: Number(totals.rounding ?? totals.Rounding ?? 0),
//                 documentTotal: Number(totals.documentTotal ?? totals.DocumentTotal ?? 0),
//                 balanceDue: Number(totals.balanceDue ?? totals.BalanceDue ?? 0),
//             });

//         } catch (error) {
//             console.error("Calculate Totals Error:", error);
//         }
//     };
//     const handleRowChange = async (
//         index: number,
//         key: string,
//         value: any
//     ) => {
//         const updatedRows = selectedItems.map((row: any, rowIndex: number) => {
//             if (rowIndex !== index) return row;

//             const updated = { ...row };

//             if (key === "Quantity" || key === "quantity") {
//                 const qty = Number(value) || 0;

//                 updated.quantity = qty;
//                 updated.Quantity = qty;
//             } else {
//                 updated[key] = value;
//             }

//             return updated;
//         });

//         setSelectedItems(updatedRows);

//         // Recalculate totals when quantity, price or discount changes.
//         if (
//             ["Quantity", "quantity", "Price", "price", "Discount", "discount", "Tax", "tax"]
//                 .includes(key)
//         ) {
//             await recalculateTotals(updatedRows);
//         }
//     };
//     const totalsRequestId = useRef(0);

//     const callCalculateTotals = async (rows: InvoiceItemRow[]) => {
//         const requestId = ++totalsRequestId.current;
//         try {
//             const response = await axios.post(
//                 `${API_ROUTES.apiBaseUrl}/api/SalesOrder/CalculateTotals`,
//                 {
//                     CardCode: customerDetails?.CardCode ?? customerCode,
//                     Rows: rows,
//                     DiscountPercent: Number(discountPercent) || 0,
//                     DiscountAmount: Number(discountAmount) || 0,
//                 }
//             );

//             if (requestId !== totalsRequestId.current) return;

//             const result = response.data?.data ?? response.data?.Data ?? response.data;
//             const totals = result?.totals ?? result?.Totals ?? result ?? {};

//             setDocumentTotals({
//                 totalBeforeDiscount: Number(totals.totalBeforeDiscount ?? totals.TotalBeforeDiscount ?? 0),
//                 discountPercent: Number(totals.discountPercent ?? totals.DiscountPercent ?? 0),
//                 discountValue: Number(totals.discountValue ?? totals.DiscountValue ?? 0),
//                 tax: Number(totals.tax ?? totals.Tax ?? 0),
//                 rounding: Number(totals.rounding ?? totals.Rounding ?? 0),
//                 documentTotal: Number(totals.documentTotal ?? totals.DocumentTotal ?? 0),
//                 balanceDue: Number(totals.balanceDue ?? totals.BalanceDue ?? 0),
//             });
//         } catch (error) {
//             console.error("CalculateTotals API error:", error);
//         }
//     };

//     const handleUpdateItemField = (rowIndex: number, key: string, value: unknown) => {
//         const updatedRows = selectedItems.map((row, index) => {
//             if (index !== rowIndex) return row;
//             const updated: InvoiceItemRow = { ...row, [key]: value };
//             if (key === "Quantity" || key === "quantity") {
//                 const qty = Number(value) || 0;
//                 updated.quantity = qty;
//                 updated.Quantity = qty;
//             }
//             return updated;
//         });

//         setSelectedItems(updatedRows);

//         if (key === "Quantity" || key === "quantity") {
//             void callCalculateTotals(updatedRows);
//         }
//     };
//     const [documentTotals, setDocumentTotals] = useState({
//         totalBeforeDiscount: 0,
//         discountPercent: 0,
//         discountValue: 0,
//         tax: 0,
//         rounding: 0,
//         documentTotal: 0,
//         balanceDue: 0,
//     });
//     const invoiceVisibleColumnDefinitions = [
//         { key: "chkwrty", label: "Warranty", aliases: ["chkwrty", "Warranty", "BaseItem"] },
//         { key: "SalesEmployee", label: "Sales Employee", aliases: ["SalesEmployee", "salesEmployee"] },
//         { key: "DONum", label: "DO Number", aliases: ["DONum", "DONumber", "doNum"] },
//         { key: "btnView", label: "View", aliases: ["btnView", "View"] },
//         { key: "InvoiceNumber", label: "Invoice Number", aliases: ["InvoiceNumber", "invoiceNumber"] },
//         { key: "InsAmt", label: "Insurance Amount", aliases: ["InsAmt", "insAmt"] },
//         { key: "InvDE", label: "Invoice Details", aliases: ["InvDE", "invDE"] },
//         { key: "SITypeCmb", label: "Invoice Type", aliases: ["SITypeCmb", "SIType", "siTypeCmb"] },
//         { key: "DelWarehouse", label: "Delivery Warehouse", aliases: ["DelWarehouse", "DeliveryWarehouse", "delWarehouse"] },
//         { key: "Description", label: "Description", aliases: ["Description", "ItemName", "ItemDescription", "description"] },
//         { key: "MRP", label: "MRP", aliases: ["MRP", "mrp"] },
//         { key: "Price", label: "Floor Price", aliases: ["Price", "price", "UnitPrice"] },
//         { key: "AgeDays", label: "Age Days", aliases: ["AgeDays", "ageDays"] },
//         { key: "Cumulative", label: "Cumulative", aliases: ["Cumulative", "cumulative"] },
//         { key: "Quantity", label: "Quantity", aliases: ["Quantity", "quantity"] },
//         { key: "InStock", label: "In Stock", aliases: ["InStock", "Instock", "inStock"] },
//         { key: "BranchStock", label: "Branch Stock", aliases: ["BranchStock", "Branchstock", "branchStock"] },
//         { key: "FreeText", label: "Free Text", aliases: ["FreeText", "freeText"] },
//     ];

//     const getItemColumnSourceKey = (row: InvoiceItemRow, key: string) => {
//         const definition = invoiceVisibleColumnDefinitions.find((column) => column.key === key);
//         const aliases = definition?.aliases ?? [key];
//         const rowKeys = Object.keys(row);
//         return aliases.find((alias) => rowKeys.some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase()))
//             ?? rowKeys.find((rowKey) => rowKey.toLowerCase() === key.toLowerCase());
//     };

//     const itemGridColumns = useMemo(() => {
//         const firstRow = selectedItems[0];
//         if (!firstRow) return ["Description", "MRP", "Price", "AgeDays", "Cumulative", "Quantity", "InStock", "BranchStock"];

//         return invoiceVisibleColumnDefinitions
//             .filter((column) => {
//                 // Keep only columns actually supplied by the item-details API.
//                 // Product/LineId/Tax/Discount and other legacy-hidden fields never appear here.
//                 return column.aliases.some((alias) =>
//                     Object.keys(firstRow).some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase())
//                 );
//             })
//             .map((column) => column.key);
//     }, [selectedItems]);

//     const getItemColumnLabel = (key: string) =>
//         invoiceVisibleColumnDefinitions.find((column) => column.key === key)?.label ?? key;

//     const getItemColumnValue = (row: InvoiceItemRow, key: string) => {
//         const sourceKey = getItemColumnSourceKey(row, key);
//         const value = sourceKey ? row[sourceKey] : undefined;
//         if (value === null || value === undefined || value === "") return "—";
//         if (typeof value === "boolean") return value ? "Yes" : "No";
//         if (typeof value === "object") return JSON.stringify(value);
//         return String(value);
//     };

//     const handleDeleteItem = (rowIndex: number) => {
//         setActiveItemIndex((current) => {
//             if (current === null) return null;
//             if (current === rowIndex) return null;
//             return current > rowIndex ? current - 1 : current;
//         });
//         setSelectedItems((previous) =>
//             previous.filter((_, index) => index !== rowIndex)
//         );
//     };

//     const [gstTypes, setGstTypes] = useState<GSTTypeOption[]>([]);
//     const [placeOfSupplyOptions, setPlaceOfSupplyOptions] = useState<PlaceOfSupplyOption[]>([]);
//     const [selectedGSTType, setSelectedGSTType] = useState("");
//     const [selectedPlaceOfSupply, setSelectedPlaceOfSupply] = useState("");
//     const [loadingDropdowns, setLoadingDropdowns] = useState(false);
//     const [dropdownError, setDropdownError] = useState("");

//     const [suggestions, setSuggestions] = useState<CustomerCodeOption[]>([]);
//     const [showDropdown, setShowDropdown] = useState(false);
//     const [activeIndex, setActiveIndex] = useState(-1);

//     const [searching, setSearching] = useState(false);
//     const [loadingDetails, setLoadingDetails] = useState(false);
//     const [customerError, setCustomerError] = useState("");
//     const [saving, setSaving] = useState(false);
//     const [showCustomerDetails, setShowCustomerDetails] = useState(false);
//     const [showPaymentModal, setShowPaymentModal] = useState(false);
//     const [showSerialModal, setShowSerialModal] = useState(false);
//     const [serialFindQuery, setSerialFindQuery] = useState("");
//     const [serialSelectedIdx, setSerialSelectedIdx] = useState<number>(0);
//     const [serialLoadInput, setSerialLoadInput] = useState("");
//     const [serialDraftMap, setSerialDraftMap] = useState<Record<number, Array<{
//         serialNo: string;
//         quantity: number;
//         warehouse: string;
//         agingDays: number;
//         selected: boolean;
//         SysNumber?: number | string | null;
//         BinEntry?: number | string | null;
//         InDate?: string | null;
//         ItemCode?: string;
//         WhsCode?: string;
//     }>>>({});
//     const [serialHeaderRows, setSerialHeaderRows] = useState<Record<string, any>[]>([]);
//     const [serialHeaderLoading, setSerialHeaderLoading] = useState(false);
//     const [serialDetailLoading, setSerialDetailLoading] = useState(false);
//     const [serialScanLoading, setSerialScanLoading] = useState(false);
//     const [serialError, setSerialError] = useState("");
//     const serialHeaderRequestId = useRef(0);
//     const serialDetailRequestId = useRef(0);
//     const [serialSearchSuggestions, setSerialSearchSuggestions] = useState<any[]>([]);
//     const [serialSearchLoading, setSerialSearchLoading] = useState(false);

//     const unwrapSerialResponse = (responseData: any): any => {
//         let value = responseData;
//         for (let depth = 0; depth < 5; depth += 1) {
//             if (!value || typeof value !== "object" || Array.isArray(value)) break;
//             const nested =
//                 value.data ?? value.Data ?? value.result ?? value.Result ??
//                 value.payload ?? value.Payload;
//             if (nested === undefined || nested === value) break;
//             value = nested;
//         }
//         return value;
//     };

//     const getSerialResponseRows = (responseData: any): any[] => {
//         const value = unwrapSerialResponse(responseData);
//         if (Array.isArray(value)) return value;
//         const rows =
//             value?.rows ?? value?.Rows ??
//             value?.items ?? value?.Items ??
//             value?.serials ?? value?.Serials ??
//             value?.serialDetails ?? value?.SerialDetails ??
//             value?.details ?? value?.Details;
//         return Array.isArray(rows) ? rows : [];
//     };

//     const getSerialHeaderValue = (header: Record<string, any>, ...keys: string[]) => {
//         for (const key of keys) {
//             const value = header?.[key];
//             if (value !== null && value !== undefined && value !== "") return value;
//         }
//         return "";
//     };

//     const getSerialActionRequest = (
//         header: Record<string, any>,
//         action: "2" | "3" | "4",
//         searchText = ""
//     ) => ({
//         ItemCode: String(getSerialHeaderValue(header, "ItemCode", "itemCode", "Product", "code")).trim(),
//         WhsCode: String(getSerialHeaderValue(header, "WhsCode", "whsCode", "Warehouse", "warehouse", "DelWarehouse")).trim(),
//         LineNo: String(getSerialHeaderValue(
//             header, "LineNo", "lineNo", "LineNum", "lineNum", "__sourceRowIndex"
//         ) ?? ""),
//         BinEntry: String(getSerialHeaderValue(header, "BinEntry", "binEntry") || "0"),
//         DocType: String(getSerialHeaderValue(header, "DocType", "docType") || "SalesInvoice"),
//         BaseEntry: String(getSerialHeaderValue(header, "BaseEntry", "baseEntry") || "0"),
//         DSDocEntry: String(getSerialHeaderValue(header, "DSDocEntry", "dsDocEntry") || ""),
//         SearchText: searchText,
//         Action: action,
//     });

//     // Action 4 loads the available serials. The API performs the VB.NET
//     // bin-detail Action 1 first, then retrieves the serial list.
//     const loadSerialDetailsForHeader = async (
//         headerRow: Record<string, any>,
//         headerIndex: number
//     ) => {
//         const requestId = ++serialDetailRequestId.current;
//         const itemCode = String(getSerialHeaderValue(
//             headerRow, "ItemCode", "itemCode", "Product", "code"
//         )).trim();
//         const warehouse = String(getSerialHeaderValue(
//             headerRow, "WhsCode", "whsCode", "Warehouse", "warehouse", "DelWarehouse"
//         )).trim();

//         if (!itemCode || !warehouse) {
//             setSerialDraftMap((previous) => ({ ...previous, [headerIndex]: [] }));
//             setSerialError("The selected serial header does not contain ItemCode or Warehouse.");
//             return;
//         }

//         try {
//             setSerialDetailLoading(true);
//             setSerialError("");
//             setSerialSearchSuggestions([]);
//             debugger;
//             const response = await axios.post(
//                 `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
//                 getSerialActionRequest(headerRow, "4")
//             );

//             if (requestId !== serialDetailRequestId.current) return;

//             const result = unwrapSerialResponse(response.data);
//             if (result?.success === false || result?.Success === false) {
//                 throw new Error(
//                     result?.message ?? result?.Message ?? "Unable to load serial details."
//                 );
//             }

//             const apiRows = getSerialResponseRows(response.data);
//             const mappedSerials = apiRows.map((row: any) => ({
//                 serialNo: String(
//                     row.DistNumber ?? row.distNumber ??
//                     row.SerialNo ?? row.serialNo ??
//                     row.DistNumber1 ?? ""
//                 ).trim(),
//                 quantity: Number(row.Quantity ?? row.quantity ?? 1) || 1,
//                 warehouse: String(
//                     row.WhsCode ?? row.whsCode ??
//                     row.Warehouse ?? row.warehouse ?? warehouse
//                 ),
//                 agingDays: Number(
//                     row.AgingDays ?? row.agingDays ?? row.AgeDays ?? row.ageDays ?? 0
//                 ) || 0,
//                 selected: Boolean(
//                     row.Select ?? row.select ?? row.Selected ?? row.selected ?? false
//                 ),
//                 SysNumber: row.SysNumber ?? row.sysNumber ?? null,
//                 BinEntry: row.BinEntry ?? row.binEntry ?? null,
//                 InDate: row.InDate ?? row.inDate ?? null,
//                 ItemCode: row.ItemCode ?? row.itemCode ?? itemCode,
//                 WhsCode: row.WhsCode ?? row.whsCode ?? warehouse,
//             })).filter((row: any) => row.serialNo);

//             setSerialDraftMap((previous) => ({
//                 ...previous,
//                 [headerIndex]: mappedSerials,
//             }));
//         } catch (error: any) {
//             if (requestId !== serialDetailRequestId.current) return;
//             console.error("GetSerialDetails Action 4 API Error:", error);
//             setSerialDraftMap((previous) => ({
//                 ...previous,
//                 [headerIndex]: [],
//             }));
//             setSerialError(
//                 error?.response?.data?.message ??
//                 error?.response?.data?.Message ??
//                 error?.message ??
//                 "Unable to load serial details."
//             );
//         } finally {
//             if (requestId === serialDetailRequestId.current) {
//                 setSerialDetailLoading(false);
//             }
//         }
//     };

//     // Action 2 is the VB.NET serial-search suggestion flow.
//     useEffect(() => {
//         const activeHeader = serialHeaderRows[serialSelectedIdx];
//         const searchText = serialLoadInput.trim();
//         if (!showSerialModal || !activeHeader || searchText.length < 2) {
//             setSerialSearchSuggestions([]);
//             setSerialSearchLoading(false);
//             return;
//         }

//         let cancelled = false;
//         const timer = window.setTimeout(async () => {
//             try {
//                 setSerialSearchLoading(true);
//                 const response = await axios.post(
//                     `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
//                     getSerialActionRequest(activeHeader, "2", searchText)
//                 );
//                 if (cancelled) return;

//                 const result = unwrapSerialResponse(response.data);
//                 if (result?.success === false || result?.Success === false) {
//                     throw new Error(result?.message ?? result?.Message ?? "Serial search failed.");
//                 }

//                 const rows = getSerialResponseRows(response.data).map((row: any) => ({
//                     serialNo: String(
//                         row.DistNumber ?? row.distNumber ??
//                         row.SerialNo ?? row.serialNo ?? row.DistNumber1 ?? ""
//                     ).trim(),
//                     quantity: Number(row.Quantity ?? row.quantity ?? 1) || 1,
//                     warehouse: String(
//                         row.WhsCode ?? row.whsCode ??
//                         row.Warehouse ?? row.warehouse ??
//                         getSerialHeaderValue(activeHeader, "WhsCode", "whsCode", "Warehouse", "warehouse")
//                     ),
//                     agingDays: Number(row.AgingDays ?? row.agingDays ?? row.AgeDays ?? row.ageDays ?? 0) || 0,
//                     SysNumber: row.SysNumber ?? row.sysNumber ?? null,
//                     BinEntry: row.BinEntry ?? row.binEntry ?? null,
//                     InDate: row.InDate ?? row.inDate ?? null,
//                     ItemCode: row.ItemCode ?? row.itemCode ??
//                         getSerialHeaderValue(activeHeader, "ItemCode", "itemCode"),
//                     WhsCode: row.WhsCode ?? row.whsCode ??
//                         getSerialHeaderValue(activeHeader, "WhsCode", "whsCode", "Warehouse", "warehouse"),
//                 })).filter((row: any) => row.serialNo);

//                 setSerialSearchSuggestions(rows);
//             } catch (error) {
//                 if (!cancelled) {
//                     console.error("Serial search Action 2 API Error:", error);
//                     setSerialSearchSuggestions([]);
//                 }
//             } finally {
//                 if (!cancelled) setSerialSearchLoading(false);
//             }
//         }, 250);

//         return () => {
//             cancelled = true;
//             window.clearTimeout(timer);
//         };
//     }, [serialLoadInput, serialSelectedIdx, serialHeaderRows, showSerialModal]);

//     const addSerialToDraft = (serial: Record<string, any>, headerIndex = serialSelectedIdx) => {
//         const serialNo = String(
//             serial.serialNo ?? serial.DistNumber ?? serial.distNumber ??
//             serial.SerialNo ?? serial.serialNo ?? ""
//         ).trim();
//         if (!serialNo) return;

//         setSerialDraftMap((previous) => {
//             const current = previous[headerIndex] ?? [];
//             if (current.some((entry) => entry.serialNo.toLowerCase() === serialNo.toLowerCase())) {
//                 return previous;
//             }

//             return {
//                 ...previous,
//                 [headerIndex]: [
//                     ...current,
//                     {
//                         serialNo,
//                         quantity: Number(serial.quantity ?? serial.Quantity ?? 1) || 1,
//                         warehouse: String(serial.warehouse ?? serial.WhsCode ?? serial.whsCode ?? ""),
//                         agingDays: Number(serial.agingDays ?? serial.AgingDays ?? serial.AgeDays ?? 0) || 0,
//                         selected: true,
//                         SysNumber: serial.SysNumber ?? serial.sysNumber ?? null,
//                         BinEntry: serial.BinEntry ?? serial.binEntry ?? null,
//                         InDate: serial.InDate ?? serial.inDate ?? null,
//                         ItemCode: serial.ItemCode ?? serial.itemCode ?? "",
//                         WhsCode: serial.WhsCode ?? serial.whsCode ?? "",
//                     },
//                 ],
//             };
//         });
//         setSerialSearchSuggestions([]);
//         setSerialLoadInput("");
//         setSerialError("");
//     };

//     // Action 1 + Action 4 are executed by GetSerialDetails on the API side.
//     // The header API is called first, matching btnARSerial_Click.
//     const handleOpenSerialAllocation = async () => {
//         if (selectedItems.length === 0) return;

//         const requestId = ++serialHeaderRequestId.current;
//         serialDetailRequestId.current += 1;

//         setSerialFindQuery("");
//         setSerialSelectedIdx(0);
//         setSerialLoadInput("");
//         setSerialSearchSuggestions([]);
//         setSerialHeaderRows([]);
//         setSerialDraftMap({});
//         setSerialError("");
//         setSerialHeaderLoading(true);
//         setSerialDetailLoading(false);
//         setShowSerialModal(true);

//         try {
//             const requestData = {
//                 APMode: "SalesInvoice",
//                 DocMod: "SalesInvoice",
//                 UserId: userId,
//                 PlaceSupply: selectedPlaceOfSupply,
//                 CardCode: customerCode,
//                 TinNo: "",
//                 Rows: selectedItems.map((item: any) => ({
//                     ...item,
//                     PricePolID: String(item.PricePolID ?? "0"),
//                     PromoID: String(item.PromoID ?? "0"),
//                     BaseEntry: String(item.BaseEntry ?? "0"),
//                     BaseLine: String(item.BaseLine ?? "-1"),
//                     LineId: String(item.LineId ?? ""),
//                     Quantity: Number(item.Quantity ?? item.quantity ?? 0),
//                     Type: String(item.Type ?? ""),
//                     TaxCode: String(item.TaxCode ?? ""),
//                     Product: String(item.Product ?? item.ItemCode ?? item.code ?? ""),
//                     DelWarehouse: String(item.DelWarehouse ?? item.delWarehouse ?? item.Warehouse ?? item.warehouse ?? ""),
//                     Select: String(item.Select ?? ""),
//                 })),
//                 SelectedSerials: [],
//             };

//             const response = await axios.post(
//                 `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialHeaders`,
//                 requestData
//             );

//             if (requestId !== serialHeaderRequestId.current) return;

//             const result = unwrapSerialResponse(response.data);
//             if (result?.success === false || result?.Success === false) {
//                 throw new Error(
//                     result?.message ?? result?.Message ??
//                     "Unable to load serial allocation header details."
//                 );
//             }

//             const apiRows = getSerialResponseRows(response.data);
//             if (apiRows.length === 0) {
//                 setSerialHeaderRows([]);
//                 setSerialError("No serial-managed item rows were returned.");
//                 return;
//             }

//             const headers = apiRows.map((row: any, index: number) => {
//                 const returnedItemCode = String(row.ItemCode ?? row.itemCode ?? "").trim().toLowerCase();
//                 const returnedWarehouse = String(row.WhsCode ?? row.whsCode ?? "").trim().toLowerCase();

//                 let sourceRowIndex = selectedItems.findIndex((source: any) => {
//                     const sourceItemCode = String(
//                         source.ItemCode ?? source.Product ?? source.code ?? ""
//                     ).trim().toLowerCase();
//                     const sourceWarehouse = String(
//                         source.WhsCode ?? source.Warehouse ?? source.warehouse ??
//                         source.DelWarehouse ?? source.delWarehouse ?? ""
//                     ).trim().toLowerCase();

//                     return returnedItemCode !== "" &&
//                         sourceItemCode === returnedItemCode &&
//                         (returnedWarehouse === "" || sourceWarehouse === returnedWarehouse);
//                 });

//                 if (sourceRowIndex < 0) sourceRowIndex = index;
//                 const sourceRow = selectedItems[sourceRowIndex] ?? {};

//                 const rawLineNo = row.LineNo ?? row.lineNo ?? row.LineNum ?? row.lineNum;
//                 const validLineNo =
//                     typeof rawLineNo === "number" ||
//                     (typeof rawLineNo === "string" &&
//                         rawLineNo.trim() !== "" &&
//                         Number.isFinite(Number(rawLineNo)));

//                 const sourceLineNo = sourceRow.LineNo ?? sourceRow.LineNum ?? sourceRow.LineId;
//                 const lineNo = validLineNo
//                     ? Number(rawLineNo)
//                     : Number.isFinite(Number(sourceLineNo))
//                         ? Number(sourceLineNo)
//                         : sourceRowIndex;

//                 return {
//                     ...row,
//                     __sourceRowIndex: sourceRowIndex,
//                     RowNo: Number(row.RowNo ?? index + 1),
//                     LineNo: lineNo,
//                     ItemCode: row.ItemCode ?? row.itemCode ??
//                         sourceRow.ItemCode ?? sourceRow.Product ?? sourceRow.code ?? "",
//                     ItemName: row.ItemName ?? row.itemName ??
//                         sourceRow.ItemName ?? sourceRow.Description ?? sourceRow.description ?? "",
//                     WhsCode: row.WhsCode ?? row.whsCode ??
//                         sourceRow.WhsCode ?? sourceRow.Warehouse ?? sourceRow.warehouse ??
//                         sourceRow.DelWarehouse ?? sourceRow.delWarehouse ?? "",
//                     Quantity: Number(
//                         row.Quantity ?? row.quantity ??
//                         sourceRow.Quantity ?? sourceRow.quantity ?? 0
//                     ) || 0,
//                     TotalQuantity: Number(row.TotalQuantity ?? row.totalQuantity ?? 0) || 0,
//                     ManageMethod: row.ManageMethod ?? row.manageMethod ?? "Load",
//                     BaseLineNo: Number(row.BaseLineNo ?? row.BaseLine ?? -1),
//                     DSDocEntry: Number(row.DSDocEntry ?? row.dsDocEntry ?? 0),
//                     DocType: row.DocType ?? row.docType ?? "SalesInvoice",
//                     BaseEntry: row.BaseEntry ?? row.baseEntry ?? sourceRow.BaseEntry ?? 0,
//                     BinEntry: row.BinEntry ?? row.binEntry ?? 0,
//                 };
//             });

//             setSerialHeaderRows(headers);
//             setSerialSelectedIdx(0);

//             // First header is selected by default. The API performs bin Action 1
//             // before serial Action 4 for this selected row.
//             await loadSerialDetailsForHeader(headers[0], 0);
//         } catch (error: any) {
//             if (requestId !== serialHeaderRequestId.current) return;
//             console.error("GetSerialHeaders API Error:", error);
//             setSerialError(
//                 error?.response?.data?.message ??
//                 error?.response?.data?.Message ??
//                 error?.message ??
//                 "Unable to load serial allocation header details."
//             );
//         } finally {
//             if (requestId === serialHeaderRequestId.current) {
//                 setSerialHeaderLoading(false);
//             }
//         }
//     };

//     const [paymentError, setPaymentError] = useState("");
//     const [paymentEntryAmount, setPaymentEntryAmount] = useState("");
//     const [cashGiven, setCashGiven] = useState("");
//     const [chequeDate, setChequeDate] = useState(currentDate);
//     const [chequeNo, setChequeNo] = useState("");
//     const [chequeBankName, setChequeBankName] = useState("");
//     const [cardExpiryDate, setCardExpiryDate] = useState("");
//     const [cardNo, setCardNo] = useState("");
//     const [cardName, setCardName] = useState("");
//     const [voucherNo, setVoucherNo] = useState("");
//     const [cardMachine, setCardMachine] = useState("");
//     const [pymtType, setPymtType] = useState("");
//     const [transferDate, setTransferDate] = useState(currentDate);
//     const [glAccount, setGlAccount] = useState("");
//     const [transferReference, setTransferReference] = useState("");
//     const [upiBankName, setUpiBankName] = useState("");
//     const [upiTransId, setUpiTransId] = useState("");
//     const [upiMachine, setUpiMachine] = useState("");
//     const [addedPayments, setAddedPayments] = useState<Array<{
//         id: string;
//         mode: string;
//         amount: number;
//         summary: string;
//         paymentDetails: Record<string, any>;
//     }>>([]);
//     const [activeAdditionalModal, setActiveAdditionalModal] = useState<"document" | "exchange" | "finance" | "delivery" | "copyFrom" | null>(null);
//     const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
//     const [showInvoiceListModal, setShowInvoiceListModal] = useState(false);
//     const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
//     const [selectedInvoiceRow, setSelectedInvoiceRow] = useState<InvoiceList | null>(null);
//     const [customerBalance, setCustomerBalance] = useState<number | null>(null);
//     const [discountPercent, setDiscountPercent] = useState("");
//     const [discountAmount, setDiscountAmount] = useState("");
//     const [roundingAmount, setRoundingAmount] = useState("");
//     const [totalFinanceDP, setTotalFinanceDP] = useState("");
//     const [tcsAmount, setTcsAmount] = useState("");

//     // Additional Sales Invoice header / finance / exchange / delivery fields
//     const [documentNumber, setDocumentNumber] = useState("");
//     const [deliveryDate, setDeliveryDate] = useState(currentDate);
//     const [exchange, setExchange] = useState("NO");
//     const [exchangeAmount, setExchangeAmount] = useState("");
//     const [selectedFinanceType, setSelectedFinanceType] = useState("");
//     const [financeNo, setFinanceNo] = useState("");
//     const [selectedCreditType, setSelectedCreditType] = useState("");
//     const [selectedApproval, setSelectedApproval] = useState("");
//     const [appliedAmount, setAppliedAmount] = useState("");
//     const [deliveryAddress, setDeliveryAddress] = useState("");
//     const [deliveryPinCode, setDeliveryPinCode] = useState("");
//     const [isExport, setIsExport] = useState(false);
//     const [isDelivery, setIsDelivery] = useState(false);
//     const [refBy, setRefBy] = useState("");
//     const [copyFromType, setCopyFromType] = useState("");
//     const [customerMobile, setCustomerMobile] = useState("");
//     const [documentRows, setDocumentRows] = useState<Record<string, any>[]>([]);
//     const [documentLoading, setDocumentLoading] = useState(false);
//     const [documentError, setDocumentError] = useState("");
//     const [selectedDocument, setSelectedDocument] = useState<Record<string, any> | null>(null);
//     const documentRequestId = useRef(0);
//     const [bankOption, setBankOption] = useState<string[]>([]);
//     const handleDocumentModeChange = async (mode: string) => {
//         setCopyFromType(mode);
//         setDocumentRows([]);
//         setSelectedDocument(null);
//         setDocumentError("");

//         const cardCode = customerDetails?.CardCode?.trim() || customerCode.trim();
//         if (!cardCode) {
//             setDocumentError("Please select a customer before choosing a document type.");
//             return;
//         }

//         const requestId = ++documentRequestId.current;
//         const requestData = {
//             CardCode: cardCode,
//             CardName: customerDetails?.CardName ?? "",
//             Mobile: customerMobile,
//             Mode: mode,
//         };

//         try {
//             setDocumentLoading(true);
//             // GetDocumentList is exposed by the Common controller.
//             const response = await axios.post(
//                 `${API_ROUTES.apiBaseUrl}/api/Common/GetDocumentList`,
//                 requestData
//             );

//             if (requestId !== documentRequestId.current) return;

//             let result: any = response.data;
//             for (let depth = 0; depth < 5; depth += 1) {
//                 if (Array.isArray(result)) break;
//                 if (!result || typeof result !== "object") break;
//                 const nested = result.data ?? result.Data ?? result.result ?? result.Result ?? result.items ?? result.Items;
//                 if (nested === undefined || nested === result) break;
//                 result = nested;
//             }

//             const rows = Array.isArray(result)
//                 ? result
//                 : result?.rows ?? result?.Rows ?? result?.documents ?? result?.Documents ?? [];

//             if (!Array.isArray(rows)) {
//                 throw new Error("The document list API returned an unexpected response format.");
//             }

//             const validRows = rows.filter((row: any) => row && typeof row === "object");
//             setDocumentRows(validRows);
//             if (validRows.length === 0) {
//                 setDocumentError("No documents found for this customer and document type.");
//             }
//         } catch (error: any) {
//             if (requestId !== documentRequestId.current) return;
//             console.error("GetDocumentList API Error:", error);
//             setDocumentError(
//                 error?.response?.data?.message ??
//                 error?.response?.data?.Message ??
//                 error?.message ??
//                 "Unable to load documents."
//             );
//         } finally {
//             if (requestId === documentRequestId.current) {
//                 setDocumentLoading(false);
//             }
//         }
//     };

//     const invoiceSummary = useMemo(() => {
//         const hasApiTotals =
//             documentTotals.totalBeforeDiscount > 0 ||
//             documentTotals.documentTotal > 0 ||
//             documentTotals.tax > 0;

//         let totalBeforeDiscount = hasApiTotals ? documentTotals.totalBeforeDiscount : 0;
//         let itemDiscount = hasApiTotals ? documentTotals.discountValue : 0;
//         let totalTax = hasApiTotals ? documentTotals.tax : 0;

//         if (!hasApiTotals) {
//             selectedItems.forEach((row) => {
//                 const qty = Number(row.Quantity ?? row.quantity ?? 1) || 1;
//                 const unitPrice = Number(row.Price ?? row.price ?? row.UnitPrice ?? row.MRP ?? 0) || 0;
//                 const rawLine = Number(row.LineTotal ?? row.lineTotal ?? row.Cumulative ?? row.cumulative);
//                 const rowLine = Number.isFinite(rawLine) && rawLine > 0 ? rawLine : unitPrice * qty;
//                 const rowDiscount = Number(row.Discount ?? row.discount ?? row.DiscountAmt ?? row.ExDisc ?? 0) || 0;
//                 const rowTax = Number(row.Tax ?? row.tax ?? row.TaxAmount ?? row.taxAmount ?? row.GST ?? 0) || 0;

//                 totalBeforeDiscount += rowLine;
//                 itemDiscount += rowDiscount;
//                 totalTax += rowTax;
//             });
//         }

//         const pct = Number(discountPercent);
//         const manualDisc = Number(discountAmount);
//         const effectiveDiscount =
//             discountPercent !== "" && Number.isFinite(pct)
//                 ? (totalBeforeDiscount * pct) / 100
//                 : discountAmount !== "" && Number.isFinite(manualDisc)
//                     ? manualDisc
//                     : itemDiscount;

//         const netBeforeRounding = Math.max(0, totalBeforeDiscount - effectiveDiscount + totalTax);
//         const autoRounding = hasApiTotals
//             ? documentTotals.rounding
//             : selectedItems.length > 0
//                 ? Math.round(netBeforeRounding) - netBeforeRounding
//                 : 0;
//         const manualRounding = Number(roundingAmount);
//         const effectiveRounding =
//             roundingAmount !== "" && Number.isFinite(manualRounding) ? manualRounding : autoRounding;

//         const tcs = Number(tcsAmount) || 0;
//         const hasManualOverride =
//             discountPercent !== "" ||
//             discountAmount !== "" ||
//             roundingAmount !== "" ||
//             tcsAmount !== "";
//         const grandTotal =
//             hasApiTotals && !hasManualOverride && documentTotals.documentTotal > 0
//                 ? documentTotals.documentTotal
//                 : Math.max(0, netBeforeRounding + effectiveRounding + tcs);

//         return {
//             totalBeforeDiscount,
//             effectiveDiscount,
//             totalTax,
//             effectiveRounding,
//             grandTotal,
//         };
//     }, [selectedItems, documentTotals, discountPercent, discountAmount, roundingAmount, tcsAmount]);

//     useEffect(() => {
//         const handleGlobalShortcut = (event: KeyboardEvent) => {
//             if (event.key === "Escape") {
//                 if (showInvoiceListModal) {
//                     setShowInvoiceListModal(false);
//                 } else if (activeItemIndex !== null) {
//                     setActiveItemIndex(null);
//                 } else if (showPaymentModal) {
//                     setShowPaymentModal(false);
//                 } else if (showCustomerDetails) {
//                     setShowCustomerDetails(false);
//                 } else if (activeAdditionalModal) {
//                     setActiveAdditionalModal(null);
//                 }
//                 return;
//             }

//             if (event.key === "F9") {
//                 event.preventDefault();
//                 if (showInvoiceListModal) setShowInvoiceListModal(false);
//                 else if (activeItemIndex !== null) setActiveItemIndex(null);
//                 else if (showPaymentModal) setShowPaymentModal(false);
//                 else if (showCustomerDetails) setShowCustomerDetails(false);
//                 else if (activeAdditionalModal) setActiveAdditionalModal(null);
//                 return;
//             }

//             if (showPaymentModal) {
//                 if (event.key === "Enter") {
//                     const tag = (event.target as HTMLElement | null)?.tagName;
//                     if (tag !== "BUTTON" && tag !== "SELECT") {
//                         event.preventDefault();
//                         const addBtn = document.getElementById("si-add-payment-btn") as HTMLButtonElement | null;
//                         addBtn?.click();
//                     }
//                     return;
//                 }
//                 if (event.key === "F1") { event.preventDefault(); setPaymentMethod("Cash"); return; }
//                 if (event.key === "F2") { event.preventDefault(); setPaymentMethod("Cheque"); return; }
//                 if (event.key === "F3") { event.preventDefault(); setPaymentMethod("Card"); return; }
//                 if (event.key === "F4") { event.preventDefault(); setPaymentMethod("Bank Transfer"); return; }
//                 if (event.key === "F5") { event.preventDefault(); setPaymentMethod("UPI"); return; }
//             }

//             if (event.key === "F1" && customerDetails) {
//                 event.preventDefault();
//                 setShowCustomerDetails(true);
//             } else if (event.key === "F2") {
//                 event.preventDefault();
//                 setActiveAdditionalModal("document");
//             } else if (event.key === "F3") {
//                 event.preventDefault();
//                 setActiveAdditionalModal("exchange");
//             } else if (event.key === "F4") {
//                 event.preventDefault();
//                 setActiveAdditionalModal("finance");
//             } else if (event.key === "F5") {
//                 event.preventDefault();
//                 setActiveAdditionalModal("delivery");
//             } else if (event.key === "F6") {
//                 event.preventDefault();
//                 setActiveAdditionalModal("copyFrom");
//             } else if (event.key === "F7" && selectedItems.length > 0) {
//                 event.preventDefault();
//                 setPaymentError("");
//                 setShowPaymentModal(true);
//             } else if (event.key === "F8") {
//                 event.preventDefault();
//                 if (showInvoiceListModal && selectedInvoiceRow && activeItemIndex !== null) {
//                     handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(selectedInvoiceRow.docNum ?? ""));
//                     setShowInvoiceListModal(false);
//                 } else if (showPaymentModal) {
//                     const addBtn = document.getElementById("si-add-payment-btn") as HTMLButtonElement | null;
//                     addBtn?.click();
//                 } else {
//                     const form = document.querySelector(".si-form") as HTMLFormElement | null;
//                     form?.requestSubmit();
//                 }
//             }
//         };

//         window.addEventListener("keydown", handleGlobalShortcut);
//         return () => window.removeEventListener("keydown", handleGlobalShortcut);
//     }, [
//         showInvoiceListModal,
//         selectedInvoiceRow,
//         activeItemIndex,
//         showPaymentModal,
//         showCustomerDetails,
//         activeAdditionalModal,
//         customerDetails,
//         selectedItems.length,
//     ]);

//     useEffect(() => {
//         if (selectedItems.length > 0) {
//             setAmount(invoiceSummary.grandTotal.toFixed(2));
//         }
//     }, [selectedItems.length, invoiceSummary.grandTotal]);
//     const getOptionCode = (
//         value: string | null | undefined,
//         options: Array<{ Code: string; Name: string }>,
//     ) => {
//         if (!value) return "";
//         const normalized = value.trim().toLowerCase();
//         const match = options.find(
//             (option) =>
//                 option.Code.trim().toLowerCase() === normalized ||
//                 option.Name.trim().toLowerCase() === normalized,
//         );
//         return match?.Code ?? "";
//     };
//     const getFinanceOptionName = (
//         code: string,
//         options: Array<{ code: string; name: string }>,
//     ) => options.find((option) => option.code === code)?.name ?? code;
//     const getOptionName = (
//         code: string,
//         options: Array<{ Code: string; Name: string }>,
//     ) => options.find((option) => option.Code === code)?.Name ?? code;
//     const [searchText, setSearchText] = useState("");

//     useEffect(() => {
//         const text = searchText.trim();
//         const requestId = ++itemRequestId.current;

//         if (text.length < 2) {
//             setItemSuggestions([]);
//             setShowItemDropdown(false);
//             setSearchingItems(false);
//             return;
//         }

//         let cancelled = false;
//         const timer = window.setTimeout(async () => {
//             try {
//                 setSearchingItems(true);
//                 setItemSelectionError("");

//                 const response = await searchItems({
//                     SearchText: text,
//                     SearchType: itemSearchBy,
//                     Operation: "ADD",
//                     RegMode: "",
//                     BranchCode: "",
//                     OfferApplicable: false,
//                     HasBaseKey: false,
//                     ARInvId: "",
//                 });

//                 if (cancelled || requestId !== itemRequestId.current) return;

//                 console.log("Item Search Response:", response.data);
//                 const result = response.data?.data ?? [];
//                 const rows = Array.isArray(result)
//                     ? result.map((item: any) => ({
//                         code: String(item.code ?? item.ItemCode ?? item.itemCode ?? ""),
//                         description: String(item.desc ?? item.ItemName ?? item.itemName ?? item.description ?? ""),
//                         price: Number(item.price ?? item.Price ?? 0),
//                     })).filter((item: any) => item.code)
//                     : [];

//                 setItemSuggestions(rows);
//                 setShowItemDropdown(true);
//             } catch (error) {
//                 if (cancelled || requestId !== itemRequestId.current) return;
//                 console.error("Item Search Error:", error);
//                 setItemSuggestions([]);
//                 setShowItemDropdown(true);
//             } finally {
//                 if (!cancelled && requestId === itemRequestId.current) {
//                     setSearchingItems(false);
//                 }
//             }
//         }, 300);

//         return () => {
//             cancelled = true;
//             window.clearTimeout(timer);
//         };
//     }, [searchText, itemSearchBy]);

//     const handleSelectItem = async (item: any) => {
//         const cardCode = customerDetails?.CardCode?.trim();

//         if (!cardCode) {
//             setItemSelectionError("Select a customer before adding an item.");
//             setShowItemDropdown(false);
//             return;
//         }

//         const requestId = ++itemRequestId.current;

//         setLoadingSelectedItem(true);
//         setItemSelectionError("");

//         try {
//             const requestData = {
//                 ProductCode: item.code,
//                 HeaderPriceDiff: 0,

//                 DocumentMode: "SalesInvoice",
//                 ItemSearchMode: "Normal",
//                 StIT: "",

//                 CustomerCode: customerDetails?.CardCode ?? "",
//                 CustomerName: customerDetails?.CardName ?? "",
//                 Mobile: "",

//                 Address: customerDetails?.County ?? "",
//                 Street: customerDetails?.Street ?? "",
//                 City: customerDetails?.City ?? "",
//                 ZipCode: customerDetails?.ZipCode ?? "",
//                 PlaceOfSupply: customerDetails?.PlaceSupply ?? "",
//                 GSTIN: customerDetails?.GSTinNo ?? "",
//                 GSTType: customerDetails?.GSTType ?? "",
//                 PAN: customerDetails?.PANNo ?? "",

//                 UserId: "1",
//                 BranchCode: "VAKM",
//                 DatabaseName: "",
//                 CurrentUser: "",
//                 CurrentPassword: "",

//                 RowIndex: -1,

//                 // Existing rows must use the API's expected row structure.
//                 ExistingRows: selectedItems,
//             };

//             console.log("Item Details Request:", requestData);

//             const response = await axios.post(
//                 `${API_ROUTES.getItemDetails}`,
//                 requestData
//             );

//             if (requestId !== itemRequestId.current) return;

//             console.log("Item Details Response:", response.data);

//             const result = response.data?.data ??
//                 response.data?.Data ??
//                 response.data;

//             // Check API success.
//             if (!result?.success && !result?.Success) {
//                 throw new Error(
//                     result?.message ??
//                     result?.Message ??
//                     "Unable to retrieve item details."
//                 );
//             }

//             // API returns rows inside result.rows.
//             const rows = result?.rows ?? result?.Rows ?? [];

//             if (!Array.isArray(rows) || rows.length === 0) {
//                 throw new Error("No item details returned from the API.");
//             }

//             // API document totals.
//             const totals = result?.totals ?? result?.Totals ?? {};

//             console.log("API Rows:", rows);
//             console.log("API Totals:", totals);

//             // Map API row properties into frontend properties.
//             const newRows = rows.map((detail: any) => {
//                 const unitPrice = Number(
//                     detail.Price ?? detail.price ?? 0
//                 );

//                 const quantity = Number(
//                     detail.Quantity ?? detail.quantity ?? 1
//                 );

//                 return {
//                     ...detail,

//                     // Product details
//                     code: String(
//                         detail.Product ??
//                         detail.ItemCode ??
//                         detail.code ??
//                         item.code
//                     ),

//                     description: String(
//                         detail.Description ??
//                         detail.ItemName ??
//                         detail.description ??
//                         item.description ??
//                         ""
//                     ),

//                     // Pricing
//                     price: Number.isFinite(unitPrice) ? unitPrice : 0,

//                     quantity: Number.isFinite(quantity) && quantity > 0
//                         ? quantity
//                         : 1,

//                     mrp: Number(detail.MRP ?? 0),

//                     // Tax
//                     TaxCode: detail.TaxCode ?? "",
//                     tax: Number(detail.Tax ?? 0),

//                     // Other item details
//                     warehouse: detail.Warehouse ?? "",
//                     delWarehouse: detail.DelWarehouse ?? "",
//                     costingCode: detail.CostingCode ?? "",
//                     discount: Number(detail.Discount ?? 0),

//                     // Keep the original API fields too.
//                     PricePolID: detail.PricePolID ?? 0,
//                     PricePolLine: detail.PricePolLine ?? 0,
//                     PromoID: detail.PromoID ?? 0,
//                     PromoLID: detail.PromoLID ?? 0,
//                     PromoDisAmt: Number(detail.PromoDisAmt ?? 0),
//                     PPolDiscAmt: Number(detail.PPolDiscAmt ?? 0),
//                     FreeText: detail.FreeText ?? "",
//                     Ruler: detail.Ruler ?? "",
//                     SerialNo: detail.SerialNo ?? "",
//                 };
//             });

//             // Add new rows or increase quantity if the product already exists.
//             let updatedRows: any[] = [];

//             setSelectedItems((previous: any[]) => {
//                 updatedRows = [...previous];

//                 newRows.forEach((newRow: any) => {
//                     const existingIndex = updatedRows.findIndex(
//                         (row: any) =>
//                             row.code === newRow.code &&
//                             row.Ruler === newRow.Ruler
//                     );

//                     if (existingIndex >= 0) {
//                         updatedRows[existingIndex] = {
//                             ...updatedRows[existingIndex],
//                             quantity:
//                                 Number(updatedRows[existingIndex].quantity || 0) +
//                                 Number(newRow.quantity || 1),
//                         };
//                     } else {
//                         updatedRows.push(newRow);
//                     }
//                 });

//                 return updatedRows;
//             });

//             // Store document-level totals separately.
//             setDocumentTotals({
//                 totalBeforeDiscount: Number(
//                     totals.totalBeforeDiscount ?? totals.TotalBeforeDiscount ?? 0
//                 ),
//                 discountPercent: Number(
//                     totals.discountPercent ?? totals.DiscountPercent ?? 0
//                 ),
//                 discountValue: Number(
//                     totals.discountValue ?? totals.DiscountValue ?? 0
//                 ),
//                 tax: Number(
//                     totals.tax ?? totals.Tax ?? 0
//                 ),
//                 rounding: Number(
//                     totals.rounding ?? totals.Rounding ?? 0
//                 ),
//                 documentTotal: Number(
//                     totals.documentTotal ?? totals.DocumentTotal ?? 0
//                 ),
//                 balanceDue: Number(
//                     totals.balanceDue ?? totals.BalanceDue ?? 0
//                 ),
//             });

//             // Clear search.
//             setItemSearchText("");
//             setSearchText("");
//             setItemSuggestions([]);
//             setShowItemDropdown(false);

//         } catch (error: any) {
//             console.error("Item Details API Error:", error);

//             setItemSelectionError(
//                 error?.response?.data?.message ??
//                 error?.response?.data?.Message ??
//                 error?.message ??
//                 "Unable to load item details."
//             );
//         } finally {
//             if (requestId === itemRequestId.current) {
//                 setLoadingSelectedItem(false);
//             }
//         }
//     };

//     useEffect(() => {
//         const id = userId?.trim();
//         if (!id) {
//             setDropdownError("Logged-in user ID is missing. GST Type and Place of Supply cannot be loaded.");
//             return;
//         }
//         let cancelled = false;
//         setLoadingDropdowns(true);
//         setDropdownError("");

//         const loadDropdowns = async () => {
//             try {
//                 const [gstResponse, placeResponse, salesEmpResponse, taxCodeResponse, warehouseRows, insTypeResponse, invoiceListResponse, financeTypeResponse, creditTypeResponse, approvalListResponse, bankResponse] = await Promise.all([
//                     axios.get(`${API_ROUTES.getGSTType}/${encodeURIComponent(id)}`),
//                     axios.get(`${API_ROUTES.getPlaceOfSupply}/${encodeURIComponent(id)}`),
//                     axios.post(API_ROUTES.getSalesEmployee, { userId: id, soAdd: "", copyFlag: "", regMode: "Invoice", }),
//                     axios.get(`${API_ROUTES.getTaxCode}/${encodeURIComponent(id)}`),
//                     axios.get(API_ROUTES.getDeliveryWarehouses, {
//                         params: {
//                             documentType: "SalesInvoice",
//                             userId: id
//                         }
//                     }),
//                     axios.get(`${API_ROUTES.getInsType}`),
//                     axios.post(`${API_ROUTES.SalesInvoice.GetInvoiceList}`, {
//                         RowId: "0",
//                         UserId: id
//                     }),
//                     axios.get(`${API_ROUTES.getFinanceList}`),
//                     axios.get(`${API_ROUTES.getCreditType}`),
//                     axios.get(`${API_ROUTES.getApprovalList}?userId=${encodeURIComponent(id)}`),
//                     axios.get(`${API_ROUTES.getBankNames}/${encodeURIComponent(id)}`)
//                 ]);

//                 if (cancelled) return;

//                 const unwrapRows = (responseData: unknown): Array<{ Code: string; Name: string }> => {
//                     let value: any = responseData;

//                     for (let i = 0; i < 3; i++) {
//                         if (Array.isArray(value)) break;

//                         if (value && typeof value === "object") {
//                             value = value.data ?? value.Data ?? value.result ??
//                                 value.Result ?? value.items ?? value.Items ?? value;
//                         } else break;
//                     }

//                     if (!Array.isArray(value)) return [];

//                     return value.map((item: any) => ({
//                         Code: String(item.Code ?? item.code ?? item.value ?? item.Value ?? "").trim(),
//                         Name: String(item.Name ?? item.name ?? item.description ?? item.Description ?? "").trim(),
//                     })).filter(item => item.Code && item.Name);
//                 };

//                 setGstTypes(unwrapRows(gstResponse.data));
//                 setPlaceOfSupplyOptions(unwrapRows(placeResponse.data));
//                 console.log("sales employee", salesEmpResponse.data);
//                 // Sales Employee
//                 setSalesEmployees(
//                     (salesEmpResponse.data?.data ?? []).map(
//                         (employee: { SlpName: string }) => employee.SlpName
//                     )
//                 );
//                 const insuranceTypes = Array.isArray(insTypeResponse.data)
//                     ? insTypeResponse.data
//                     : Array.isArray(insTypeResponse.data?.data)
//                         ? insTypeResponse.data.data
//                         : [];

//                 setInsType(
//                     insuranceTypes
//                         .map((type: any) => String(type).trim())
//                         .filter((type: string) => type !== "")
//                 );
//                 console.log(approvalListResponse.data, "approval list");
//                 setApprovalList(approvalListResponse.data);
//                 setInvoiceList(Array.isArray(invoiceListResponse.data) ? invoiceListResponse.data : []);
//                 //setInsType((insTypeResponse.data?.data ?? []).map((insType: { Type: string }) => insType.Type));
//                 setTaxCode(Array.isArray(taxCodeResponse.data) ? taxCodeResponse.data : []);
//                 setFinanceType(
//                     Array.isArray(financeTypeResponse.data)
//                         ? financeTypeResponse.data
//                         : Array.isArray(financeTypeResponse.data?.data)
//                             ? financeTypeResponse.data.data
//                             : []
//                 );
//                 setDeliveryWarehouses(
//                     Array.isArray(warehouseRows.data) ? warehouseRows.data : []
//                 );
//                 const creditType = Array.isArray(creditTypeResponse.data)
//                     ? creditTypeResponse.data
//                     : Array.isArray(creditTypeResponse.data?.data)
//                         ? creditTypeResponse.data.data
//                         : [];

//                 setCreditType(
//                     creditType
//                         .map((type: any) => String(type).trim())
//                         .filter((type: string) => type !== "")
//                 )
//                 // debugger;
//                 //  const bankOption = Array.isArray(bankResponse.data)
//                 //     ? bankResponse.data
//                 //     : Array.isArray(bankResponse.data?.data)
//                 //         ? bankResponse.data.data
//                 //         : [];
//                 // console.log(bankOption,"bank option");
//                 // setBankOption(
//                 //     bankOption
//                 //         .map((type: any) => String(type).trim())
//                 //         .filter((type: string) => type !== "")
//                 // )
//                 setBankOption(bankResponse.data);

//             } catch (error) {
//                 if (cancelled) return;

//                 console.error("Dropdown API error:", error);

//                 setDropdownError(
//                     axios.isAxiosError(error)
//                         ? (error.response?.data?.message || error.message)
//                         : "Unable to load dropdown details."
//                 );
//             } finally {
//                 if (!cancelled) setLoadingDropdowns(false);
//             }
//         };

//         void loadDropdowns();
//         return () => { cancelled = true; };
//     }, [userId]);

//     useEffect(() => {
//         setSelectedGSTType(
//             customerDetails
//                 ? getOptionCode(customerDetails.GSTType, gstTypes)
//                 : "",
//         );
//         setSelectedPlaceOfSupply(
//             customerDetails
//                 ? getOptionCode(customerDetails.PlaceSupply, placeOfSupplyOptions)
//                 : "",
//         );
//     }, [customerDetails, gstTypes, placeOfSupplyOptions]);

//     const canSave = useMemo(
//         () =>
//             Boolean(
//                 customerCode &&
//                 customerDetails?.CardCode &&
//                 invoiceDate &&
//                 selectedItems.length > 0 &&
//                 Number(amount) > 0 &&
//                 !saving
//             ),
//         [customerCode, customerDetails, invoiceDate, selectedItems.length, amount, saving]
//     );
//     useEffect(() => {
//         if (gstTypes.length > 0 && !selectedGSTType) {
//             setSelectedGSTType(gstTypes[0].Code);
//         }
//     }, [gstTypes, selectedGSTType]);
//     useEffect(() => {
//         const searchText = customerCode.trim();

//         if (
//             searchText.length < 2 ||
//             selectedCustomerCodeRef.current.toLowerCase() === searchText.toLowerCase() ||
//             customerDetails?.CardCode?.toLowerCase() === searchText.toLowerCase()
//         ) {
//             setSuggestions([]);
//             setShowDropdown(false);
//             setSearching(false);
//             return;
//         }

//         let cancelled = false;
//         const requestId = ++searchRequestId.current;

//         const timer = window.setTimeout(async () => {
//             setSearching(true);
//             setCustomerError("");

//             try {
//                 const response = await getCustomerCodes(searchText, "SalesInvoice");

//                 if (cancelled || requestId !== searchRequestId.current) return;

//                 let responseRows: any = response;
//                 for (let i = 0; i < 3; i++) {
//                     if (Array.isArray(responseRows)) break;
//                     responseRows = responseRows?.data ?? responseRows?.Data ?? responseRows?.result ?? responseRows?.Result ?? responseRows?.items ?? responseRows?.Items;
//                 }
//                 const rows: CustomerCodeOption[] = (Array.isArray(responseRows) ? responseRows : [])
//                     .map((row: any) => ({
//                         custId: String(row.custId ?? row.CustId ?? row.cardCode ?? row.CardCode ?? row.customerCode ?? row.CustomerCode ?? "").trim(),
//                     }))
//                     .filter((row) => row.custId.length > 0);

//                 setSuggestions(rows);
//                 setShowDropdown(true);
//                 setActiveIndex(-1);

//                 if (rows.length === 0) {
//                     setCustomerError("No matching customers found.");
//                 }
//             } catch (error) {
//                 if (cancelled || requestId !== searchRequestId.current) return;

//                 setSuggestions([]);
//                 setShowDropdown(true);
//                 setCustomerError(
//                     error instanceof Error
//                         ? error.message
//                         : "Unable to search customers."
//                 );
//             } finally {
//                 if (!cancelled && requestId === searchRequestId.current) {
//                     setSearching(false);
//                 }
//             }
//         }, 300);

//         return () => {
//             cancelled = true;
//             window.clearTimeout(timer);
//         };
//     }, [customerCode, customerDetails?.CardCode]);

//     const handleCustomerSearch = (value: string) => {
//         searchRequestId.current += 1;

//         selectedCustomerCodeRef.current = "";
//         setCustomerCode(value);
//         setCustomerDetails(null);
//         setSelectedGSTType("");
//         setSelectedPlaceOfSupply("");
//         setCustomerError("");
//         setSuggestions([]);
//         setActiveIndex(-1);
//         setShowDropdown(value.trim().length >= 2);
//     };

//     const handleSelectCustomer = async (customer: CustomerCodeOption) => {
//         searchRequestId.current += 1;
//         const requestId = searchRequestId.current;

//         const selectedCode = customer.custId;
//         selectedCustomerCodeRef.current = selectedCode;

//         setSuggestions([]);
//         setShowDropdown(false);
//         setSearching(false);
//         setActiveIndex(-1);
//         setCustomerError("");
//         setCustomerCode(selectedCode);
//         setLoadingDetails(true);
//         setCustomerDetails(null);
//         setCustomerMobile("");

//         try {
//             const details = await getCustomerDetails(selectedCode);

//             if (requestId !== searchRequestId.current) return;

//             const normalizedDetails = normalizeCustomerDetails(details);
//             const rawCustomer = details as any;
//             setCustomerMobile(String(
//                 rawCustomer?.Mobile ?? rawCustomer?.mobile ??
//                 rawCustomer?.Cellular ?? rawCustomer?.cellular ?? ""
//             ));

//             setCustomerDetails(normalizedDetails);
//             await loadCustomerBalance(selectedCode);
//             setCustomerError("");
//         } catch (error) {
//             if (requestId !== searchRequestId.current) return;

//             setCustomerDetails(null);
//             setCustomerError(
//                 error instanceof Error
//                     ? error.message
//                     : "Unable to retrieve customer details."
//             );
//         } finally {
//             if (requestId === searchRequestId.current) {
//                 setLoadingDetails(false);
//             }
//         }
//     };

//     const loadCustomerBalance = async (custCode: string) => {
//         try {
//             const response = await axios.post(`${API_ROUTES.apiBaseUrl}/api/Common/GetCustomerBalance`, { custCode });
//             setCustomerBalance(response.data.balance);
//         }
//         catch (error: any) {

//         }
//     }

//     const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
//         if (event.key === "Escape") {
//             setShowDropdown(false);
//             return;
//         }

//         if (!showDropdown || suggestions.length === 0) return;

//         if (event.key === "ArrowDown") {
//             event.preventDefault();
//             setActiveIndex((previous) =>
//                 previous < suggestions.length - 1 ? previous + 1 : 0
//             );
//         } else if (event.key === "ArrowUp") {
//             event.preventDefault();
//             setActiveIndex((previous) =>
//                 previous > 0 ? previous - 1 : suggestions.length - 1
//             );
//         } else if (event.key === "Enter") {
//             event.preventDefault();

//             if (activeIndex >= 0) {
//                 void handleSelectCustomer(suggestions[activeIndex]);
//             } else if (suggestions.length === 1) {
//                 void handleSelectCustomer(suggestions[0]);
//             }
//         }
//     };

//     const handleClear = () => {
//         searchRequestId.current += 1;

//         selectedCustomerCodeRef.current = "";
//         setCustomerCode("");
//         setCustomerDetails(null);
//         setSelectedGSTType("");
//         setSelectedPlaceOfSupply("");
//         setSuggestions([]);
//         setShowDropdown(false);
//         setActiveIndex(-1);
//         setCustomerError("");
//         setLoadingDetails(false);
//     };

//     const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
//         event.preventDefault();

//         if (saving) return;

//         if (!customerDetails?.CardCode || !customerCode.trim()) {
//             setCustomerError("Please select a customer before saving.");
//             return;
//         }

//         if (selectedItems.length === 0) {
//             setItemSelectionError("Please add at least one item before saving.");
//             return;
//         }

//         const documentTotal = Number(amount) > 0
//             ? Number(amount)
//             : invoiceSummary.grandTotal;

//         if (!Number.isFinite(documentTotal) || documentTotal <= 0) {
//             setPaymentError("The invoice total must be greater than zero.");
//             return;
//         }

//         setSaving(true);

//         try {
//             const itemDetails = selectedItems.map(
//                 (item: InvoiceItemRow, index: number) => ({
//                     ...item,
//                     LineId: item.LineId ?? item.LineNum ?? index,
//                     Product: item.Product ?? item.ItemCode ?? item.code ?? "",
//                     ItemCode: item.ItemCode ?? item.Product ?? item.code ?? "",
//                     Description: item.Description ?? item.ItemName ?? item.description ?? "",
//                     Quantity: Number(item.Quantity ?? item.quantity ?? 0),
//                     Price: Number(item.Price ?? item.price ?? item.UnitPrice ?? 0),
//                     Tax: Number(item.Tax ?? item.tax ?? item.TaxAmount ?? 0),
//                     Discount: Number(item.Discount ?? item.discount ?? item.DiscountAmt ?? 0),
//                     TaxCode: item.TaxCode ?? "",
//                     Warehouse: item.Warehouse ?? item.warehouse ?? "",
//                     DelWarehouse: item.DelWarehouse ?? item.delWarehouse ?? "",
//                     SerialNo: item.SerialNo ?? "",
//                 })
//             );

//             const paymentDetails = addedPayments.map((payment) => ({
//                 ...payment.paymentDetails,
//                 Amount: Number(payment.amount) || 0,
//             }));

//             const requestData = {
//                 UserId: userId,
//                 Branch: "VAKM",
//                 RegMode: "SalesInvoice",
//                 Action: "ADD",
//                 TransType: transType,
//                 DocMod: "SalesInvoice",

//                 // Customer details
//                 CardCode: customerDetails.CardCode || customerCode,
//                 CardName: customerDetails.CardName || "",
//                 TinNo: customerDetails.GSTinNo || "",
//                 GSTType: selectedGSTType,
//                 PlaceOfSupply: selectedPlaceOfSupply,

//                 // Sales employee and finance
//                 SalesEmployee: selectedSalesEmployee,
//                 FinanceType: selectedFinanceType,
//                 FinanceNo: financeNo,

//                 ARInvoiceId: String(
//                     selectedDocument?.DocEntry ??
//                     selectedDocument?.docEntry ??
//                     selectedDocument?.InvoiceId ??
//                     selectedDocument?.invoiceId ??
//                     ""
//                 ),

//                 // Dates
//                 PostingDate: invoiceDate || null,
//                 DueDate: deliveryDate || invoiceDate || null,

//                 // General document details
//                 Remarks: [
//                     notes.trim(),
//                     documentNumber ? `Document Number: ${documentNumber}` : "",
//                     deliveryAddress ? `Delivery Address: ${deliveryAddress}` : "",
//                     deliveryPinCode ? `Delivery PinCode: ${deliveryPinCode}` : "",
//                     refBy ? `Ref By: ${refBy}` : "",
//                     selectedCreditType ? `Type Of Credit: ${selectedCreditType}` : "",
//                     selectedApproval ? `Approved By: ${selectedApproval}` : "",
//                     appliedAmount ? `Applied Amount: ${appliedAmount}` : "",
//                     `Export: ${isExport ? "Yes" : "No"}`,
//                     `Delivery: ${isDelivery ? "Yes" : "No"}`,
//                 ].filter(Boolean).join(" | "),

//                 Currency: "",
//                 ExchangeRate: "1",

//                 // Amount details
//                 DocTotal: documentTotal,
//                 AdvanceAmount: Number(totalFinanceDP) || 0,
//                 DiscountAmount:
//                     Number(discountAmount) ||
//                     (Number(discountPercent) > 0
//                         ? invoiceSummary.effectiveDiscount
//                         : 0),
//                 DiscountPercentage: Number(discountPercent) || 0,
//                 TaxAmount: Number(invoiceSummary.totalTax) || 0,
//                 Rounding:
//                     Number(
//                         roundingAmount !== ""
//                             ? roundingAmount
//                             : invoiceSummary.effectiveRounding
//                     ) || 0,

//                 TransportationCode: String(selectedFinanceType ?? ""),
//                 Indicator: transType,
//                 Exchange: exchange,

//                 OfferApplicable: false,
//                 IsPriceDeviate: false,

//                 // Item and payment details
//                 ItemDetails: itemDetails,
//                 PaymentDetails: paymentDetails,
//                 StockTransfer: [],
//                 Mobile: customerMobile,
//                 DocEntry: selectedDocument?.DocEntry ??
//                     selectedDocument?.docEntry ??
//                     null,

//                 InvoiceByRef: refBy,
//                 IsExport: isExport,

//                 // Populate these from the corresponding customer fields
//                 PAN: customerDetails.PANNo ?? "",
//                 Street: customerDetails.Street ?? "",
//                 Block: customerDetails.Block ?? "",
//                 City: customerDetails.City ?? "",
//                 ZipCode: customerDetails.ZipCode ?? "",
//                 County: customerMobile,
//                 CustomerMobile: customerMobile,

//                 DeliveryAddress: deliveryAddress,
//                 DeliveryPin: deliveryPinCode,
//                 IsDelivery: isDelivery,

//                 Approval: selectedApproval,
//                 TypeOfCredit: selectedCreditType,
//                 TypeOfReturn: "",

//                 ExchangeItem: "",
//                 ExchangeAmount: String(Number(exchangeAmount) || 0),

//                 TotalFinDP: String(Number(totalFinanceDP) || 0),

//                 PAppBy: "",
//                 AppRemarks: "",
//                 PAppCode: "",

//                 // Backend constructs this DataTable from the above properties.
//                 HeaderDetails: [],
//                 DocumentLevelOfferDetails: [],

//                 IsConfirmed: false,
//                 PrinterName: "",
//             };

//             const response = await axios.post(
//                 `${API_ROUTES.apiBaseUrl}/api/Common/SOAdd`,
//                 requestData,
//                 {
//                     headers: {
//                         "Content-Type": "application/json",
//                     },
//                 }
//             );

//             const result =
//                 response.data?.data ??
//                 response.data?.Data ??
//                 response.data;

//             const succeeded =
//                 result?.success ??
//                 result?.Success ??
//                 response.data?.success ??
//                 response.data?.Success;

//             if (succeeded === false) {
//                 showPopup(
//                     result?.message ??
//                     result?.Message ??
//                     response.data?.message ??
//                     response.data?.Message ??
//                     "Sales invoice could not be saved."
//                 );
//             }

//             showPopup(
//                 result?.message ??
//                 result?.Message ??
//                 response.data?.message ??
//                 response.data?.Message ??
//                 "Sales invoice saved successfully."
//             );

//             onCancel();

//         } catch (error: any) {
//             console.error("SOAdd API Save Error:", error);

//             const message =
//                 error?.response?.data?.message ??
//                 error?.response?.data?.Message ??
//                 error?.response?.data?.title ??
//                 error?.message ??
//                 "An error occurred while saving the sales invoice.";

//             showPopup(message, "error");

//         } finally {
//             setSaving(false);
//         }
//     };

//     // const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
//     //     event.preventDefault();

//     //     if (saving) return;

//     //     if (!customerDetails?.CardCode || !customerCode.trim()) {
//     //         setCustomerError("Please select a customer before saving.");
//     //         return;
//     //     }

//     //     if (selectedItems.length === 0) {
//     //         setItemSelectionError("Please add at least one item before saving.");
//     //         return;
//     //     }

//     //     const documentTotal = Number(amount) > 0
//     //         ? Number(amount)
//     //         : invoiceSummary.grandTotal;

//     //     if (!Number.isFinite(documentTotal) || documentTotal <= 0) {
//     //         setPaymentError("The invoice total must be greater than zero.");
//     //         return;
//     //     }

//     //     setSaving(true);

//     //     try {
//     //         const itemDetails = selectedItems.map((item: InvoiceItemRow, index: number) => ({
//     //             ...item,
//     //             LineId: item.LineId ?? item.LineNum ?? index,
//     //             Product: item.Product ?? item.ItemCode ?? item.code ?? "",
//     //             ItemCode: item.ItemCode ?? item.Product ?? item.code ?? "",
//     //             Description: item.Description ?? item.ItemName ?? item.description ?? "",
//     //             Quantity: Number(item.Quantity ?? item.quantity ?? 0),
//     //             Price: Number(item.Price ?? item.price ?? item.UnitPrice ?? 0),
//     //             Tax: Number(item.Tax ?? item.tax ?? item.TaxAmount ?? 0),
//     //             Discount: Number(item.Discount ?? item.discount ?? item.DiscountAmt ?? 0),
//     //             TaxCode: item.TaxCode ?? "",
//     //             Warehouse: item.Warehouse ?? item.warehouse ?? "",
//     //             DelWarehouse: item.DelWarehouse ?? item.delWarehouse ?? "",
//     //             SerialNo: item.SerialNo ?? "",
//     //         }));

//     //         const paymentDetails = addedPayments.map((payment) => ({
//     //             ...payment.paymentDetails,
//     //             Amount: Number(payment.amount) || 0,
//     //         }));

//     //         const requestData = {
//     //             UserId: userId,
//     //             // The item-details request in this page currently uses VAKM as BranchCode.
//     //             Branch: "VAKM",
//     //             RegMode: "SalesInvoice",
//     //             Action: "ADD",
//     //             TransType: transType,
//     //             DocMod: "SalesInvoice",

//     //             CardCode: customerDetails.CardCode || customerCode,
//     //             CardName: customerDetails.CardName || "",
//     //             TinNo: customerDetails.GSTinNo || "",
//     //             GSTType: selectedGSTType,
//     //             PlaceOfSupply: selectedPlaceOfSupply,
//     //             SalesEmployee: selectedSalesEmployee,
//     //             FinanceType: selectedFinanceType,
//     //             FinanceNo: financeNo,
//     //             ARInvoiceId: String(
//     //                 selectedDocument?.DocEntry ?? selectedDocument?.docEntry ??
//     //                 selectedDocument?.InvoiceId ?? selectedDocument?.invoiceId ?? ""
//     //             ),

//     //             PostingDate: invoiceDate || null,
//     //             DueDate: deliveryDate || invoiceDate || null,

//     //             Remarks: [
//     //                 notes.trim(),
//     //                 documentNumber ? `Document Number: ${documentNumber}` : "",
//     //                 deliveryAddress ? `Delivery Address: ${deliveryAddress}` : "",
//     //                 deliveryPinCode ? `Delivery PinCode: ${deliveryPinCode}` : "",
//     //                 refBy ? `Ref By: ${refBy}` : "",
//     //                 selectedCreditType ? `Type Of Credit: ${selectedCreditType}` : "",
//     //                 selectedApproval ? `Approved By: ${selectedApproval}` : "",
//     //                 appliedAmount ? `Applied Amount: ${appliedAmount}` : "",
//     //                 `Export: ${isExport ? "Yes" : "No"}`,
//     //                 `Delivery: ${isDelivery ? "Yes" : "No"}`,
//     //             ].filter(Boolean).join(" | "),
//     //             Currency: "",
//     //             ExchangeRate: "1",

//     //             DocTotal: documentTotal,
//     //             AdvanceAmount: Number(totalFinanceDP) || 0,
//     //             DiscountAmount: Number(discountAmount) ||
//     //                 (Number(discountPercent) > 0 ? invoiceSummary.effectiveDiscount : 0),
//     //             DiscountPercentage: Number(discountPercent) || 0,
//     //             TaxAmount: Number(invoiceSummary.totalTax) || 0,
//     //             Rounding: Number(roundingAmount !== "" ? roundingAmount : invoiceSummary.effectiveRounding) || 0,

//     //             TransportationCode: "",
//     //             Indicator: transType,
//     //             Exchange: exchange,

//     //             OfferApplicable: false,
//     //             IsPriceDeviate: false,

//     //             ItemDetails: itemDetails,
//     //             PaymentDetails: paymentDetails,
//     //             StockTransfer: [],
//     //             HeaderDetails: [{
//     //                 DocumentNumber: documentNumber,
//     //                 DeliveryDate: deliveryDate,
//     //                 ExchangeAmount: Number(exchangeAmount) || 0,
//     //                 FinanceTypeName: getFinanceOptionName(selectedFinanceType, financeType),
//     //                 CreditType: selectedCreditType,
//     //                 Approval: selectedApproval,
//     //                 AppliedAmount: Number(appliedAmount) || 0,
//     //                 DeliveryAddress: deliveryAddress,
//     //                 DeliveryPinCode: deliveryPinCode,
//     //                 CustomerMobile: customerMobile,
//     //                 TotalFinanceDP: Number(totalFinanceDP) || 0,
//     //                 TCSAmount: Number(tcsAmount) || 0,
//     //                 IsExport: isExport,
//     //                 IsDelivery: isDelivery,
//     //                 RefBy: refBy,
//     //                 CopyFromType: copyFromType,
//     //             }],
//     //             IsConfirmed: false,
//     //             PrinterName: "",
//     //         };

//     //         const response = await axios.post(
//     //             `${API_ROUTES.apiBaseUrl}/api/Common/SOAdd`,
//     //             requestData,
//     //             { headers: { "Content-Type": "application/json" } }
//     //         );

//     //         const result = response.data?.data ?? response.data?.Data ?? response.data;
//     //         const succeeded = result?.success ?? result?.Success ?? response.data?.success ?? response.data?.Success;

//     //         if (succeeded === false) {
//     //             throw new Error(
//     //                 result?.message ?? result?.Message ??
//     //                 response.data?.message ?? response.data?.Message ??
//     //                 "Sales invoice could not be saved."
//     //             );
//     //         }

//     //         window.alert(
//     //             result?.message ?? result?.Message ??
//     //             response.data?.message ?? response.data?.Message ??
//     //             "Sales invoice saved successfully."
//     //         );
//     //         onCancel();
//     //     } catch (error: any) {
//     //         console.error("SOAdd API Save Error:", error);
//     //         const message =
//     //             error?.response?.data?.message ??
//     //             error?.response?.data?.Message ??
//     //             error?.response?.data?.title ??
//     //             error?.message ??
//     //             "An error occurred while saving the sales invoice.";
//     //         window.alert(message);
//     //     } finally {
//     //         setSaving(false);
//     //     }
//     // };

//     return (
//         <div className="si-page">
//             <form className="si-form" onSubmit={handleSubmit}>
//                 {/* CUSTOMER DETAILS - SEPARATE PANEL */}
//                 <section className="si-main-panel si-customer-panel si-customer-ribbon">

//                     <div className="si-customer-grid">
//                         <div className="si-field">
//                             <label htmlFor="si-customer-code">
//                                 Customer Code <span className="si-required">*</span>
//                             </label>

//                             <div className="si-search-wrapper">
//                                 <div className="si-input-wrapper">
//                                     <svg
//                                         className="si-search-icon"
//                                         viewBox="0 0 24 24"
//                                         fill="none"
//                                         stroke="currentColor"
//                                         strokeWidth="2"
//                                         width="18"
//                                         height="18"
//                                         aria-hidden="true"
//                                     >
//                                         <circle cx="11" cy="11" r="7" />
//                                         <path d="m16 16 4 4" />
//                                     </svg>

//                                     <input
//                                         id="si-customer-code"
//                                         type="text"
//                                         value={customerCode}
//                                         onChange={(event) =>
//                                             handleCustomerSearch(event.target.value)
//                                         }
//                                         onFocus={() => {
//                                             const trimmed = customerCode.trim().toLowerCase();
//                                             const isAlreadySelected =
//                                                 trimmed.length > 0 &&
//                                                 (selectedCustomerCodeRef.current.toLowerCase() === trimmed ||
//                                                     customerDetails?.CardCode?.toLowerCase() === trimmed);

//                                             if (!isAlreadySelected && trimmed.length >= 2) {
//                                                 setShowDropdown(true);
//                                             }
//                                         }}
//                                         onKeyDown={handleKeyDown}
//                                         placeholder="Enter customer code..."
//                                         autoComplete="off"
//                                         required
//                                     />

//                                     {customerCode && (
//                                         <button
//                                             type="button"
//                                             className="si-clear-btn"
//                                             onClick={handleClear}
//                                             title="Clear customer"
//                                             aria-label="Clear customer"
//                                         >
//                                             ×
//                                         </button>
//                                     )}
//                                 </div>

//                                 {showDropdown && (
//                                     <div className="si-dropdown">
//                                         {searching ? (
//                                             <div className="si-no-results">
//                                                 <strong>Searching customers...</strong>
//                                             </div>
//                                         ) : suggestions.length > 0 ? (
//                                             <>
//                                                 <div className="si-dropdown-heading">
//                                                     Matching Customers
//                                                     <span>{suggestions.length}</span>
//                                                 </div>

//                                                 {suggestions.map((customer, index) => (
//                                                     <button
//                                                         type="button"
//                                                         key={customer.custId}
//                                                         className={`si-dropdown-item ${activeIndex === index
//                                                             ? "si-dropdown-active"
//                                                             : ""
//                                                             }`}
//                                                         onPointerDown={(event) => {
//                                                             event.preventDefault();
//                                                             void handleSelectCustomer(customer);
//                                                         }}
//                                                     >
//                                                         <div className="si-customer-avatar">
//                                                             {customer.custId
//                                                                 .charAt(0)
//                                                                 .toUpperCase()}
//                                                         </div>

//                                                         <div className="si-dropdown-details">
//                                                             <strong>{customer.custId}</strong>
//                                                             <span>Customer code</span>
//                                                         </div>

//                                                         <svg
//                                                             viewBox="0 0 24 24"
//                                                             width="17"
//                                                             height="17"
//                                                             fill="none"
//                                                             stroke="currentColor"
//                                                             strokeWidth="2"
//                                                             aria-hidden="true"
//                                                         >
//                                                             <path d="m9 18 6-6-6-6" />
//                                                         </svg>
//                                                     </button>
//                                                 ))}
//                                             </>
//                                         ) : (
//                                             <div className="si-no-results">
//                                                 <div className="si-no-results-icon">⌕</div>
//                                                 <strong>
//                                                     {customerError || "No customers found"}
//                                                 </strong>
//                                                 <span>
//                                                     Search using a valid SAP customer code.
//                                                 </span>
//                                             </div>
//                                         )}
//                                     </div>
//                                 )}
//                             </div>
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-customer-name">Customer Name</label>
//                             <input
//                                 id="si-customer-name"
//                                 value={customerDetails?.CardName ?? ""}
//                                 readOnly
//                                 placeholder={
//                                     loadingDetails
//                                         ? "Loading customer..."
//                                         : "Customer Name..."
//                                 }
//                                 className="si-readonly-input"
//                             />
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-customer-mobile">Mobile Number</label>
//                             <input
//                                 id="si-customer-mobile"
//                                 value={customerDetails?.County ?? ""}
//                                 readOnly
//                                 placeholder="Mobile No..."
//                                 className="si-readonly-input"
//                             />
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-place-of-supply">Place of Supply</label>
//                             <select
//                                 id="si-place-of-supply"
//                                 value={selectedPlaceOfSupply}
//                                 onChange={(event) => setSelectedPlaceOfSupply(event.target.value)}
//                                 disabled={loadingDropdowns || placeOfSupplyOptions.length === 0}
//                             >
//                                 <option value="">
//                                     {loadingDropdowns ? "Loading..." : "Select Place of Supply"}
//                                 </option>
//                                 {placeOfSupplyOptions.map((option) => (
//                                     <option key={option.Code} value={option.Code}>
//                                         {option.Name}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-gst-type">GST Type</label>
//                             <select
//                                 id="si-gst-type"
//                                 value={selectedGSTType}
//                                 onChange={(event) => setSelectedGSTType(event.target.value)}
//                                 disabled={loadingDropdowns || gstTypes.length === 0}
//                             >
//                                 <option value="">
//                                     {loadingDropdowns ? "Loading..." : "Select GST Type"}
//                                 </option>
//                                 {gstTypes.map((option) => (
//                                     <option key={option.Code} value={option.Code}>
//                                         {option.Name}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-customer-balance">Customer Balance</label>
//                             <input
//                                 id="si-customer-balance"
//                                 value={customerDetails ? Number(customerDetails.Balance ?? 0).toFixed(2) : ""}
//                                 readOnly
//                                 placeholder="Customer balance"
//                                 className="si-readonly-input"
//                             />
//                         </div>

//                         <div className="si-field">
//                             <label htmlFor="si-trans-type">Trans. Type</label>
//                             <select
//                                 id="si-trans-type"
//                                 value={transType}
//                                 onChange={(event) => setTransType(event.target.value)}
//                             >
//                                 <option value="GA">GST Tax Invoice</option>
//                                 <option value="BS">Bill Of Supply</option>
//                                 <option value="GD">GST Debit Memo</option>
//                             </select>
//                         </div>

//                         {/* VIEW DETAILS BUTTON BESIDE CUSTOMER FIELDS */}
//                         <div className="si-customer-action-field">
//                             {customerDetails && (
//                                 <button
//                                     type="button"
//                                     className="si-view-details-btn"
//                                     onClick={() => setShowCustomerDetails(true)}
//                                 >
//                                     View Customer Details <kbd className="si-kbd">F1</kbd>
//                                     <span aria-hidden="true">↗</span>
//                                 </button>
//                             )}
//                         </div>
//                     </div>

//                     {customerError && !showDropdown && !customerDetails && (
//                         <div className="si-field-hint" role="alert">
//                             {customerError}
//                         </div>
//                     )}
//                     {dropdownError && (
//                         <div className="si-field-hint" role="alert">
//                             {dropdownError}
//                         </div>
//                     )}

//                 </section>

//                 {/* INVOICE DETAILS - SEPARATE PANEL */}
//                 <section className="si-main-panel si-invoice-panel">
//                     <ThemePopup
//                         open={popup.open}
//                         message={popup.message}
//                         type={popup.type}
//                         onClose={() =>
//                             setPopup(prev => ({ ...prev, open: false }))
//                         }
//                     />

//                     <div className="si-item-search-panel">
//                         <div className="si-item-search-field">
//                             <label htmlFor="si-search-by">Search By</label>
//                             <select
//                                 id="si-search-by"
//                                 value={itemSearchBy}
//                                 onChange={(event) => {
//                                     itemRequestId.current += 1;
//                                     setItemSearchBy(event.target.value);
//                                     setItemSearchText("");
//                                     setSearchText("");
//                                     setItemSuggestions([]);
//                                     setShowItemDropdown(false);
//                                     setItemSelectionError("");
//                                 }}
//                             >
//                                 <option value="Barcode">Barcode</option>
//                                 <option value="Item">Item</option>
//                                 <option value="DocNum">DocNum</option>
//                                 <option value="CmbiOff">CmbiOff</option>
//                             </select>
//                         </div>

//                         <div className="si-item-search-field si-item-lookup-field">
//                             <label htmlFor="si-item-search">Search Item</label>

//                             <div className="si-item-search-wrap">
//                                 <svg
//                                     viewBox="0 0 24 24"
//                                     width="17"
//                                     height="17"
//                                     fill="none"
//                                     stroke="currentColor"
//                                     strokeWidth="2"
//                                     aria-hidden="true"
//                                 >
//                                     <circle cx="11" cy="11" r="7" />
//                                     <path d="m16 16 4 4" />
//                                 </svg>

//                                 <input
//                                     id="si-item-search"
//                                     value={itemSearchText}
//                                     onChange={(event) => {
//                                         const value = event.target.value;

//                                         setItemSearchText(value);
//                                         setSearchText(value);
//                                         setShowItemDropdown(value.trim().length > 1);
//                                     }}
//                                     onFocus={() =>
//                                         setShowItemDropdown(itemSearchText.trim().length > 1)
//                                     }
//                                     onKeyDown={(event) => {
//                                         if (event.key === "Escape") {
//                                             setShowItemDropdown(false);
//                                         }
//                                     }}
//                                     placeholder={
//                                         itemSearchBy === "Barcode"
//                                             ? "Scan or enter barcode..."
//                                             : itemSearchBy === "DocNum"
//                                                 ? "Enter document number..."
//                                                 : "Search by item name or code..."
//                                     }
//                                     autoComplete="off"
//                                 />

//                                 {itemSearchText && (
//                                     <button
//                                         type="button"
//                                         className="si-item-clear"
//                                         onClick={() => {
//                                             setItemSearchText("");
//                                             setSearchText("");
//                                             setItemSuggestions([]);
//                                             setShowItemDropdown(false);
//                                         }}
//                                         aria-label="Clear item search"
//                                     >
//                                         ×
//                                     </button>
//                                 )}

//                                 {showItemDropdown && (
//                                     <div className="si-item-dropdown">
//                                         {searchingItems ? (
//                                             <div className="si-item-dropdown-message">Searching items...</div>
//                                         ) : itemSuggestions.length > 0 ? (
//                                             <div className="si-item-results">
//                                                 {itemSuggestions.map((item: any, index: number) => (
//                                                     <button
//                                                         type="button"
//                                                         className="si-item-result"
//                                                         key={item.code || index}
//                                                         disabled={loadingSelectedItem}
//                                                         onClick={() => void handleSelectItem(item)}
//                                                         title={item.description}
//                                                     >
//                                                         <span>{item.description}</span>
//                                                         {loadingSelectedItem ? <small>Loading...</small> : null}
//                                                     </button>
//                                                 ))}
//                                             </div>
//                                         ) : (
//                                             <div className="si-item-dropdown-message">No items found</div>
//                                         )}
//                                     </div>
//                                 )}
//                             </div>
//                         </div>

//                         <div className="si-item-search-field si-sales-employee-field">
//                             <label htmlFor="si-sales-employee">Sales Employee</label>
//                             <select
//                                 value={selectedSalesEmployee}
//                                 onChange={(e) => setSelectedSalesEmployee(e.target.value)}
//                                 className="w-full border rounded-md px-3 py-2 text-sm"
//                             >
//                                 <option value="">Select Sales Employee</option>

//                                 {salesEmployees.map((employee, index) => (
//                                     <option key={index} value={employee}>
//                                         {employee}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>
//                     </div>

//                     {itemSelectionError && (
//                         <div className="si-field-hint" role="alert">{itemSelectionError}</div>
//                     )}

//                     <div className="si-items-grid-wrap">
//                         <div className="si-items-grid-heading">
//                             <div>
//                                 <strong>Invoice Items</strong>
//                                 <span>{selectedItems.length} items added</span>
//                             </div>
//                             <span className="si-items-grid-hint">Search and select an item to add it to this invoice</span>
//                         </div>
//                         <div className="si-items-table-scroll">
//                             <table className="si-items-table si-items-dynamic-table">
//                                 <thead>
//                                     <tr>
//                                         <th>WARR</th>
//                                         <th>LineId</th>
//                                         <th>Description</th>
//                                         <th>TaxCode</th>
//                                         <th>SalesEmployee</th>
//                                         <th>MRP</th>
//                                         <th>Floor Price</th>
//                                         <th>Quantity</th>
//                                         <th>Details</th>
//                                         <th className="si-item-action-header">Delete</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody>
//                                     {selectedItems.length === 0 ? (
//                                         <tr>
//                                             <td
//                                                 colSpan={10}
//                                                 className="si-items-empty-row"
//                                             >
//                                                 No items added. Search for an item above.
//                                             </td>
//                                         </tr>
//                                     ) : selectedItems.map((item, index) => {
//                                         const currentTaxCode = String(item.TaxCode ?? item.taxCode ?? "");
//                                         const hasTaxInList = taxCode.some((t: any) =>
//                                             String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "") === currentTaxCode
//                                         );
//                                         return (
//                                             <tr key={`${item.code || item.ItemCode || "item"}-${index}`}>
//                                                 <td className="si-grid-center">
//                                                     <input
//                                                         type="checkbox"
//                                                         className="si-grid-checkbox"
//                                                         checked={Boolean(item.chkwrty ?? item.Warranty ?? false)}
//                                                         onChange={(e) => handleUpdateItemField(index, "chkwrty", e.target.checked)}
//                                                         aria-label={`Warranty line ${index + 1}`}
//                                                     />
//                                                 </td>
//                                                 <td className="si-grid-center">{item.LineId ?? index + 1}</td>
//                                                 <td className="si-grid-desc" title={String(item.description ?? item.Description ?? "")}>
//                                                     {item.description ?? item.Description ?? "—"}
//                                                 </td>
//                                                 <td>
//                                                     <select
//                                                         className="si-grid-select"
//                                                         value={currentTaxCode}
//                                                         onChange={(e) => handleUpdateItemField(index, "TaxCode", e.target.value)}
//                                                         aria-label={`Tax code line ${index + 1}`}
//                                                     >
//                                                         <option value="">Select</option>
//                                                         {/* {currentTaxCode && !hasTaxInList && (
//                                                             <option value={currentTaxCode}>{currentTaxCode}</option>
//                                                         )} */}
//                                                         {taxCode.map((t: any, tIdx: number) => {
//                                                             const val = String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "");
//                                                             const lbl = String(t.Name ?? t.name ?? t.TaxName ?? val);
//                                                             return (
//                                                                 <option key={`${val}-${tIdx}`} value={val}>
//                                                                     {lbl}
//                                                                 </option>
//                                                             );
//                                                         })}
//                                                     </select>
//                                                 </td>
//                                                 <td>
//                                                     <select
//                                                         className="si-grid-select"
//                                                         value={String(item.SalesEmployee ?? item.salesEmployee ?? selectedSalesEmployee ?? "")}
//                                                         onChange={(e) => handleUpdateItemField(index, "SalesEmployee", e.target.value)}
//                                                         aria-label={`Sales employee line ${index + 1}`}
//                                                     >
//                                                         <option value="">Select</option>
//                                                         {salesEmployees.map((emp, eIdx) => (
//                                                             <option key={`${emp}-${eIdx}`} value={emp}>
//                                                                 {emp}
//                                                             </option>
//                                                         ))}
//                                                     </select>
//                                                 </td>
//                                                 <td>{item.MRP ?? "—"}</td>
//                                                 <td>{item.Price ?? item.price ?? "—"}</td>
//                                                 <td>
//                                                     <div className="si-qty-stepper">
//                                                         <button
//                                                             type="button"
//                                                             className="si-qty-btn"
//                                                             onClick={() => {
//                                                                 const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
//                                                                 handleUpdateItemField(index, "Quantity", Math.max(1, curr - 1));
//                                                             }}
//                                                             aria-label={`Decrease quantity line ${index + 1}`}
//                                                         >
//                                                             −
//                                                         </button>
//                                                         <input
//                                                             type="number"
//                                                             min="1"
//                                                             className="si-grid-input si-grid-input-qty"
//                                                             value={item.Quantity ?? item.quantity ?? 1}
//                                                             onChange={(e) => handleUpdateItemField(index, "Quantity", e.target.value)}
//                                                             aria-label={`Quantity line ${index + 1}`}
//                                                         />
//                                                         <button
//                                                             type="button"
//                                                             className="si-qty-btn"
//                                                             onClick={() => {
//                                                                 const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
//                                                                 handleUpdateItemField(index, "Quantity", curr + 1);
//                                                             }}
//                                                             aria-label={`Increase quantity line ${index + 1}`}
//                                                         >
//                                                             +
//                                                         </button>
//                                                     </div>
//                                                 </td>
//                                                 <td>
//                                                     <button
//                                                         type="button"
//                                                         className="si-grid-btn"
//                                                         onClick={() => setActiveItemIndex(index)}
//                                                     >
//                                                         View
//                                                     </button>
//                                                 </td>
//                                                 <td className="si-item-action-cell">
//                                                     <button
//                                                         type="button"
//                                                         className="si-item-delete-btn si-item-delete-icon-btn"
//                                                         onClick={() => handleDeleteItem(index)}
//                                                         title="Delete item"
//                                                         aria-label={`Delete item ${item.code || item.ItemCode || index + 1}`}
//                                                     >
//                                                         <svg
//                                                             viewBox="0 0 24 24"
//                                                             width="14"
//                                                             height="14"
//                                                             fill="none"
//                                                             stroke="currentColor"
//                                                             strokeWidth="1.9"
//                                                             strokeLinecap="round"
//                                                             strokeLinejoin="round"
//                                                             aria-hidden="true"
//                                                         >
//                                                             <path d="M3 6h18" />
//                                                             <path d="M8 6V4h8v2" />
//                                                             <path d="m19 6-1 14H6L5 6" />
//                                                             <path d="M10 11v5M14 11v5" />
//                                                         </svg>
//                                                     </button>
//                                                 </td>
//                                             </tr>
//                                         );
//                                     })}
//                                 </tbody>
//                             </table>
//                         </div>
//                     </div>

//                     {/* ADDITIONAL DETAILS - OPEN EACH SECTION IN ITS OWN POPUP */}
//                     <div className="si-additional-actions">
//                         <div className="si-additional-actions-heading">
//                             <div>
//                                 <strong>Additional Details</strong>
//                                 <span>Open a section only when you need to enter its details.</span>
//                             </div>
//                         </div>

//                         <div className="si-additional-actions-grid">
//                             <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("document")}>
//                                 <span className="si-additional-action-icon">▤</span>
//                                 <span><strong>Document <kbd className="si-kbd si-kbd-dark">F2</kbd></strong><small>{documentNumber || "DocNum and DocDate"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>

//                             <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("exchange")}>
//                                 <span className="si-additional-action-icon">⇄</span>
//                                 <span><strong>Exchange <kbd className="si-kbd si-kbd-dark">F3</kbd></strong><small>{exchange === "YES" ? `Yes · ₹${exchangeAmount || "0.00"}` : "No exchange"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>

//                             <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("finance")}>
//                                 <span className="si-additional-action-icon">₹</span>
//                                 <span><strong>Finance <kbd className="si-kbd si-kbd-dark">F4</kbd></strong><small>{selectedFinanceType ? getFinanceOptionName(selectedFinanceType, financeType) : "Finance and credit details"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>

//                             <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("delivery")}>
//                                 <span className="si-additional-action-icon">⌖</span>
//                                 <span><strong>Delivery <kbd className="si-kbd si-kbd-dark">F5</kbd></strong><small>{isDelivery ? "Delivery selected" : "Address and delivery options"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>

//                             <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("copyFrom")}>
//                                 <span className="si-additional-action-icon">⧉</span>
//                                 <span><strong>Copy From <kbd className="si-kbd si-kbd-dark">F6</kbd></strong><small>{copyFromType === "SalesOrder" ? "Sales Order" : "Sales Quotation"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>

//                             <button
//                                 type="button"
//                                 className="si-additional-action-btn"
//                                 disabled={selectedItems.length === 0}
//                                 onClick={() => {
//                                     void handleOpenSerialAllocation();
//                                 }}
//                             >
//                                 <span className="si-additional-action-icon">#</span>
//                                 <span><strong>Serial</strong><small>{selectedItems.length > 0 ? `${selectedItems.length} items` : "Add items first"}</small></span>
//                                 <span className="si-additional-action-arrow">↗</span>
//                             </button>
//                         </div>
//                     </div>

//                 </section>

//                 {/* INVOICE SUMMARY & PAYMENT PANEL (RIGHT COLUMN) */}
//                 <section className="si-main-panel si-summary-panel">
//                     <div className="si-summary-header">
//                         <span className="si-summary-title">Invoice Totals</span>
//                         <span className="si-summary-badge">{paymentMethod}</span>
//                     </div>

//                     <div className="si-totals-grid">
//                         <div className="si-total-row">
//                             <label>Total Before Discount</label>
//                             <input
//                                 type="text"
//                                 readOnly
//                                 className="si-total-readonly"
//                                 value={invoiceSummary.totalBeforeDiscount.toFixed(2)}
//                             />
//                         </div>

//                         <div className="si-total-row si-total-discount-row">
//                             <label>Discount</label>
//                             <div className="si-discount-inputs">
//                                 <input
//                                     type="number"
//                                     min="0"
//                                     max="100"
//                                     step="0.01"
//                                     placeholder="0"
//                                     value={discountPercent}
//                                     onChange={(e) => {
//                                         setDiscountPercent(e.target.value);
//                                         if (e.target.value !== "") setDiscountAmount("");
//                                     }}
//                                 />
//                                 <span>%</span>
//                                 <input
//                                     type="number"
//                                     min="0"
//                                     step="0.01"
//                                     placeholder={invoiceSummary.effectiveDiscount.toFixed(2)}
//                                     value={
//                                         discountPercent !== ""
//                                             ? invoiceSummary.effectiveDiscount.toFixed(2)
//                                             : discountAmount
//                                     }
//                                     onChange={(e) => {
//                                         setDiscountPercent("");
//                                         setDiscountAmount(e.target.value);
//                                     }}
//                                 />
//                             </div>
//                         </div>

//                         <div className="si-total-row">
//                             <label>Rounding</label>
//                             <input
//                                 type="number"
//                                 step="0.01"
//                                 placeholder={invoiceSummary.effectiveRounding.toFixed(2)}
//                                 value={roundingAmount}
//                                 onChange={(e) => setRoundingAmount(e.target.value)}
//                             />
//                         </div>

//                         <div className="si-total-row">
//                             <label>Tax</label>
//                             <input
//                                 type="text"
//                                 readOnly
//                                 className="si-total-readonly"
//                                 value={invoiceSummary.totalTax.toFixed(2)}
//                             />
//                         </div>

//                         <div className="si-total-row si-total-highlight">
//                             <label>Total</label>
//                             <input
//                                 type="text"
//                                 readOnly
//                                 className="si-total-readonly si-total-grand-input"
//                                 value={(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
//                             />
//                         </div>

//                         <div className="si-total-row">
//                             <label>Total Finance DP</label>
//                             <input
//                                 type="number"
//                                 min="0"
//                                 step="0.01"
//                                 placeholder="0.00"
//                                 value={totalFinanceDP}
//                                 onChange={(e) => setTotalFinanceDP(e.target.value)}
//                             />
//                         </div>

//                         <div className="si-total-row">
//                             <label>TCS</label>
//                             <input
//                                 type="number"
//                                 min="0"
//                                 step="0.01"
//                                 placeholder="0.00"
//                                 value={tcsAmount}
//                                 onChange={(e) => setTcsAmount(e.target.value)}
//                             />
//                         </div>
//                     </div>

//                     <button
//                         type="button"
//                         className="si-payment-trigger-btn"
//                         disabled={selectedItems.length === 0}
//                         title={selectedItems.length === 0 ? "Add at least one item first (F7)" : "Open Payment Details (F7)"}
//                         onClick={() => {
//                             setPaymentError("");
//                             setShowPaymentModal(true);
//                         }}
//                     >
//                         Payment Details <kbd className="si-kbd">F7</kbd>
//                         <span aria-hidden="true">↗</span>
//                     </button>
//                 </section>

//                 {/* FORM BUTTONS */}
//                 <div className="si-form-actions">
//                     <button
//                         type="button"
//                         className="si-secondary-btn"
//                         onClick={onCancel}
//                     >
//                         Cancel <kbd className="si-kbd si-kbd-dark">Esc</kbd>
//                     </button>

//                     <button
//                         type="submit"
//                         className="si-primary-btn"
//                         disabled={!canSave || saving}
//                     >
//                         {saving ? "Saving..." : "Create Invoice"} <kbd className="si-kbd">F8</kbd>
//                     </button>
//                 </div>
//             </form>

//             {/* LINE ITEM DETAILS MODAL */}
//             {activeItemIndex !== null && selectedItems[activeItemIndex] && (() => {
//                 const activeItem = selectedItems[activeItemIndex];
//                 return (
//                     <div
//                         className="si-modal-backdrop"
//                         role="presentation"
//                         onMouseDown={(event) => {
//                             if (event.target === event.currentTarget) {
//                                 setActiveItemIndex(null);
//                             }
//                         }}
//                     >
//                         <section
//                             className="si-details-modal si-item-details-modal"
//                             role="dialog"
//                             aria-modal="true"
//                             aria-labelledby="si-item-details-title"
//                         >
//                             <div className="si-modal-header">
//                                 <div>
//                                     <span className="si-modal-eyebrow">
//                                         LINE {activeItem.LineId ?? activeItemIndex + 1} · DETAILS
//                                     </span>
//                                     <h2 id="si-item-details-title">
//                                         {activeItem.description ?? activeItem.Description ?? "Item Details"}
//                                     </h2>
//                                     <p>
//                                         Code: {activeItem.code || activeItem.ItemCode || "—"} · MRP {activeItem.MRP ?? "—"} · Floor {activeItem.Price ?? activeItem.price ?? "—"}
//                                     </p>
//                                 </div>

//                                 <button
//                                     type="button"
//                                     className="si-modal-close"
//                                     onClick={() => setActiveItemIndex(null)}
//                                     aria-label="Close item details"
//                                 >
//                                     ×
//                                 </button>
//                             </div>

//                             <div className="si-payment-modal-body">
//                                 <div className="si-field">
//                                     <label htmlFor="si-modal-inv-type">ChooseInvoiceType</label>
//                                     <select
//                                         id="si-modal-inv-type"
//                                         value={String(activeItem.SITypeCmb ?? activeItem.SIType ?? "ChooseInvoiceType")}
//                                         onChange={(e) => handleUpdateItemField(activeItemIndex, "SITypeCmb", e.target.value)}
//                                     >
//                                         <option value="ChooseInvoiceType">ChooseInvoiceType</option>
//                                         <option value="SalesInvoice">Sales Invoice</option>
//                                         <option value="GSTInvoice">GST Invoice</option>
//                                         <option value="Advance">Advance</option>
//                                     </select>
//                                 </div>

//                                 <div className="si-field">
//                                     <label htmlFor="si-modal-ins-type">Ins.Type</label>
//                                     <select
//                                         id="si-modal-ins-type"
//                                         value={String(activeItem.InsType ?? "")}
//                                         onChange={(e) =>
//                                             handleUpdateItemField(activeItemIndex, "InsType", e.target.value)
//                                         }
//                                     >
//                                         <option value="">None</option>

//                                         {insType.map((type, index) => (
//                                             <option key={index} value={type}>
//                                                 {type}
//                                             </option>
//                                         ))}
//                                     </select>
//                                 </div>

//                                 <div className="si-field">
//                                     <label htmlFor="si-modal-del-wh">DelWarehouse</label>

//                                     <select
//                                         id="si-modal-del-wh"
//                                         value={String(
//                                             activeItem.DelWarehouse ??
//                                             activeItem.DeliveryWarehouse ??
//                                             activeItem.Warehouse ??
//                                             ""
//                                         )}
//                                         onChange={(e) =>
//                                             handleUpdateItemField(
//                                                 activeItemIndex,
//                                                 "DelWarehouse",
//                                                 e.target.value
//                                             )
//                                         }
//                                     >
//                                         <option value="">Select</option>

//                                         {deliveryWarehouses.map((wh) => (
//                                             <option key={wh.whsCode} value={wh.whsCode}>
//                                                 {wh.whsCode}
//                                             </option>
//                                         ))}
//                                     </select>
//                                 </div>

//                                 <div className="si-field">
//                                     <label htmlFor="si-modal-cumulative">Cumulative</label>
//                                     <input
//                                         id="si-modal-cumulative"
//                                         type="number"
//                                         value={activeItem.Cumulative ?? 0}
//                                         onChange={(e) => handleUpdateItemField(activeItemIndex, "Cumulative", e.target.value)}
//                                     />
//                                 </div>

//                                 <div className="si-field">
//                                     <label>Donum</label>
//                                     <input readOnly className="si-readonly-input" value={String(activeItem.DONum ?? activeItem.DONumber ?? "—")} />
//                                 </div>

//                                 <div className="si-field">
//                                     <label>Type</label>
//                                     <input readOnly className="si-readonly-input" value={String(activeItem.InvDE ?? activeItem.Type ?? "—")} />
//                                 </div>

//                                 <div className="si-field">
//                                     <label>AgeDays</label>
//                                     <input readOnly className="si-readonly-input" value={String(activeItem.AgeDays ?? 0)} />
//                                 </div>

//                                 <div className="si-field">
//                                     <label>InStock / BranchStock</label>
//                                     <input
//                                         readOnly
//                                         className="si-readonly-input"
//                                         value={`${activeItem.InStock ?? activeItem.Instock ?? "0.00"} / ${activeItem.BranchStock ?? activeItem.Branchstock ?? "0.00"}`}
//                                     />
//                                 </div>

//                                 <div className="si-field">
//                                     <label>
//                                         <button
//                                             type="button"
//                                             className="si-label-trigger"
//                                             onClick={() => {
//                                                 setInvoiceSearchQuery("");
//                                                 const currentDocNum = String(activeItem.InvoiceNumber ?? "");
//                                                 const matched = invoiceList.find(
//                                                     (inv) => String(inv.docNum) === currentDocNum
//                                                 ) ?? null;
//                                                 setSelectedInvoiceRow(matched);
//                                                 setShowInvoiceListModal(true);
//                                             }}
//                                         >
//                                             InvoiceNumber <span>↗</span>
//                                         </button>
//                                     </label>
//                                     <input
//                                         readOnly
//                                         className="si-readonly-input si-clickable-input"
//                                         value={String(activeItem.InvoiceNumber ?? "")}
//                                         placeholder="Click to choose invoice..."
//                                         onClick={() => {
//                                             setInvoiceSearchQuery("");
//                                             const currentDocNum = String(activeItem.InvoiceNumber ?? "");
//                                             const matched = invoiceList.find(
//                                                 (inv) => String(inv.docNum) === currentDocNum
//                                             ) ?? null;
//                                             setSelectedInvoiceRow(matched);
//                                             setShowInvoiceListModal(true);
//                                         }}
//                                     />
//                                 </div>

//                                 <div className="si-field">
//                                     <label htmlFor="si-modal-free-text">FreeText</label>
//                                     <input
//                                         id="si-modal-free-text"
//                                         type="text"
//                                         value={String(activeItem.FreeText ?? "")}
//                                         onChange={(e) => handleUpdateItemField(activeItemIndex, "FreeText", e.target.value)}
//                                         placeholder="Optional text..."
//                                     />
//                                 </div>
//                             </div>

//                             <div className="si-modal-footer">
//                                 <button
//                                     type="button"
//                                     className="si-modal-done"
//                                     onClick={() => setActiveItemIndex(null)}
//                                 >
//                                     Done
//                                 </button>
//                             </div>
//                         </section>
//                     </div>
//                 );
//             })()}

//             {/* INVOICE LIST PICKER MODAL */}
//             {showInvoiceListModal && activeItemIndex !== null && (() => {
//                 const query = invoiceSearchQuery.trim().toLowerCase();
//                 const filteredInvoices = invoiceList.filter((inv) => {
//                     if (!query) return true;
//                     return (
//                         String(inv.docNum ?? "").toLowerCase().includes(query) ||
//                         String(inv.docEntry ?? "").toLowerCase().includes(query) ||
//                         String(inv.rowId ?? "").toLowerCase().includes(query)
//                     );
//                 });

//                 const handleChooseInvoice = () => {
//                     if (!selectedInvoiceRow) return;
//                     handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(selectedInvoiceRow.docNum ?? ""));
//                     setShowInvoiceListModal(false);
//                 };

//                 return (
//                     <div
//                         className="si-modal-backdrop si-modal-backdrop-top"
//                         role="presentation"
//                         onMouseDown={(event) => {
//                             if (event.target === event.currentTarget) {
//                                 setShowInvoiceListModal(false);
//                             }
//                         }}
//                     >
//                         <section
//                             className="si-details-modal si-invoice-list-modal"
//                             role="dialog"
//                             aria-modal="true"
//                             aria-labelledby="si-invoice-list-title"
//                         >
//                             <div className="si-modal-header">
//                                 <div>
//                                     <span className="si-modal-eyebrow">INVOICE LIST</span>
//                                     <h2 id="si-invoice-list-title">Select Invoice Number</h2>
//                                     <p>{filteredInvoices.length} of {invoiceList.length} invoices</p>
//                                 </div>

//                                 <button
//                                     type="button"
//                                     className="si-modal-close"
//                                     onClick={() => setShowInvoiceListModal(false)}
//                                     aria-label="Close invoice list"
//                                 >
//                                     ×
//                                 </button>
//                             </div>

//                             <div className="si-invoice-list-search-wrap">
//                                 <input
//                                     type="text"
//                                     className="si-invoice-list-search"
//                                     placeholder="Search by DocNum, DocEntry, or RowId..."
//                                     value={invoiceSearchQuery}
//                                     onChange={(e) => setInvoiceSearchQuery(e.target.value)}
//                                     autoFocus
//                                 />
//                             </div>

//                             <div className="si-invoice-list-scroll">
//                                 <table className="si-items-table si-invoice-list-table">
//                                     <thead>
//                                         <tr>
//                                             <th>RowId</th>
//                                             <th>DocEntry</th>
//                                             <th>DocNum</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody>
//                                         {filteredInvoices.length === 0 ? (
//                                             <tr>
//                                                 <td colSpan={3} className="si-items-empty-row">
//                                                     No matching invoices found.
//                                                 </td>
//                                             </tr>
//                                         ) : filteredInvoices.map((inv, idx) => {
//                                             const isSelected =
//                                                 selectedInvoiceRow !== null &&
//                                                 String(selectedInvoiceRow.docEntry) === String(inv.docEntry) &&
//                                                 String(selectedInvoiceRow.docNum) === String(inv.docNum);
//                                             return (
//                                                 <tr
//                                                     key={`${inv.rowId}-${inv.docEntry}-${idx}`}
//                                                     className={isSelected ? "si-invoice-row-selected" : ""}
//                                                     onClick={() => setSelectedInvoiceRow(inv)}
//                                                     onDoubleClick={() => {
//                                                         handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(inv.docNum ?? ""));
//                                                         setShowInvoiceListModal(false);
//                                                     }}
//                                                 >
//                                                     <td>{inv.rowId}</td>
//                                                     <td>{inv.docEntry}</td>
//                                                     <td><strong>{inv.docNum}</strong></td>
//                                                 </tr>
//                                             );
//                                         })}
//                                     </tbody>
//                                 </table>
//                             </div>

//                             <div className="si-modal-footer si-invoice-list-footer">
//                                 <button
//                                     type="button"
//                                     className="si-secondary-btn si-modal-cancel"
//                                     onClick={() => setShowInvoiceListModal(false)}
//                                 >
//                                     Cancel
//                                 </button>
//                                 <button
//                                     type="button"
//                                     className="si-modal-done"
//                                     disabled={!selectedInvoiceRow}
//                                     onClick={handleChooseInvoice}
//                                 >
//                                     Choose
//                                 </button>
//                             </div>
//                         </section>
//                     </div>
//                 );
//             })()}

//             {/* ADDITIONAL DETAILS MODALS */}
//             {activeAdditionalModal && (
//                 <div
//                     className="si-modal-backdrop"
//                     role="presentation"
//                     onMouseDown={(event) => {
//                         if (event.target === event.currentTarget) setActiveAdditionalModal(null);
//                     }}
//                 >
//                     <section
//                         className="si-details-modal si-additional-modal"
//                         role="dialog"
//                         aria-modal="true"
//                         aria-labelledby="si-additional-modal-title"
//                     >
//                         <div className="si-modal-header">
//                             <div>
//                                 <span className="si-modal-eyebrow">INVOICE DETAILS</span>
//                                 <h2 id="si-additional-modal-title">
//                                     {activeAdditionalModal === "document" ? "Document Details"
//                                         : activeAdditionalModal === "exchange" ? "Exchange Details"
//                                             : activeAdditionalModal === "finance" ? "Finance Details"
//                                                 : activeAdditionalModal === "delivery" ? "Delivery Details"
//                                                     : "Copy From"}
//                                 </h2>
//                                 <p>Enter the details and select Done to return to the invoice.</p>
//                             </div>
//                             <button
//                                 type="button"
//                                 className="si-modal-close"
//                                 onClick={() => setActiveAdditionalModal(null)}
//                                 aria-label="Close additional details"
//                             >
//                                 ×
//                             </button>
//                         </div>

//                         <div className="si-payment-modal-body si-additional-modal-body">
//                             {activeAdditionalModal === "document" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-document-number">DocNum</label>
//                                         <input id="si-document-number" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Document number" />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-document-date">DocDate</label>
//                                         <input id="si-document-date" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
//                                     </div>
//                                 </>
//                             )}

//                             {activeAdditionalModal === "exchange" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-exchange">Exchange</label>
//                                         <select id="si-exchange" value={exchange} onChange={(e) => setExchange(e.target.value)}>
//                                             <option value="NO">NO</option>
//                                             <option value="YES">YES</option>
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-exchange-amount">Exchange Amount</label>
//                                         <input id="si-exchange-amount" type="number" min="0" step="0.01" value={exchangeAmount} onChange={(e) => setExchangeAmount(e.target.value)} placeholder="0.00" />
//                                     </div>
//                                 </>
//                             )}

//                             {activeAdditionalModal === "finance" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-finance-type">Finance Type</label>
//                                         <select id="si-finance-type" value={selectedFinanceType} onChange={(e) => setSelectedFinanceType(e.target.value)}>
//                                             <option value="">Select Finance Type</option>
//                                             {financeType.map((item, index) => (
//                                                 <option key={`${item.code}-${index}`} value={item.code}>{item.name}</option>
//                                             ))}
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-finance-no">Finance No</label>
//                                         <input id="si-finance-no" value={financeNo} onChange={(e) => setFinanceNo(e.target.value)} placeholder="Finance number" />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-credit-type">Type Of Credit</label>
//                                         <select id="si-credit-type" value={selectedCreditType} onChange={(e) => setSelectedCreditType(e.target.value)}>
//                                             <option value="">Select Credit Type</option>
//                                             {creditType.map((item, index) => <option key={`${item}-${index}`} value={item}>{item}</option>)}
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-approved-by">Approved By</label>
//                                         <select id="si-approved-by" value={selectedApproval} onChange={(e) => setSelectedApproval(e.target.value)}>
//                                             <option value="">Select Approver</option>
//                                             {approvalList.map((item, index) => (
//                                                 <option key={`${item.descr}-${index}`} value={item.descr}>{item.descr}</option>
//                                             ))}
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-applied-amount">Applied Amount</label>
//                                         <input id="si-applied-amount" type="number" min="0" step="0.01" value={appliedAmount} onChange={(e) => setAppliedAmount(e.target.value)} placeholder="0.00" />
//                                     </div>
//                                 </>
//                             )}

//                             {activeAdditionalModal === "delivery" && (
//                                 <>
//                                     <div className="si-field si-additional-modal-full">
//                                         <label htmlFor="si-delivery-address">Delivery Address</label>
//                                         <textarea id="si-delivery-address" rows={3} value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Enter delivery address" />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-delivery-pincode">Delivery PinCode</label>
//                                         <input id="si-delivery-pincode" value={deliveryPinCode} onChange={(e) => setDeliveryPinCode(e.target.value)} placeholder="Pin code" />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-delivery-date">Delivery Date</label>
//                                         <input id="si-delivery-date" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-ref-by">Ref By</label>
//                                         <input id="si-ref-by" value={refBy} onChange={(e) => setRefBy(e.target.value)} placeholder="Reference by" />
//                                     </div>
//                                     <div className="si-invoice-checkboxes si-additional-modal-full">
//                                         <label><input type="checkbox" checked={isExport} onChange={(e) => setIsExport(e.target.checked)} /> Export</label>
//                                         <label><input type="checkbox" checked={isDelivery} onChange={(e) => setIsDelivery(e.target.checked)} /> Delivery</label>
//                                     </div>
//                                 </>
//                             )}

//                             {activeAdditionalModal === "copyFrom" && (
//                                 <>
//                                     <div className="si-field si-additional-modal-full">
//                                         <label htmlFor="si-copy-from-type">Select Document Type</label>
//                                         <select
//                                             id="si-copy-from-type"
//                                             value={copyFromType}
//                                             onChange={(e) => handleDocumentModeChange(e.target.value)}
//                                         >
//                                             <option value="SalesOrder">Sales Order</option>
//                                             <option value="SalesQuotation">Sales Quotation</option>
//                                         </select>
//                                     </div>

//                                     <div className="si-document-results si-additional-modal-full">
//                                         <div className="si-document-results-heading">
//                                             <strong>{copyFromType === "SalesOrder" ? "Sales Orders" : "Sales Quotations"}</strong>
//                                             <span>{documentRows.length} record(s)</span>
//                                         </div>

//                                         {documentLoading && (
//                                             <div className="si-document-state">
//                                                 <span className="si-document-spinner" /> Loading documents...
//                                             </div>
//                                         )}

//                                         {!documentLoading && documentError && (
//                                             <div className="si-document-state si-document-error">{documentError}</div>
//                                         )}

//                                         {!documentLoading && !documentError && documentRows.length === 0 && (
//                                             <div className="si-document-state">Choose a document type to load available documents.</div>
//                                         )}

//                                         {!documentLoading && documentRows.length > 0 && (
//                                             <div className="si-document-table-wrap">
//                                                 <table className="si-document-table">
//                                                     <thead>
//                                                         <tr>
//                                                             {Object.keys(documentRows[0]).map((column) => (
//                                                                 <th key={column}>{column}</th>
//                                                             ))}
//                                                         </tr>
//                                                     </thead>
//                                                     <tbody>
//                                                         {documentRows.map((row, rowIndex) => (
//                                                             <tr
//                                                                 key={String(row.DocEntry ?? row.docEntry ?? row.DocNum ?? row.docNum ?? rowIndex)}
//                                                                 className={selectedDocument === row ? "si-document-selected" : ""}
//                                                                 onClick={() => setSelectedDocument(row)}
//                                                                 onDoubleClick={() => setSelectedDocument(row)}
//                                                             >
//                                                                 {Object.keys(documentRows[0]).map((column) => (
//                                                                     <td key={column} title={String(row[column] ?? "")}>
//                                                                         {row[column] === null || row[column] === undefined || row[column] === ""
//                                                                             ? "—"
//                                                                             : typeof row[column] === "object"
//                                                                                 ? JSON.stringify(row[column])
//                                                                                 : String(row[column])}
//                                                                     </td>
//                                                                 ))}
//                                                             </tr>
//                                                         ))}
//                                                     </tbody>
//                                                 </table>
//                                             </div>
//                                         )}
//                                     </div>

//                                     {selectedDocument && (
//                                         <div className="si-document-selected-info si-additional-modal-full">
//                                             Selected document: <strong>{String(selectedDocument.DocNum ?? selectedDocument.docNum ?? selectedDocument.DocEntry ?? selectedDocument.docEntry ?? "Selected")}</strong>
//                                         </div>
//                                     )}
//                                 </>
//                             )}
//                         </div>

//                         <div className="si-modal-footer">
//                             <button type="button" className="si-modal-done" onClick={() => setActiveAdditionalModal(null)}>
//                                 Done
//                             </button>
//                         </div>
//                     </section>
//                 </div>
//             )}

//             {/* SERIAL NO ALLOCATION MODAL */}
//             {showSerialModal && (() => {
//                 const query = serialFindQuery.trim().toLowerCase();
//                 const filteredRows = serialHeaderRows
//                     .map((item, idx) => ({ item, idx }))
//                     .filter(({ item }) => {
//                         if (!query) return true;
//                         return (
//                             String(item.ItemCode ?? item.itemCode ?? item.code ?? "").toLowerCase().includes(query) ||
//                             String(item.ItemName ?? item.itemName ?? item.Description ?? item.description ?? "").toLowerCase().includes(query) ||
//                             String(item.WhsCode ?? item.whsCode ?? item.Warehouse ?? item.warehouse ?? "").toLowerCase().includes(query)
//                         );
//                     });

//                 const activeEntry = serialHeaderRows[serialSelectedIdx];
//                 const requiredQty = Number(activeEntry?.Quantity ?? activeEntry?.quantity ?? 0) || 0;
//                 const activeWarehouse = String(
//                     activeEntry?.WhsCode ?? activeEntry?.whsCode ??
//                     activeEntry?.Warehouse ?? activeEntry?.warehouse ?? ""
//                 );
//                 const currentSerials = serialDraftMap[serialSelectedIdx] ?? [];
//                 const allocatedQty = currentSerials.filter((s) => s.selected).reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
//                 const balanceQty = Math.max(0, requiredQty - allocatedQty);

//                 const handleLoadSerial = async () => {
//                     const val = serialLoadInput.trim();
//                     if (!val || !activeEntry || serialScanLoading) return;

//                     try {
//                         setSerialScanLoading(true);
//                         setSerialError("");

//                         // Action 3 is the VB.NET scan-validation procedure call.
//                         const response = await axios.post(
//                             `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
//                             getSerialActionRequest(activeEntry, "3", val)
//                         );

//                         const result = unwrapSerialResponse(response.data);
//                         if (result?.success === false || result?.Success === false) {
//                             throw new Error(
//                                 result?.message ?? result?.Message ?? "Invalid serial number."
//                             );
//                         }

//                         const resultRows = getSerialResponseRows(response.data);
//                         const serialResult = resultRows[0] ?? result;
//                         const validatedSerial = String(
//                             typeof serialResult === "string"
//                                 ? serialResult
//                                 : serialResult?.DistNumber ?? serialResult?.distNumber ??
//                                 serialResult?.SerialNo ?? serialResult?.serialNo ??
//                                 (typeof result === "string" ? result : "")
//                         ).trim();

//                         if (!validatedSerial) {
//                             throw new Error("The scan validation API did not return a valid serial number.");
//                         }

//                         addSerialToDraft({
//                             ...serialResult,
//                             serialNo: validatedSerial,
//                             quantity: Number(serialResult?.Quantity ?? serialResult?.quantity ?? 1) || 1,
//                             warehouse: serialResult?.WhsCode ?? serialResult?.whsCode ?? activeWarehouse,
//                             agingDays: Number(
//                                 serialResult?.AgingDays ?? serialResult?.agingDays ??
//                                 activeEntry.AgeDays ?? activeEntry.AgingDays ?? 0
//                             ) || 0,
//                             selected: true,
//                         });
//                     } catch (error: any) {
//                         console.error("Serial scan Action 3 API Error:", error);
//                         setSerialError(
//                             error?.response?.data?.message ??
//                             error?.response?.data?.Message ??
//                             error?.message ??
//                             "Unable to validate the scanned serial number."
//                         );
//                     } finally {
//                         setSerialScanLoading(false);
//                     }
//                 };

//                 const handleSelectSerialSuggestion = (serial: any) => {
//                     addSerialToDraft(serial);
//                 };

//                 const handleUpdateSerials = async () => {
//                     try {
//                         setSerialError("");

//                         // Step 1: Collect selected serials
//                         const selectedSerials : any = [];

//                         for (let headerIndex = 0; headerIndex < serialHeaderRows.length; headerIndex++) {

//                             const header = serialHeaderRows[headerIndex];

//                             const required = Number(
//                                 header.Quantity ?? header.quantity ?? 0
//                             ) || 0;

//                             const selected = (serialDraftMap[headerIndex] ?? [])
//                                 .filter(serial => serial.selected);

//                             const allocated = selected.reduce(
//                                 (sum, serial) =>
//                                     sum + (Number(serial.quantity) || 0),
//                                 0
//                             );

//                             if (Math.abs(required - allocated) > 0.000001) {
//                                 setSerialSelectedIdx(headerIndex);

//                                 setSerialError(
//                                     `Please allocate the required quantity for ${header.ItemCode}. Required: ${required.toFixed(2)}, Allocated: ${allocated.toFixed(2)}.`
//                                 );

//                                 return;
//                             }

//                             selected.forEach(serial => {
//                                 selectedSerials.push({
//                                     ItemCode: header.ItemCode,
//                                     LineNo: header.LineNo,
//                                     DistNumber: serial.serialNo,
//                                     Quantity: Number(serial.quantity),
//                                     Select: true,
//                                     AgingDays: Number(serial.agingDays) || 0,
//                                     WhsCode: serial.warehouse,
//                                     SysNumber: serial.SysNumber ?? null,
//                                     BinEntry: serial.BinEntry ?? null,
//                                     InDate: serial.InDate ?? null
//                                 });
//                             });
//                         }

//                         if (selectedSerials.length === 0) {
//                             setSerialError("Please select at least one serial number.");
//                             return;
//                         }

//                         // Step 2: Prepare API request
//                         const payload = {
//                             DocType: docType,
//                             DocMod: docMod,
//                             RequiredQuantity: selectedSerials.reduce(
//                                 (sum, x) => sum + x.Quantity, 0
//                             ),
//                             TotalQuantity: selectedSerials.reduce(
//                                 (sum, x) => sum + x.Quantity, 0
//                             ),
//                             Validation: false,
//                             ContinueOldStock: false,

//                             UserId: userId,
//                             PlaceSupply: placeSupply,
//                             CardCode: cardCode,
//                             TinNo: tinNo,

//                             SelectedSerials: selectedSerials,

//                             Rows: selectedItems
//                         };

//                         // Step 3: Call ASP.NET Core API
//                         const apiResponse = await axios.post(
//                             `${baseUrl}/api/Common/ConfirmSerialAllocation`,
//                             payload
//                         );

//                         const result = apiResponse.data;

//                         // Step 4: Handle API validation
//                         if (!result.success) {
//                             setSerialError(result.message);
//                             return;
//                         }

//                         // Step 5: Handle old stock confirmation
//                         if (result.requiresOldStockConfirmation) {
//                             setSerialError(result.oldStockMessage);

//                             // Keep the modal open until old stock is confirmed.
//                             // Set your old-stock confirmation state here.
//                             setOldStockConfirmationData(payload);

//                             return;
//                         }

//                         // Step 6: Store API-returned serials
//                         const returnedSerials = result.selectedSerials ?? [];

//                         setSelectedItems(previous =>
//                             previous.map((row, sourceIndex) => {

//                                 const headerIndexes = serialHeaderRows
//                                     .map((header, index) => ({
//                                         header,
//                                         index
//                                     }))
//                                     .filter(({ header }) =>
//                                         Number(header.__sourceRowIndex) === sourceIndex
//                                     );

//                                 if (headerIndexes.length === 0) return row;

//                                 const rowSerials = returnedSerials.filter(serial =>
//                                     headerIndexes.some(({ header }) =>
//                                         String(header.ItemCode).toLowerCase() ===
//                                         String(serial.itemCode).toLowerCase() &&
//                                         String(header.LineNo) ===
//                                         String(serial.lineNo)
//                                     )
//                                 );

//                                 return {
//                                     ...row,

//                                     SerialNo: rowSerials
//                                         .map(serial => serial.distNumber)
//                                         .join(", "),

//                                     serials: rowSerials,

//                                     SelectedSerials: rowSerials.map(serial => ({
//                                         DistNumber: serial.distNumber,
//                                         SerialNo: serial.distNumber,
//                                         Quantity: serial.quantity,
//                                         WhsCode: serial.whsCode,
//                                         AgingDays: serial.agingDays,
//                                         SysNumber: serial.sysNumber,
//                                         BinEntry: serial.binEntry,
//                                         InDate: serial.inDate
//                                     }))
//                                 };
//                             })
//                         );

//                         // Step 7: Close modal
//                         setShowSerialModal(false);

//                     } catch (error) {
//                         console.error("Serial allocation error:", error);

//                         setSerialError(
//                             error.response?.data?.message ||
//                             "Failed to confirm serial allocation."
//                         );
//                     }
//                 };

//                 // const handleUpdateSerials = () => {
//                 //     // Match the VB.NET BtnAdd validation: each serial-managed
//                 //     // document line must have its complete required quantity allocated.
//                 //     for (let headerIndex = 0; headerIndex < serialHeaderRows.length; headerIndex += 1) {
//                 //         const header = serialHeaderRows[headerIndex];
//                 //         const required = Number(header.Quantity ?? header.quantity ?? 0) || 0;
//                 //         const allocated = (serialDraftMap[headerIndex] ?? [])
//                 //             .filter((serial) => serial.selected)
//                 //             .reduce((sum, serial) => sum + (Number(serial.quantity) || 0), 0);

//                 //         if (allocated > required + 0.000001) {
//                 //             setSerialSelectedIdx(headerIndex);
//                 //             setSerialError(
//                 //                 `Allocated quantity (${allocated.toFixed(2)}) exceeds required quantity (${required.toFixed(2)}) for ${header.ItemCode ?? "the selected item"}.`
//                 //             );
//                 //             return;
//                 //         }

//                 //         if (Math.abs(required - allocated) > 0.000001) {
//                 //             setSerialSelectedIdx(headerIndex);
//                 //             setSerialError(
//                 //                 `Please allocate the required quantity for ${header.ItemCode ?? "the selected item"}. Required: ${required.toFixed(2)}, Allocated: ${allocated.toFixed(2)}.`
//                 //             );
//                 //             return;
//                 //         }
//                 //     }

//                 //     setSelectedItems((previous) =>
//                 //         previous.map((row, sourceIndex) => {
//                 //             const headerIndexes = serialHeaderRows
//                 //                 .map((header, index) => ({ header, index }))
//                 //                 .filter(({ header }) => Number(header.__sourceRowIndex) === sourceIndex);

//                 //             if (headerIndexes.length === 0) return row;

//                 //             const selectedSerials = headerIndexes.flatMap(({ index }) =>
//                 //                 (serialDraftMap[index] ?? []).filter((serial) => serial.selected)
//                 //             );

//                 //             return {
//                 //                 ...row,
//                 //                 SerialNo: selectedSerials.map((serial) => serial.serialNo).join(", "),
//                 //                 serials: selectedSerials,
//                 //                 SelectedSerials: selectedSerials.map((serial) => ({
//                 //                     DistNumber: serial.serialNo,
//                 //                     SerialNo: serial.serialNo,
//                 //                     Quantity: serial.quantity,
//                 //                     WhsCode: serial.warehouse,
//                 //                     AgingDays: serial.agingDays,
//                 //                     SysNumber: serial.SysNumber ?? null,
//                 //                     BinEntry: serial.BinEntry ?? null,
//                 //                     InDate: serial.InDate ?? null,
//                 //                 })),
//                 //             };
//                 //         })
//                 //     );
//                 //     setShowSerialModal(false);
//                 // };

//                 return (
//                     <div
//                         className="si-modal-backdrop"
//                         role="presentation"
//                         onMouseDown={(event) => {
//                             if (event.target === event.currentTarget) setShowSerialModal(false);
//                         }}
//                     >
//                         <section
//                             className="si-details-modal si-serial-modal"
//                             role="dialog"
//                             aria-modal="true"
//                             aria-labelledby="si-serial-title"
//                         >
//                             <div className="si-modal-header">
//                                 <div>
//                                     <span className="si-modal-eyebrow">INVENTORY SERIALS</span>
//                                     <h2 id="si-serial-title">Serial No Allocation</h2>
//                                     <p>Select an item from the grid and allocate serial numbers.</p>
//                                 </div>
//                                 <button
//                                     type="button"
//                                     className="si-modal-close"
//                                     onClick={() => setShowSerialModal(false)}
//                                     aria-label="Close serial allocation"
//                                 >
//                                     ×
//                                 </button>
//                             </div>

//                             <div className="si-serial-body">
//                                 <div className="si-serial-find-row">
//                                     <label htmlFor="si-serial-find">Find</label>
//                                     <input
//                                         id="si-serial-find"
//                                         type="text"
//                                         value={serialFindQuery}
//                                         onChange={(e) => setSerialFindQuery(e.target.value)}
//                                         placeholder="Search by Item Code, Item Name, or Warehouse..."
//                                     />
//                                 </div>

//                                 {serialError && (
//                                     <div className="si-error-message" role="alert">
//                                         {serialError}
//                                     </div>
//                                 )}

//                                 {serialHeaderLoading && (
//                                     <div className="si-no-results">Loading serial allocation header details...</div>
//                                 )}

//                                 <div className="si-serial-table-wrap">
//                                     <table className="si-items-table si-invoice-list-table">
//                                         <thead>
//                                             <tr>
//                                                 <th>Item Code</th>
//                                                 <th>Item Name</th>
//                                                 <th>Warehouse</th>
//                                                 <th>Quantity</th>
//                                             </tr>
//                                         </thead>
//                                         <tbody>
//                                             {filteredRows.length === 0 ? (
//                                                 <tr>
//                                                     <td colSpan={4} className="si-items-empty-row">No matching items.</td>
//                                                 </tr>
//                                             ) : filteredRows.map(({ item, idx }) => (
//                                                 <tr
//                                                     key={`${item.ItemCode ?? item.code ?? "item"}-${idx}`}
//                                                     className={serialSelectedIdx === idx ? "si-invoice-row-selected" : ""}
//                                                     onClick={() => {
//                                                         setSerialSelectedIdx(idx);
//                                                         setSerialLoadInput("");
//                                                         setSerialSearchSuggestions([]);
//                                                         setSerialError("");
//                                                         void loadSerialDetailsForHeader(item, idx);
//                                                     }}
//                                                 >
//                                                     <td>{item.ItemCode ?? item.itemCode ?? item.code ?? "—"}</td>
//                                                     <td>{item.ItemName ?? item.itemName ?? item.Description ?? item.description ?? "—"}</td>
//                                                     <td>{item.WhsCode ?? item.whsCode ?? item.Warehouse ?? item.warehouse ?? "—"}</td>
//                                                     <td>{Number(item.Quantity ?? item.quantity ?? 0).toFixed(2)}</td>
//                                                 </tr>
//                                             ))}
//                                         </tbody>
//                                     </table>
//                                 </div>

//                                 <div className="si-serial-load-bar">
//                                     <div className="si-serial-load-group" style={{ position: "relative" }}>
//                                         <button
//                                             type="button"
//                                             className="si-grid-btn"
//                                             onClick={() => void handleLoadSerial()}
//                                             disabled={serialScanLoading || serialDetailLoading || !activeEntry}
//                                         >
//                                             {serialScanLoading ? "Validating..." : "Load"}
//                                         </button>
//                                         <input
//                                             type="text"
//                                             value={serialLoadInput}
//                                             onChange={(e) => setSerialLoadInput(e.target.value)}
//                                             onKeyDown={(e) => {
//                                                 if (e.key === "Enter") {
//                                                     e.preventDefault();
//                                                     handleLoadSerial();
//                                                 }
//                                             }}
//                                             placeholder="Search or scan serial no..."
//                                         />
//                                         {(serialSearchLoading || serialSearchSuggestions.length > 0) && (
//                                             <div
//                                                 className="si-serial-search-suggestions"
//                                                 style={{
//                                                     position: "absolute",
//                                                     zIndex: 30,
//                                                     top: "100%",
//                                                     left: 0,
//                                                     right: 0,
//                                                     maxHeight: 190,
//                                                     overflowY: "auto",
//                                                     background: "#fff",
//                                                     border: "1px solid #d9e0ea",
//                                                     borderRadius: 8,
//                                                     boxShadow: "0 8px 22px rgba(15,23,42,.12)",
//                                                 }}
//                                             >
//                                                 {serialSearchLoading && (
//                                                     <div style={{ padding: "9px 12px", fontSize: 12 }}>
//                                                         Searching serial numbers...
//                                                     </div>
//                                                 )}
//                                                 {serialSearchSuggestions.map((serial: any, suggestionIndex: number) => (
//                                                     <button
//                                                         key={`${serial.serialNo}-${suggestionIndex}`}
//                                                         type="button"
//                                                         onClick={() => handleSelectSerialSuggestion(serial)}
//                                                         style={{
//                                                             display: "block",
//                                                             width: "100%",
//                                                             border: 0,
//                                                             borderBottom: "1px solid #edf0f5",
//                                                             background: "#fff",
//                                                             textAlign: "left",
//                                                             padding: "9px 12px",
//                                                             cursor: "pointer",
//                                                         }}
//                                                     >
//                                                         <strong>{serial.serialNo}</strong>
//                                                         <span style={{ marginLeft: 10, color: "#64748b", fontSize: 12 }}>
//                                                             {serial.warehouse}
//                                                         </span>
//                                                     </button>
//                                                 ))}
//                                             </div>
//                                         )}
//                                     </div>
//                                     <div className="si-serial-req-box">
//                                         <span>Required Quantity</span>
//                                         <input type="text" readOnly value={requiredQty.toFixed(2)} />
//                                     </div>
//                                 </div>

//                                 <div className="si-serial-table-wrap">
//                                     <table className="si-items-table si-invoice-list-table">
//                                         <thead>
//                                             <tr>
//                                                 <th>Delete</th>
//                                                 <th>Select</th>
//                                                 <th>Serial No</th>
//                                                 <th>Quantity</th>
//                                                 <th>Warehouse</th>
//                                                 <th>Aging Days</th>
//                                             </tr>
//                                         </thead>
//                                         <tbody>
//                                             {serialDetailLoading ? (
//                                                 <tr>
//                                                     <td colSpan={6} className="si-items-empty-row">
//                                                         Loading serial details...
//                                                     </td>
//                                                 </tr>
//                                             ) : currentSerials.length === 0 ? (
//                                                 <tr>
//                                                     <td colSpan={6} className="si-items-empty-row">
//                                                         No serial details returned for this item.
//                                                     </td>
//                                                 </tr>
//                                             ) : currentSerials.map((s, sIdx) => (
//                                                 <tr key={`${s.serialNo}-${sIdx}`}>
//                                                     <td>
//                                                         <button
//                                                             type="button"
//                                                             className="si-added-payment-remove"
//                                                             onClick={() =>
//                                                                 setSerialDraftMap((prev) => ({
//                                                                     ...prev,
//                                                                     [serialSelectedIdx]: (prev[serialSelectedIdx] ?? []).filter((_, i) => i !== sIdx),
//                                                                 }))
//                                                             }
//                                                             aria-label="Delete serial"
//                                                         >
//                                                             ×
//                                                         </button>
//                                                     </td>
//                                                     <td>
//                                                         <input
//                                                             type="checkbox"
//                                                             className="si-grid-checkbox"
//                                                             checked={s.selected}
//                                                             onChange={(e) =>
//                                                                 setSerialDraftMap((prev) => ({
//                                                                     ...prev,
//                                                                     [serialSelectedIdx]: (prev[serialSelectedIdx] ?? []).map((row, i) =>
//                                                                         i === sIdx ? { ...row, selected: e.target.checked } : row
//                                                                     ),
//                                                                 }))
//                                                             }
//                                                         />
//                                                     </td>
//                                                     <td><strong>{s.serialNo}</strong></td>
//                                                     <td>{s.quantity.toFixed(2)}</td>
//                                                     <td>{s.warehouse}</td>
//                                                     <td>{s.agingDays}</td>
//                                                 </tr>
//                                             ))}
//                                         </tbody>
//                                     </table>
//                                 </div>

//                                 <div className="si-serial-summary-row">
//                                     <div>
//                                         <span>Allocated</span>
//                                         <input type="text" readOnly value={allocatedQty.toFixed(2)} />
//                                     </div>
//                                     <div>
//                                         <span>Balance</span>
//                                         <input type="text" readOnly value={balanceQty.toFixed(2)} />
//                                     </div>
//                                 </div>
//                             </div>

//                             <div className="si-modal-footer si-invoice-list-footer">
//                                 <button
//                                     type="button"
//                                     className="si-secondary-btn si-modal-cancel"
//                                     onClick={() => setShowSerialModal(false)}
//                                 >
//                                     CANCEL
//                                 </button>
//                                 <button
//                                     type="button"
//                                     className="si-modal-done"
//                                     onClick={handleUpdateSerials}
//                                 >
//                                     UPDATE
//                                 </button>
//                             </div>
//                         </section>
//                     </div>
//                 );
//             })()}

//             {/* PAYMENT MODAL */}
//             {showPaymentModal && (
//                 <div
//                     className="si-modal-backdrop"
//                     role="presentation"
//                     onMouseDown={(event) => {
//                         if (event.target === event.currentTarget) {
//                             setShowPaymentModal(false);
//                         }
//                     }}
//                 >
//                     <section
//                         className="si-details-modal si-payment-modal"
//                         role="dialog"
//                         aria-modal="true"
//                         aria-labelledby="si-payment-title"
//                     >
//                         <div className="si-modal-header">
//                             <div>
//                                 <span className="si-modal-eyebrow">
//                                     INVOICE PAYMENT
//                                 </span>
//                                 <h2 id="si-payment-title">Payment &amp; Billing Details</h2>
//                                 <p>
//                                     {customerDetails?.CardName || customerCode || "Select a customer"} · Grand Total ₹{(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
//                                 </p>
//                             </div>

//                             <button
//                                 type="button"
//                                 className="si-modal-close"
//                                 onClick={() => setShowPaymentModal(false)}
//                                 aria-label="Close payment details"
//                             >
//                                 ×
//                             </button>
//                         </div>

//                         <div className="si-payment-modal-body">
//                             <div className="si-field">
//                                 <label htmlFor="si-payment-method">
//                                     Payment Mode
//                                 </label>
//                                 <select
//                                     id="si-payment-method"
//                                     value={paymentMethod}
//                                     onChange={(event) =>
//                                         setPaymentMethod(event.target.value)
//                                     }
//                                 >
//                                     <option value="Cash">Cash (F1)</option>
//                                     <option value="Cheque">Cheque (F2)</option>
//                                     <option value="Card">Card (F3)</option>
//                                     <option value="Bank Transfer">Bank Transfer (F4)</option>
//                                     <option value="UPI">UPI (F5)</option>
//                                 </select>
//                             </div>

//                             <div className="si-field">
//                                 <label htmlFor="si-payment-entry-amount">
//                                     Amount (₹) <span className="si-required">*</span>
//                                 </label>
//                                 <input
//                                     id="si-payment-entry-amount"
//                                     type="number"
//                                     min="0.01"
//                                     step="0.01"
//                                     value={paymentEntryAmount}
//                                     onChange={(event) => setPaymentEntryAmount(event.target.value)}
//                                     placeholder={(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
//                                 />
//                             </div>

//                             {paymentMethod === "Cash" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-cash-given">Cash Given (₹)</label>
//                                         <input
//                                             id="si-cash-given"
//                                             type="number"
//                                             min="0"
//                                             step="0.01"
//                                             value={cashGiven}
//                                             onChange={(e) => setCashGiven(e.target.value)}
//                                             placeholder="0.00"
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-cash-change">Change to Give (₹)</label>
//                                         <input
//                                             id="si-cash-change"
//                                             type="text"
//                                             disabled
//                                             className="si-readonly-input"
//                                             value={(() => {
//                                                 const given = Number(cashGiven) || 0;
//                                                 const due = Number(paymentEntryAmount) || (Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal) || 0;
//                                                 return given > due ? (given - due).toFixed(2) : "0.00";
//                                             })()}
//                                         />
//                                     </div>
//                                 </>
//                             )}

//                             {paymentMethod === "Cheque" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-cheque-date">Cheque Date</label>
//                                         <input
//                                             id="si-cheque-date"
//                                             type="date"
//                                             value={chequeDate}
//                                             onChange={(e) => setChequeDate(e.target.value)}
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-cheque-no">Cheque No</label>
//                                         <input
//                                             id="si-cheque-no"
//                                             type="text"
//                                             value={chequeNo}
//                                             onChange={(e) => setChequeNo(e.target.value)}
//                                             placeholder="Cheque number"
//                                         />
//                                     </div>
//                                     <div className="si-field si-payment-notes-full">
//                                         <label htmlFor="si-cheque-bank">Bank Name</label>
//                                         <select
//                                             id="si-cheque-bank"
//                                             value={chequeBankName}
//                                             onChange={(e) => setChequeBankName(e.target.value)}
//                                         >
//                                             <option value="">Select Bank</option>
//                                             {bankOption.map((bank: any, index: number) => {
//                                                 const val = String(bank.Code ?? bank.code ?? bank.BankCode ?? bank.bankCode ?? bank.Name ?? bank.name ?? bank ?? "");
//                                                 const lbl = String(bank.Name ?? bank.name ?? bank.BankName ?? bank.bankName ?? val);
//                                                 return (
//                                                     <option key={`${val}-${index}`} value={val}>
//                                                         {lbl}
//                                                     </option>
//                                                 );
//                                             })}
//                                         </select>
//                                     </div>
//                                 </>
//                             )}

//                             {paymentMethod === "Card" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-card-expiry">Expiry Date</label>
//                                         <input
//                                             id="si-card-expiry"
//                                             type="text"
//                                             value={cardExpiryDate}
//                                             onChange={(e) => setCardExpiryDate(e.target.value)}
//                                             placeholder="MM/YY"
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-card-no">Card No</label>
//                                         <input
//                                             id="si-card-no"
//                                             type="text"
//                                             value={cardNo}
//                                             onChange={(e) => setCardNo(e.target.value)}
//                                             placeholder="Last 4 digits or card no"
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-card-name">Card Name</label>
//                                         <select
//                                             id="si-card-name"
//                                             value={cardName}
//                                             onChange={(e) => setCardName(e.target.value)}
//                                         >
//                                             <option value="">Select Card</option>
//                                             <option value="Visa">Visa</option>
//                                             <option value="Mastercard">Mastercard</option>
//                                             <option value="RuPay">RuPay</option>
//                                             <option value="Amex">Amex</option>
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-voucher-no">Voucher No</label>
//                                         <input
//                                             id="si-voucher-no"
//                                             type="text"
//                                             value={voucherNo}
//                                             onChange={(e) => setVoucherNo(e.target.value)}
//                                             placeholder="Voucher number"
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-card-machine">Machine</label>
//                                         <select
//                                             id="si-card-machine"
//                                             value={cardMachine}
//                                             onChange={(e) => setCardMachine(e.target.value)}
//                                         >
//                                             <option value="">Select Machine</option>
//                                             <option value="Pine Labs">Pine Labs</option>
//                                             <option value="Paytm POS">Paytm POS</option>
//                                             <option value="HDFC POS">HDFC POS</option>
//                                             <option value="ICICI POS">ICICI POS</option>
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-pymt-type">PymtType</label>
//                                         <select
//                                             id="si-pymt-type"
//                                             value={pymtType}
//                                             onChange={(e) => setPymtType(e.target.value)}
//                                         >
//                                             <option value="">Select Type</option>
//                                             <option value="Credit">Credit</option>
//                                             <option value="Debit">Debit</option>
//                                             <option value="EMI">EMI</option>
//                                         </select>
//                                     </div>
//                                 </>
//                             )}

//                             {paymentMethod === "Bank Transfer" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-transfer-date">Transfer Date</label>
//                                         <input
//                                             id="si-transfer-date"
//                                             type="date"
//                                             value={transferDate}
//                                             onChange={(e) => setTransferDate(e.target.value)}
//                                         />
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-gl-account">GL Account</label>
//                                         <input
//                                             id="si-gl-account"
//                                             type="text"
//                                             value={glAccount}
//                                             onChange={(e) => setGlAccount(e.target.value)}
//                                             placeholder="GL Account"
//                                         />
//                                     </div>
//                                     <div className="si-field si-payment-notes-full">
//                                         <label htmlFor="si-transfer-ref">Reference</label>
//                                         <input
//                                             id="si-transfer-ref"
//                                             type="text"
//                                             value={transferReference}
//                                             onChange={(e) => setTransferReference(e.target.value)}
//                                             placeholder="UTR / Reference number"
//                                         />
//                                     </div>
//                                 </>
//                             )}

//                             {paymentMethod === "UPI" && (
//                                 <>
//                                     <div className="si-field">
//                                         <label htmlFor="si-upi-bank">Bank Name</label>
//                                         <select
//                                             id="si-upi-bank"
//                                             value={upiBankName}
//                                             onChange={(e) => setUpiBankName(e.target.value)}
//                                         >
//                                             <option value="">Select Bank</option>
//                                             <option value="HDFC Bank">HDFC Bank</option>
//                                             <option value="ICICI Bank">ICICI Bank</option>
//                                             <option value="State Bank of India">State Bank of India</option>
//                                             <option value="Axis Bank">Axis Bank</option>
//                                             <option value="Federal Bank">Federal Bank</option>
//                                         </select>
//                                     </div>
//                                     <div className="si-field">
//                                         <label htmlFor="si-upi-trans-id">Trans Id</label>
//                                         <input
//                                             id="si-upi-trans-id"
//                                             type="text"
//                                             value={upiTransId}
//                                             onChange={(e) => setUpiTransId(e.target.value)}
//                                             placeholder="UPI Transaction ID"
//                                         />
//                                     </div>
//                                     <div className="si-field si-payment-notes-full">
//                                         <label htmlFor="si-upi-machine">Machine</label>
//                                         <select
//                                             id="si-upi-machine"
//                                             value={upiMachine}
//                                             onChange={(e) => setUpiMachine(e.target.value)}
//                                         >
//                                             <option value="">Select Machine</option>
//                                             <option value="Pine Labs">Pine Labs</option>
//                                             <option value="Paytm QR">Paytm QR</option>
//                                             <option value="PhonePe QR">PhonePe QR</option>
//                                             <option value="GPay QR">GPay QR</option>
//                                         </select>
//                                     </div>
//                                 </>
//                             )}

//                             {paymentError && (
//                                 <div className="si-payment-notes-full si-field-hint" role="alert" style={{ color: "#b42318", fontWeight: 600 }}>
//                                     {paymentError}
//                                 </div>
//                             )}

//                             <div className="si-payment-notes-full">
//                                 <button
//                                     id="si-add-payment-btn"
//                                     type="button"
//                                     className="si-payment-trigger-btn"
//                                     onClick={() => {
//                                         const grandTotal = (Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal) || 0;
//                                         const paidSoFar = addedPayments.reduce((s, p) => s + p.amount, 0);
//                                         const remaining = Math.max(0, grandTotal - paidSoFar);
//                                         const payAmt = Number(paymentEntryAmount) || remaining;

//                                         if (!Number.isFinite(payAmt) || payAmt <= 0) {
//                                             setPaymentError("Enter a payment amount greater than 0.");
//                                             return;
//                                         }
//                                         if (payAmt > remaining + 0.01) {
//                                             setPaymentError(`Payment amount cannot exceed remaining balance (₹${remaining.toFixed(2)}).`);
//                                             return;
//                                         }
//                                         if (paymentMethod === "Cash" && cashGiven !== "" && Number(cashGiven) < payAmt) {
//                                             setPaymentError("Cash given cannot be less than the payment amount.");
//                                             return;
//                                         }

//                                         setPaymentError("");

//                                         let summary = "";
//                                         if (paymentMethod === "Cash") {
//                                             const given = Number(cashGiven) || payAmt;
//                                             const chg = Math.max(0, given - payAmt);
//                                             summary = `Given: ₹${given.toFixed(2)} · Change: ₹${chg.toFixed(2)}`;
//                                         } else if (paymentMethod === "Cheque") {
//                                             summary = [chequeBankName, chequeNo && `No: ${chequeNo}`, chequeDate].filter(Boolean).join(" · ");
//                                         } else if (paymentMethod === "Card") {
//                                             summary = [cardName, cardNo && `****${cardNo.slice(-4)}`, pymtType, cardMachine, voucherNo && `Vch: ${voucherNo}`].filter(Boolean).join(" · ");
//                                         } else if (paymentMethod === "Bank Transfer") {
//                                             summary = [glAccount && `GL: ${glAccount}`, transferReference && `Ref: ${transferReference}`, transferDate].filter(Boolean).join(" · ");
//                                         } else if (paymentMethod === "UPI") {
//                                             summary = [upiBankName, upiTransId && `Txn: ${upiTransId}`, upiMachine].filter(Boolean).join(" · ");
//                                         }

//                                         setAddedPayments((prev) => [
//                                             ...prev,
//                                             {
//                                                 id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
//                                                 mode: paymentMethod,
//                                                 amount: payAmt,
//                                                 summary: summary || paymentMethod,
//                                                 paymentDetails: {
//                                                     Type: paymentMethod,
//                                                     Amount: payAmt,
//                                                     Date: paymentMethod === "Cheque" ? chequeDate :
//                                                         paymentMethod === "Bank Transfer" ? transferDate : currentDate,
//                                                     ChequeNo: paymentMethod === "Cheque" ? chequeNo : "",
//                                                     Bank: paymentMethod === "Cheque" ? chequeBankName :
//                                                         paymentMethod === "UPI" ? upiBankName : "",
//                                                     GLAcct: paymentMethod === "Bank Transfer" ? glAccount : "",
//                                                     Ref: paymentMethod === "Bank Transfer" ? transferReference :
//                                                         paymentMethod === "UPI" ? upiTransId : "",
//                                                     CardNo: paymentMethod === "Card" ? cardNo : "",
//                                                     VoucherNo: paymentMethod === "Card" ? voucherNo : "",
//                                                     CardType: paymentMethod === "Card" ? pymtType : "",
//                                                     Mach: paymentMethod === "Card" ? cardMachine :
//                                                         paymentMethod === "UPI" ? upiMachine : "",
//                                                     PayType: paymentMethod,
//                                                 },
//                                             },
//                                         ]);
//                                         setPaymentEntryAmount("");
//                                     }}
//                                 >
//                                     + Add Payment <kbd className="si-kbd">Enter</kbd>
//                                 </button>
//                             </div>

//                             {addedPayments.length > 0 && (
//                                 <div className="si-payment-notes-full si-added-payments-list">
//                                     <div className="si-added-payments-heading">
//                                         <span>Added Payments ({addedPayments.length})</span>
//                                         <strong>Total: ₹{addedPayments.reduce((s, p) => s + p.amount, 0).toFixed(2)}</strong>
//                                     </div>
//                                     {addedPayments.map((p) => (
//                                         <div key={p.id} className="si-added-payment-row">
//                                             <div className="si-added-payment-info">
//                                                 <strong>{p.mode}</strong>
//                                                 <span>{p.summary}</span>
//                                             </div>
//                                             <div className="si-added-payment-right">
//                                                 <strong>₹{p.amount.toFixed(2)}</strong>
//                                                 <button
//                                                     type="button"
//                                                     className="si-added-payment-remove"
//                                                     onClick={() => setAddedPayments((prev) => prev.filter((item) => item.id !== p.id))}
//                                                     aria-label={`Remove ${p.mode} payment`}
//                                                 >
//                                                     ×
//                                                 </button>
//                                             </div>
//                                         </div>
//                                     ))}
//                                 </div>
//                             )}
//                         </div>

//                         <div className="si-modal-footer">
//                             <button
//                                 type="button"
//                                 className="si-modal-done"
//                                 onClick={() => setShowPaymentModal(false)}
//                             >
//                                 Done
//                             </button>
//                         </div>
//                     </section>
//                 </div>
//             )}

//             {/* CUSTOMER DETAILS MODAL */}
//             {showCustomerDetails && customerDetails && (
//                 <div
//                     className="si-modal-backdrop"
//                     role="presentation"
//                     onMouseDown={(event) => {
//                         if (event.target === event.currentTarget) {
//                             setShowCustomerDetails(false);
//                         }
//                     }}
//                 >
//                     <section
//                         className="si-details-modal"
//                         role="dialog"
//                         aria-modal="true"
//                         aria-labelledby="si-details-title"
//                     >
//                         <div className="si-modal-header">
//                             <div>
//                                 <span className="si-modal-eyebrow">
//                                     CUSTOMER INFORMATION
//                                 </span>
//                                 <h2 id="si-details-title">Customer Details</h2>
//                                 <p>
//                                     {customerDetails.CardName || customerCode} ·{" "}
//                                     {customerCode}
//                                 </p>
//                             </div>

//                             <button
//                                 type="button"
//                                 className="si-modal-close"
//                                 onClick={() => setShowCustomerDetails(false)}
//                                 aria-label="Close customer details"
//                             >
//                                 ×
//                             </button>
//                         </div>

//                         <div className="si-details-grid">
//                             {[
//                                 ["Customer Code", customerDetails.CardCode],
//                                 ["Customer Name", customerDetails.CardName],
//                                 ["Mobile Number", customerDetails.County],
//                                 ["Street", customerDetails.Street],
//                                 ["Block", customerDetails.Block],
//                                 ["Postal Code", customerDetails.ZipCode],
//                                 ["PAN Number", customerDetails.PANNo],
//                                 ["GSTIN", customerDetails.GSTinNo],
//                                 ["GST Type", getOptionName(selectedGSTType, gstTypes) || customerDetails.GSTType],
//                                 ["Place of Supply", getOptionName(selectedPlaceOfSupply, placeOfSupplyOptions) || customerDetails.PlaceSupply],
//                                 ["City", customerDetails.City],
//                                 ["State", customerDetails.State],
//                                 ["Country", customerDetails.Country],
//                                 [
//                                     "Outstanding Balance",
//                                     Number(customerDetails.Balance ?? 0).toFixed(2),
//                                 ],
//                             ].map(([label, value]) => (
//                                 <div className="si-detail-item" key={label}>
//                                     <span>{label}</span>
//                                     <strong>{value || "Not available"}</strong>
//                                 </div>
//                             ))}
//                         </div>

//                         <div className="si-modal-footer">
//                             <button
//                                 type="button"
//                                 className="si-modal-done"
//                                 onClick={() => setShowCustomerDetails(false)}
//                             >
//                                 Close
//                             </button>
//                         </div>
//                     </section>
//                 </div>
//             )}

//             <style jsx>{`
//                 .si-page {
//                     --si-bg: var(--background, #f7f8f6);
//                     --si-card: var(--surface, #ffffff);
//                     --si-text: var(--foreground, #252c29);
//                     --si-muted: var(--muted-dark, var(--muted, #66716b));
//                     --si-border: var(--line-strong, var(--line, #e4e9e5));
//                     --si-input: var(--line-strong, #e4e9e5);
//                     --si-primary: var(--green, #286348);
//                     --si-primary-foreground: #ffffff;
//                     --si-primary-dark: var(--green-dark, #204f3a);
//                     --si-primary-soft: var(--green-soft, #eaf4ee);
//                     --si-muted-surface: color-mix(in srgb, var(--si-bg) 75%, var(--si-card));
//                     --si-popover: var(--surface, #ffffff);
//                     --si-popover-text: var(--foreground, #252c29);
//                     --si-ring: var(--green, #286348);

//                     width: 100%;
//                     margin: 0;
//                     min-height: 100%;
//                     padding: 4px;
//                     background: var(--si-bg);
//                     color: var(--si-text);
//                     box-sizing: border-box;
//                     font-family: inherit;
//                 }

//                 .si-page,
//                 .si-page * {
//                     box-sizing: border-box;
//                 }

//                 .si-form {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 18px;
//                 }

//                 /* SEPARATE CUSTOMER AND INVOICE PANELS */
//                 .si-main-panel {
//                     width: 100%;
//                     padding: 22px 24px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 13px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     box-shadow: 0 2px 9px color-mix(in srgb, var(--si-text) 5%, transparent);
//                 }

//                 .si-customer-panel,
//                 .si-invoice-panel {
//                     margin-bottom: 0;
//                 }

//                 .si-customer-grid {
//                     display: grid;
//                     grid-template-columns: repeat(3, minmax(0, 1fr));
//                     gap: 20px;
//                     align-items: end;
//                 }

//                 .si-invoice-grid {
//                     grid-template-columns: repeat(3, minmax(0, 1fr));
//                     align-items: start;
//                 }

//                 .si-item-search-panel {
//                     display: grid;
//                     grid-template-columns: minmax(145px, .8fr) minmax(280px, 2.2fr) minmax(210px, 1.1fr);
//                     gap: 14px;
//                     align-items: end;
//                     margin: 0 0 18px;
//                     padding: 15px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 9px;
//                     background: var(--si-muted-surface);
//                 }

//                 .si-item-search-field { display: flex; flex-direction: column; min-width: 0; position: relative; }
//                 .si-item-search-field label { margin-bottom: 7px; color: var(--si-text); font-size: 11px; font-weight: 650; }
//                 .si-item-search-field input, .si-item-search-field select {
//                     width: 100%; height: 39px; padding: 0 11px; border: 1px solid var(--si-input);
//                     border-radius: 6px; outline: none; background: var(--si-card); color: var(--si-text);
//                     font: inherit; font-size: 12px;
//                 }
//                 .si-item-search-field input:focus, .si-item-search-field select:focus { border-color: var(--si-ring); box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-ring) 14%, transparent); }
//                 .si-item-search-wrap { position: relative; }
//                 .si-item-search-wrap > svg { position: absolute; left: 11px; top: 11px; color: var(--si-muted); pointer-events: none; }
//                 .si-item-search-wrap input { padding-left: 36px; padding-right: 34px; }
//                 .si-item-clear { position: absolute; top: 6px; right: 8px; border: 0; background: transparent; color: var(--si-muted); font-size: 21px; cursor: pointer; }
//                 .si-item-dropdown { position: absolute; z-index: 60; top: calc(100% + 4px); left: 0; right: 0; max-height: 220px; overflow-y: auto; border: 1px solid var(--si-border); border-radius: 6px; background: var(--si-popover); box-shadow: 0 8px 18px rgba(0,0,0,.12); }
//                 .si-item-results { display: flex; flex-direction: column; }
//                 .si-item-result { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 34px; padding: 7px 11px; border: 0; border-bottom: 1px solid var(--si-border); background: transparent; color: var(--si-text); text-align: left; font: inherit; font-size: 12px; cursor: pointer; }
//                 .si-item-result:last-child { border-bottom: 0; }
//                 .si-item-result:hover:not(:disabled) { background: var(--si-muted-surface); }
//                 .si-item-result:disabled { opacity: .6; cursor: wait; }
//                 .si-item-result span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
//                 .si-item-result small { flex: 0 0 auto; margin-left: 8px; color: var(--si-muted); font-size: 10px; }
//                 .si-item-dropdown-message { padding: 11px 12px; color: var(--si-muted); font-size: 11px; }
//                 .si-items-grid-wrap { margin: 0 0 22px; border: 1px solid var(--si-border); border-radius: 9px; overflow: hidden; }
//                 .si-items-grid-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; background: var(--si-muted-surface); border-bottom: 1px solid var(--si-border); }
//                 .si-items-grid-heading > div { display: flex; align-items: center; gap: 10px; }
//                 .si-items-grid-heading strong { color: var(--si-text); font-size: 12px; }
//                 .si-items-grid-heading span { color: var(--si-muted); font-size: 10px; }
//                 .si-items-grid-hint { color: var(--si-muted); font-size: 10px; }
//                 .si-items-table-scroll { width: 100%; overflow-x: auto; }
//                 .si-items-table { width: 100%; border-collapse: collapse; min-width: 570px; }
//                 .si-items-table th { padding: 10px 13px; background: var(--si-card); color: var(--si-muted); font-size: 10px; font-weight: 700; text-align: left; white-space: nowrap; }
//                 .si-items-table td { padding: 12px 13px; border-top: 1px solid var(--si-border); color: var(--si-text); font-size: 11px; }
//                 .si-items-table .si-items-empty-row { padding: 24px 12px; color: var(--si-muted); text-align: center; }

//                 .si-items-dynamic-table { min-width: max-content; }
//                 .si-items-dynamic-table th,
//                 .si-items-dynamic-table td { white-space: nowrap; }
//                 .si-item-action-header,
//                 .si-item-action-cell { position: sticky; right: 0; z-index: 2; background: var(--si-card); }
//                 .si-item-action-header { z-index: 3; }
//                 .si-item-delete-btn {
//                     display: inline-flex; align-items: center; justify-content: center; gap: 5px;
//                     min-height: 29px; padding: 4px 8px; border: 1px solid #e7b8b8;
//                     border-radius: 5px; background: #fff7f7; color: #b42318;
//                     font: inherit; font-size: 10px; font-weight: 650; cursor: pointer;
//                 }
//                 .si-item-delete-btn:hover { background: #feecec; border-color: #d98d8d; }


//                 .si-field {
//                     display: flex;
//                     flex-direction: column;
//                     position: relative;
//                     min-width: 0;
//                 }

//                 .si-field label {
//                     margin-bottom: 9px;
//                     color: var(--si-text);
//                     font-size: 12px;
//                     font-weight: 650;
//                     line-height: 1.4;
//                 }

//                 .si-required {
//                     margin-left: 4px;
//                     color: var(--destructive, #d45b63);
//                 }

//                 .si-field input,
//                 .si-field select {
//                     display: block;
//                     width: 100%;
//                     height: 44px;
//                     padding: 0 13px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 7px;
//                     outline: none;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-family: inherit;
//                     font-size: 13px;
//                     transition: border-color .18s ease, box-shadow .18s ease;
//                 }

//                 .si-field input::placeholder {
//                     color: var(--si-muted);
//                     opacity: 1;
//                 }

//                 .si-field select option {
//                     background: var(--si-card);
//                     color: var(--si-text);
//                 }

//                 .si-field input:hover,
//                 .si-field select:hover {
//                     border-color: var(--si-primary);
//                 }

//                 .si-field input:focus,
//                 .si-field select:focus {
//                     border-color: var(--si-ring);
//                     box-shadow: 0 0 0 3px color-mix(in srgb, var(--si-ring) 17%, transparent);
//                 }

//                 .si-field input:focus-visible,
//                 .si-field select:focus-visible,
//                 .si-form-actions button:focus-visible,
//                 .si-dropdown-item:focus-visible,
//                 .si-clear-btn:focus-visible {
//                     outline: 2px solid var(--si-ring);
//                     outline-offset: 2px;
//                 }

//                 .si-field .si-readonly-input {
//                     border-color: var(--si-border);
//                     background: var(--si-muted-surface);
//                     color: var(--si-text);
//                     cursor: default;
//                 }

//                 .si-field .si-readonly-input:focus {
//                     border-color: var(--si-border);
//                     box-shadow: none;
//                 }

//                 .si-search-wrapper {
//                     position: relative;
//                     width: 100%;
//                 }

//                 .si-input-wrapper {
//                     position: relative;
//                     display: flex;
//                     align-items: center;
//                 }

//                 .si-input-wrapper input {
//                     padding-right: 36px;
//                     padding-left: 39px;
//                 }

//                 .si-search-icon {
//                     position: absolute;
//                     z-index: 1;
//                     left: 12px;
//                     color: var(--si-muted);
//                     pointer-events: none;
//                 }

//                 .si-clear-btn {
//                     position: absolute;
//                     top: 50%;
//                     right: 9px;
//                     padding: 3px;
//                     transform: translateY(-50%);
//                     border: 0;
//                     background: transparent;
//                     color: var(--si-muted);
//                     font-size: 21px;
//                     line-height: 1;
//                     cursor: pointer;
//                 }

//                 .si-clear-btn:hover {
//                     color: var(--si-primary);
//                 }

//                 /* BUTTON ALIGNED BESIDE CUSTOMER FIELDS */
//                 .si-customer-action-field {
//                     display: flex;
//                     align-items: flex-end;
//                     justify-content: flex-start;
//                     min-height: 44px;
//                 }

//                 .si-view-details-btn {
//                     display: inline-flex;
//                     align-items: center;
//                     justify-content: center;
//                     gap: 8px;
//                     min-height: 44px;
//                     padding: 0 15px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 7px;
//                     background: var(--si-card);
//                     color: var(--si-primary-dark);
//                     font-family: inherit;
//                     font-size: 12px;
//                     font-weight: 600;
//                     white-space: nowrap;
//                     cursor: pointer;
//                     transition: background-color .18s ease, border-color .18s ease;
//                 }

//                 .si-view-details-btn:hover {
//                     border-color: var(--si-primary);
//                     background: var(--si-primary-soft);
//                 }

//                 .si-field-hint {
//                     margin-top: 8px;
//                     color: var(--si-muted);
//                     font-size: 11px;
//                     line-height: 1.45;
//                 }

//                 /* CUSTOMER DROPDOWN */
//                 .si-dropdown {
//                     position: absolute;
//                     z-index: 50;
//                     top: calc(100% + 7px);
//                     right: 0;
//                     left: 0;
//                     max-height: 280px;
//                     overflow-y: auto;
//                     overflow-x: hidden;
//                     border: 1px solid var(--si-border);
//                     border-radius: 9px;
//                     background: var(--si-popover);
//                     color: var(--si-popover-text);
//                     box-shadow: 0 9px 26px color-mix(in srgb, var(--si-text) 15%, transparent);
//                 }

//                 .si-dropdown-heading {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     padding: 11px 14px;
//                     border-bottom: 1px solid var(--si-border);
//                     background: var(--si-muted-surface);
//                     color: var(--si-muted);
//                     font-size: 10px;
//                     font-weight: 700;
//                     letter-spacing: .6px;
//                     text-transform: uppercase;
//                 }

//                 .si-dropdown-heading span {
//                     padding: 3px 8px;
//                     border-radius: 10px;
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                 }

//                 .si-dropdown-item {
//                     display: flex;
//                     align-items: center;
//                     gap: 11px;
//                     width: 100%;
//                     padding: 12px 14px;
//                     border: 0;
//                     border-bottom: 1px solid var(--si-border);
//                     background: var(--si-popover);
//                     color: var(--si-popover-text);
//                     text-align: left;
//                     cursor: pointer;
//                     font-family: inherit;
//                     transition: background-color .15s ease;
//                 }

//                 .si-dropdown-item:last-child {
//                     border-bottom: 0;
//                 }

//                 .si-dropdown-item:hover,
//                 .si-dropdown-active {
//                     background: var(--si-primary-soft);
//                 }

//                 .si-customer-avatar {
//                     display: flex;
//                     flex: 0 0 34px;
//                     align-items: center;
//                     justify-content: center;
//                     width: 34px;
//                     height: 34px;
//                     border-radius: 8px;
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary);
//                     font-size: 13px;
//                     font-weight: 700;
//                 }

//                 .si-dropdown-details {
//                     display: flex;
//                     flex: 1;
//                     flex-direction: column;
//                     gap: 4px;
//                     min-width: 0;
//                 }

//                 .si-dropdown-details strong {
//                     color: var(--si-popover-text);
//                     font-size: 12px;
//                     font-weight: 700;
//                 }

//                 .si-dropdown-details span {
//                     color: var(--si-muted);
//                     font-size: 11px;
//                 }

//                 .si-dropdown-item > svg {
//                     flex-shrink: 0;
//                     color: var(--si-muted);
//                 }

//                 .si-no-results {
//                     display: flex;
//                     flex-direction: column;
//                     align-items: center;
//                     gap: 7px;
//                     padding: 24px 12px;
//                     text-align: center;
//                     background: var(--si-popover);
//                 }

//                 .si-no-results-icon {
//                     color: var(--si-muted);
//                     font-size: 25px;
//                 }

//                 .si-no-results strong {
//                     color: var(--si-popover-text);
//                     font-size: 12px;
//                 }

//                 .si-no-results span {
//                     color: var(--si-muted);
//                     font-size: 11px;
//                 }

//                 /* DIVIDER AND INVOICE HEADING */
//                 .si-panel-divider {
//                     width: 100%;
//                     height: 1px;
//                     margin: 27px 0 23px;
//                     background: var(--si-border);
//                 }

//                 .si-section-heading {
//                     display: flex;
//                     align-items: center;
//                     gap: 13px;
//                     padding-bottom: 19px;
//                     margin-bottom: 21px;
//                     border-bottom: 1px solid var(--si-border);
//                 }

//                 .si-section-icon {
//                     display: flex;
//                     flex: 0 0 42px;
//                     align-items: center;
//                     justify-content: center;
//                     width: 42px;
//                     height: 42px;
//                     border-radius: 9px;
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary);
//                 }

//                 .si-section-heading h2 {
//                     margin: 0;
//                     color: var(--si-text);
//                     font-size: 16px;
//                     font-weight: 700;
//                     line-height: 1.35;
//                 }

//                 .si-section-heading p {
//                     margin: 5px 0 0;
//                     color: var(--si-muted);
//                     font-size: 12px;
//                     line-height: 1.45;
//                 }

//                 .si-notes-field {
//                     grid-column: 1 / 2;
//                 }

//                 /* FORM ACTIONS */
//                 .si-form-actions {
//                     display: flex;
//                     justify-content: flex-end;
//                     gap: 10px;
//                     padding: 2px 0 8px;
//                 }

//                 .si-form-actions button {
//                     min-width: 120px;
//                     height: 41px;
//                     padding: 0 18px;
//                     border-radius: 7px;
//                     font-family: inherit;
//                     font-size: 13px;
//                     font-weight: 650;
//                     cursor: pointer;
//                     transition: background-color .18s ease, border-color .18s ease, color .18s ease;
//                 }

//                 .si-secondary-btn {
//                     border: 1px solid var(--si-border);
//                     background: var(--si-card);
//                     color: var(--si-text);
//                 }

//                 .si-secondary-btn:hover {
//                     border-color: var(--si-primary);
//                     background: var(--si-muted-surface);
//                 }

//                 .si-primary-btn {
//                     border: 1px solid var(--si-primary);
//                     background: var(--si-primary);
//                     color: var(--si-primary-foreground);
//                     box-shadow: 0 2px 5px color-mix(in srgb, var(--si-primary) 20%, transparent);
//                 }

//                 .si-primary-btn:hover:not(:disabled) {
//                     border-color: var(--si-primary-dark);
//                     background: var(--si-primary-dark);
//                 }

//                 .si-primary-btn:disabled {
//                     border-color: var(--si-border);
//                     background: var(--si-muted-surface);
//                     color: var(--si-muted);
//                     cursor: not-allowed;
//                     box-shadow: none;
//                 }

//                 /* CUSTOMER DETAILS MODAL */
//                 .si-modal-backdrop {
//                     position: fixed;
//                     inset: 0;
//                     z-index: 1000;
//                     display: flex;
//                     align-items: center;
//                     justify-content: center;
//                     padding: 20px;
//                     background: rgba(15, 23, 18, .52);
//                 }

//                 .si-additional-actions {
//                     width: 100%;
//                     margin: 4px 0 0;
//                     padding: 13px 14px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 9px;
//                     background: var(--si-muted-surface);
//                 }

//                 .si-additional-actions-heading {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     gap: 10px;
//                     margin-bottom: 11px;
//                 }

//                 .si-additional-actions-heading > div {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 3px;
//                 }

//                 .si-additional-actions-heading strong {
//                     color: var(--si-text);
//                     font-size: 12px;
//                     font-weight: 750;
//                 }

//                 .si-additional-actions-heading span {
//                     color: var(--si-muted);
//                     font-size: 10px;
//                 }

//                 .si-additional-actions-grid {
//                     display: grid;
//                     grid-template-columns: repeat(5, minmax(0, 1fr));
//                     gap: 9px;
//                 }

//                 .si-additional-action-btn {
//                     display: flex;
//                     align-items: center;
//                     gap: 9px;
//                     min-width: 0;
//                     min-height: 56px;
//                     padding: 9px 10px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 7px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     text-align: left;
//                     font: inherit;
//                     cursor: pointer;
//                     transition: border-color .15s ease, background .15s ease, transform .15s ease;
//                 }

//                 .si-additional-action-btn:hover {
//                     border-color: var(--si-primary);
//                     background: var(--si-primary-soft);
//                     transform: translateY(-1px);
//                 }

//                 .si-additional-action-icon {
//                     display: inline-flex;
//                     align-items: center;
//                     justify-content: center;
//                     flex: 0 0 30px;
//                     width: 30px;
//                     height: 30px;
//                     border-radius: 7px;
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                     font-size: 16px;
//                     font-weight: 750;
//                 }

//                 .si-additional-action-btn > span:nth-child(2) {
//                     display: flex;
//                     flex: 1;
//                     flex-direction: column;
//                     gap: 3px;
//                     min-width: 0;
//                 }

//                 .si-additional-action-btn strong {
//                     overflow: hidden;
//                     color: var(--si-text);
//                     font-size: 11px;
//                     font-weight: 700;
//                     text-overflow: ellipsis;
//                     white-space: nowrap;
//                 }

//                 .si-additional-action-btn small {
//                     overflow: hidden;
//                     color: var(--si-muted);
//                     font-size: 9px;
//                     text-overflow: ellipsis;
//                     white-space: nowrap;
//                 }

//                 .si-additional-action-arrow {
//                     color: var(--si-muted);
//                     font-size: 12px;
//                 }

//                 .si-additional-modal {
//                     width: min(calc(100% - 28px), 500px);
//                     max-width: 500px !important;
//                 }

//                 .si-additional-modal-body {
//                     grid-template-columns: repeat(2, minmax(0, 1fr));
//                     max-height: min(58vh, 430px);
//                     overflow-y: auto;
//                 }

//                 .si-additional-modal-full {
//                     grid-column: 1 / -1;
//                 }

//                 .si-additional-modal-body textarea {
//                     width: 100%;
//                     min-height: 74px;
//                     padding: 8px 9px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 6px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font: inherit;
//                     font-size: 11px;
//                     resize: vertical;
//                 }

//                 .si-additional-copy-actions {
//                     display: flex;
//                     gap: 8px;
//                 }

//                 .si-additional-copy-actions button {
//                     min-height: 32px;
//                     padding: 0 13px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 6px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font: inherit;
//                     font-size: 11px;
//                     font-weight: 650;
//                     cursor: pointer;
//                 }

//                 .si-additional-copy-actions button:hover {
//                     border-color: var(--si-primary);
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                 }

//                 @media (max-width: 900px) {
//                     .si-additional-actions-grid {
//                         grid-template-columns: repeat(3, minmax(0, 1fr));
//                     }
//                 }

//                 @media (max-width: 560px) {
//                     .si-additional-actions-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }

//                     .si-additional-modal-body {
//                         grid-template-columns: minmax(0, 1fr);
//                     }

//                     .si-additional-modal-full {
//                         grid-column: auto;
//                     }
//                 }

//                 .si-details-modal {
//                     width: min(100%, 620px);
//                     max-height: min(680px, calc(100vh - 40px));
//                     overflow-y: auto;
//                     border: 1px solid #e1e6e2;
//                     border-radius: 14px;
//                     background: #ffffff;
//                     color: #202820;
//                     box-shadow: 0 22px 70px rgba(0, 0, 0, .24);
//                 }

//                 .si-modal-header {
//                     display: flex;
//                     align-items: flex-start;
//                     justify-content: space-between;
//                     gap: 16px;
//                     padding: 22px 24px 18px;
//                     border-bottom: 1px solid #e7ebe8;
//                 }

//                 .si-modal-eyebrow {
//                     color: #68756c;
//                     font-size: 10px;
//                     font-weight: 700;
//                     letter-spacing: .8px;
//                 }

//                 .si-modal-header h2 {
//                     margin: 6px 0 4px;
//                     color: #202820;
//                     font-size: 19px;
//                     font-weight: 700;
//                 }

//                 .si-modal-header p {
//                     margin: 0;
//                     color: #68756c;
//                     font-size: 12px;
//                 }

//                 .si-modal-close {
//                     width: 32px;
//                     height: 32px;
//                     border: 0;
//                     border-radius: 7px;
//                     background: #f1f4f2;
//                     color: #364139;
//                     font-size: 23px;
//                     line-height: 1;
//                     cursor: pointer;
//                 }

//                 .si-details-grid {
//                     display: grid;
//                     grid-template-columns: repeat(2, minmax(0, 1fr));
//                     gap: 0 18px;
//                     padding: 10px 24px 18px;
//                 }

//                 .si-detail-item {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 6px;
//                     min-width: 0;
//                     padding: 13px 0;
//                     border-bottom: 1px solid #edf0ee;
//                 }

//                 .si-detail-item span {
//                     color: #737d76;
//                     font-size: 11px;
//                 }

//                 .si-detail-item strong {
//                     overflow-wrap: anywhere;
//                     color: #202820;
//                     font-size: 13px;
//                     font-weight: 600;
//                 }

//                 .si-modal-footer {
//                     display: flex;
//                     justify-content: flex-end;
//                     padding: 14px 24px 20px;
//                 }

//                 .si-modal-done {
//                     min-width: 90px;
//                     height: 37px;
//                     border: 1px solid var(--si-primary);
//                     border-radius: 7px;
//                     background: var(--si-primary);
//                     color: #fff;
//                     font-size: 12px;
//                     font-weight: 650;
//                     cursor: pointer;
//                 }

//                 @media (max-width: 1050px) {
//                     .si-item-search-panel { grid-template-columns: 1fr 2fr; }
//                     .si-sales-employee-field { grid-column: 1 / -1; }
//                     .si-customer-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }

//                     .si-customer-action-field {
//                         justify-content: flex-start;
//                     }
//                 }

//                 @media (max-width: 900px) {
//                     .si-invoice-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }
//                 }

//                 @media (max-width: 600px) {
//                     .si-page {
//                         padding: 18px 14px 24px;
//                     }

//                     .si-main-panel {
//                         padding: 17px;
//                     }

//                     .si-item-search-panel { grid-template-columns: 1fr; }
//                     .si-sales-employee-field { grid-column: auto; }
//                     .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
//                     .si-customer-grid,
//                     .si-invoice-grid {
//                         grid-template-columns: 1fr;
//                         gap: 18px;
//                     }

//                     .si-customer-action-field {
//                         justify-content: stretch;
//                     }

//                     .si-view-details-btn {
//                         width: 100%;
//                     }

//                     .si-section-heading {
//                         padding-bottom: 16px;
//                         margin-bottom: 18px;
//                     }

//                     .si-form-actions {
//                         flex-direction: column-reverse;
//                     }

//                     .si-form-actions button {
//                         width: 100%;
//                     }

//                     .si-notes-field {
//                         grid-column: auto;
//                     }

//                     .si-details-grid {
//                         grid-template-columns: 1fr;
//                         padding-left: 18px;
//                         padding-right: 18px;
//                     }

//                     .si-modal-header {
//                         padding-left: 18px;
//                         padding-right: 18px;
//                     }

//                     .si-modal-footer {
//                         padding-left: 18px;
//                         padding-right: 18px;
//                     }
//                 }

//                 /* SINGLE-VIEWPORT INVOICE LAYOUT */
//                 .si-page {
//                     height: 100dvh;
//                     min-height: 0;
//                     max-height: 100dvh;
//                     padding: 12px 24px 10px;
//                     overflow: hidden;
//                 }

//                 .si-form {
//                     height: 100%;
//                     min-height: 0;
//                     gap: 8px;
//                     overflow: hidden;
//                 }

//                 .si-main-panel {
//                     padding: 11px 15px;
//                     border-radius: 9px;
//                 }

//                 .si-customer-panel {
//                     flex: 0 0 auto;
//                 }

//                 .si-customer-grid {
//                     grid-template-columns: repeat(4, minmax(0, 1fr));
//                     gap: 8px 12px;
//                     align-items: end;
//                 }

//                 .si-section-heading {
//                     gap: 9px;
//                     padding-bottom: 8px;
//                     margin-bottom: 9px;
//                 }

//                 .si-section-icon {
//                     flex-basis: 30px;
//                     width: 30px;
//                     height: 30px;
//                     border-radius: 7px;
//                 }

//                 .si-section-icon svg {
//                     width: 17px;
//                     height: 17px;
//                 }

//                 .si-section-heading h2 {
//                     font-size: 13px;
//                 }

//                 .si-section-heading p {
//                     margin-top: 2px;
//                     font-size: 10px;
//                 }

//                 .si-field label {
//                     margin-bottom: 4px;
//                     font-size: 10px;
//                     line-height: 1.2;
//                 }

//                 .si-field input,
//                 .si-field select {
//                     height: 31px;
//                     padding: 0 9px;
//                     border-radius: 5px;
//                     font-size: 11px;
//                 }

//                 .si-input-wrapper input {
//                     padding-left: 32px;
//                     padding-right: 29px;
//                 }

//                 .si-search-icon {
//                     left: 9px;
//                     width: 15px;
//                     height: 15px;
//                 }

//                 .si-clear-btn {
//                     right: 6px;
//                     font-size: 18px;
//                 }

//                 .si-customer-action-field {
//                     min-height: 31px;
//                 }

//                 .si-view-details-btn {
//                     min-height: 31px;
//                     padding: 0 10px;
//                     gap: 5px;
//                     border-radius: 5px;
//                     font-size: 10px;
//                 }

//                 .si-field-hint {
//                     margin-top: 4px;
//                     font-size: 10px;
//                 }

//                 .si-invoice-panel {
//                     display: flex;
//                     flex: 1 1 auto;
//                     flex-direction: column;
//                     min-height: 0;
//                     overflow: hidden;
//                 }

//                 .si-invoice-panel > .si-section-heading,
//                 .si-invoice-panel > .si-item-search-panel,
//                 .si-invoice-panel > .si-field-hint,
//                 .si-invoice-panel > .si-invoice-grid {
//                     flex: 0 0 auto;
//                 }

//                 .si-item-search-panel {
//                     grid-template-columns: minmax(130px, .7fr) minmax(220px, 2fr) minmax(170px, 1fr);
//                     gap: 10px;
//                     margin: 0 0 8px;
//                     padding: 8px 10px;
//                     border-radius: 7px;
//                 }

//                 .si-item-search-field label {
//                     margin-bottom: 4px;
//                     font-size: 10px;
//                 }

//                 .si-item-search-field input,
//                 .si-item-search-field select {
//                     height: 31px;
//                     padding: 0 9px;
//                     font-size: 11px;
//                 }

//                 .si-item-search-wrap > svg {
//                     top: 8px;
//                     left: 9px;
//                     width: 15px;
//                     height: 15px;
//                 }

//                 .si-item-search-wrap input {
//                     padding-left: 30px;
//                     padding-right: 29px;
//                 }

//                 .si-item-clear {
//                     top: 2px;
//                     font-size: 19px;
//                 }

//                 .si-items-grid-wrap {
//                     display: flex;
//                     flex: 1 1 auto;
//                     flex-direction: column;
//                     min-height: 90px;
//                     margin: 0 0 8px;
//                     overflow: hidden;
//                 }

//                 .si-items-grid-heading {
//                     flex: 0 0 auto;
//                     padding: 7px 10px;
//                 }

//                 .si-items-table-scroll {
//                     flex: 1 1 auto;
//                     min-height: 0;
//                     max-height: none;
//                     overflow: auto;
//                     overscroll-behavior: contain;
//                 }

//                 .si-items-table {
//                     border-collapse: separate;
//                     border-spacing: 0;
//                 }

//                 .si-items-table thead th {
//                     position: sticky;
//                     top: 0;
//                     z-index: 4;
//                     padding: 7px 10px;
//                     background: var(--si-card);
//                 }

//                 .si-items-table td {
//                     padding: 7px 10px;
//                     font-size: 10px;
//                 }

//                 .si-items-table .si-items-empty-row {
//                     padding: 16px 10px;
//                 }

//                 .si-item-delete-btn {
//                     min-height: 24px;
//                     padding: 3px 7px;
//                     font-size: 9px;
//                 }

//                 .si-invoice-grid {
//                     grid-template-columns: repeat(4, minmax(0, 1fr));
//                     gap: 8px 12px;
//                     align-items: end;
//                 }

//                 .si-invoice-grid .si-field input,
//                 .si-invoice-grid .si-field select {
//                     height: 31px;
//                 }

//                 .si-notes-field {
//                     grid-column: auto;
//                 }

//                 .si-additional-details {
//                     flex: 0 0 auto;
//                     display: flex;
//                     flex-direction: column;
//                     gap: 7px;
//                     padding: 8px 10px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 8px;
//                     background: var(--si-muted-surface);
//                     max-height: 245px;
//                     overflow-y: auto;
//                     scrollbar-width: thin;
//                 }

//                 .si-additional-section-title {
//                     font-size: 10px;
//                     font-weight: 800;
//                     letter-spacing: .04em;
//                     text-transform: uppercase;
//                     color: var(--si-primary-dark);
//                     padding-bottom: 3px;
//                     border-bottom: 1px solid var(--si-border);
//                 }

//                 .si-additional-grid {
//                     display: grid;
//                     grid-template-columns: repeat(4, minmax(0, 1fr));
//                     gap: 7px 9px;
//                     align-items: end;
//                 }

//                 .si-additional-grid .si-field label {
//                     display: block;
//                     margin-bottom: 3px;
//                     font-size: 10px;
//                     font-weight: 650;
//                     color: var(--si-muted);
//                 }

//                 .si-additional-grid .si-field input,
//                 .si-additional-grid .si-field select,
//                 .si-additional-grid .si-field textarea,
//                 .si-copy-type-field select {
//                     width: 100%;
//                     min-width: 0;
//                     min-height: 29px;
//                     height: 29px;
//                     padding: 0 7px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 5px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font: inherit;
//                     font-size: 10.5px;
//                 }

//                 .si-additional-grid .si-field textarea {
//                     height: 43px;
//                     padding: 5px 7px;
//                     resize: vertical;
//                 }

//                 .si-delivery-address-field { grid-column: span 2; }

//                 .si-invoice-checkboxes {
//                     display: flex;
//                     align-items: center;
//                     gap: 14px;
//                     min-height: 29px;
//                     flex-wrap: wrap;
//                 }

//                 .si-invoice-checkboxes label {
//                     display: inline-flex;
//                     align-items: center;
//                     gap: 5px;
//                     color: var(--si-text);
//                     font-size: 10.5px;
//                     font-weight: 650;
//                 }

//                 .si-invoice-checkboxes input { accent-color: var(--si-primary); }

//                 .si-copy-search-row {
//                     display: flex;
//                     align-items: end;
//                     gap: 7px;
//                 }

//                 .si-copy-type-field { flex: 1; min-width: 150px; }
//                 .si-copy-type-field label {
//                     display: block;
//                     margin-bottom: 3px;
//                     font-size: 10px;
//                     font-weight: 650;
//                     color: var(--si-muted);
//                 }

//                 .si-copy-btn, .si-search-btn {
//                     height: 29px;
//                     padding: 0 13px;
//                     border: 0;
//                     border-radius: 6px;
//                     background: var(--si-primary);
//                     color: white;
//                     font-size: 10.5px;
//                     font-weight: 750;
//                     cursor: pointer;
//                     white-space: nowrap;
//                 }

//                 .si-form-actions {
//                     flex: 0 0 auto;
//                     gap: 8px;
//                     padding: 0;
//                 }

//                 .si-form-actions button {
//                     min-width: 105px;
//                     height: 33px;
//                     padding: 0 13px;
//                     font-size: 11px;
//                 }

//                 @media (max-width: 1050px) {
//                     .si-customer-grid {
//                         grid-template-columns: repeat(3, minmax(0, 1fr));
//                     }

//                     .si-item-search-panel {
//                         grid-template-columns: minmax(110px, .8fr) minmax(180px, 2fr) minmax(145px, 1fr);
//                     }
//                 }

//                 @media (max-width: 700px) {
//                     .si-page {
//                         height: 100dvh;
//                         padding: 8px;
//                     }

//                     .si-customer-grid,
//                     .si-invoice-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }

//                     .si-item-search-panel {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }

//                     .si-item-lookup-field {
//                         grid-column: 1 / -1;
//                     }

//                     .si-form-actions button {
//                         min-width: 0;
//                     }
//                 }

//                 @media (max-height: 720px) and (min-width: 701px) {
//                     .si-page {
//                         padding-top: 7px;
//                         padding-bottom: 6px;
//                     }

//                     .si-main-panel {
//                         padding-top: 8px;
//                         padding-bottom: 8px;
//                     }

//                     .si-section-heading {
//                         padding-bottom: 5px;
//                         margin-bottom: 6px;
//                     }

//                     .si-item-search-panel {
//                         padding-top: 6px;
//                         padding-bottom: 6px;
//                         margin-bottom: 6px;
//                     }

//                     .si-items-grid-heading {
//                         padding-top: 5px;
//                         padding-bottom: 5px;
//                     }
//                 }


//                 /* COMPACT CUSTOMER RIBBON — keeps customer data on one slim row */
//                 .si-customer-ribbon {
//                     flex: 0 0 auto;
//                     padding: 8px 10px !important;
//                     border: 1px solid color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
//                     border-left: 3px solid var(--si-primary) !important;
//                     border-radius: 7px !important;
//                     background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card)) !important;
//                     box-shadow: none !important;
//                 }

//                 .si-customer-ribbon .si-customer-grid {
//                     display: grid;
//                     grid-template-columns:
//                         minmax(115px, 1fr)
//                         minmax(135px, 1.15fr)
//                         minmax(105px, .85fr)
//                         minmax(135px, 1.1fr)
//                         minmax(115px, .95fr)
//                         minmax(95px, .75fr)
//                         minmax(115px, .9fr)
//                         max-content;
//                     gap: 6px 8px;
//                     align-items: end;
//                 }

//                 .si-customer-ribbon .si-field label {
//                     margin: 0 0 3px !important;
//                     color: var(--si-muted) !important;
//                     font-size: 8px !important;
//                     font-weight: 750 !important;
//                     letter-spacing: .055em;
//                     line-height: 1.1 !important;
//                     text-transform: uppercase;
//                 }

//                 .si-customer-ribbon .si-field input,
//                 .si-customer-ribbon .si-field select {
//                     height: 27px !important;
//                     min-height: 27px;
//                     padding: 0 7px !important;
//                     border-radius: 4px !important;
//                     font-size: 10px !important;
//                     line-height: 25px;
//                 }

//                 .si-customer-ribbon .si-input-wrapper input {
//                     padding-left: 27px !important;
//                     padding-right: 24px !important;
//                 }

//                 .si-customer-ribbon .si-search-icon {
//                     left: 7px;
//                     width: 13px;
//                     height: 13px;
//                 }

//                 .si-customer-ribbon .si-clear-btn {
//                     right: 4px;
//                     font-size: 16px;
//                 }

//                 .si-customer-ribbon .si-readonly-input {
//                     background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card)) !important;
//                     border-color: color-mix(in srgb, var(--si-primary) 15%, var(--si-border)) !important;
//                     font-weight: 550;
//                 }

//                 .si-customer-ribbon .si-customer-action-field {
//                     min-height: 27px;
//                     align-items: end;
//                 }

//                 .si-customer-ribbon .si-view-details-btn {
//                     min-height: 27px !important;
//                     height: 27px;
//                     padding: 0 8px !important;
//                     border-radius: 4px !important;
//                     background: var(--si-primary-soft) !important;
//                     border-color: color-mix(in srgb, var(--si-primary) 25%, var(--si-border)) !important;
//                     font-size: 9px !important;
//                     font-weight: 700;
//                 }

//                 .si-customer-ribbon .si-field-hint {
//                     margin-top: 4px;
//                     font-size: 9px;
//                 }

//                 @media (max-width: 1250px) {
//                     .si-customer-ribbon .si-customer-grid {
//                         grid-template-columns: repeat(4, minmax(0, 1fr));
//                     }
//                 }

//                 @media (max-width: 760px) {
//                     .si-customer-ribbon .si-customer-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                         gap: 6px;
//                     }

//                     .si-customer-ribbon .si-customer-action-field {
//                         grid-column: 1 / -1;
//                     }
//                 }

//                 @media (max-width: 420px) {
//                     .si-customer-ribbon .si-customer-grid {
//                         grid-template-columns: 1fr;
//                     }
//                 }


//                 /* =========================================================
//                    SALES INVOICE — DESKTOP WORKSPACE REDESIGN
//                    Keep the full workflow in one viewport; only item rows scroll.
//                 ========================================================= */
//                 .si-page {
//                     width: 100% !important;
//                     max-width: 100%;
//                     height: calc(100dvh - 104px);
//                     min-height: 0;
//                     margin: 0 !important;
//                     padding: 14px 18px 12px !important;
//                     overflow: hidden;
//                     background:
//                         radial-gradient(ellipse at 4% 0%, color-mix(in srgb, var(--si-primary) 7%, transparent), transparent 38%),
//                         var(--si-bg);
//                 }

//                 .si-form {
//                     height: 100%;
//                     min-height: 0;
//                     gap: 10px;
//                     overflow: hidden;
//                 }

//                 .si-main-panel {
//                     padding: 13px 16px;
//                     border: 1px solid color-mix(in srgb, var(--si-primary) 13%, var(--si-border));
//                     border-radius: 11px;
//                     box-shadow: 0 3px 12px rgba(25, 45, 35, .045);
//                 }

//                 .si-customer-ribbon {
//                     padding: 13px 15px !important;
//                     border-left: 4px solid var(--si-primary) !important;
//                     background: var(--si-card) !important;
//                 }

//                 .si-customer-ribbon .si-customer-grid {
//                     grid-template-columns: repeat(4, minmax(0, 1fr));
//                     gap: 11px 13px;
//                 }

//                 .si-customer-ribbon .si-field label,
//                 .si-field label {
//                     margin-bottom: 5px !important;
//                     color: var(--si-muted) !important;
//                     font-size: 11px !important;
//                     font-weight: 700 !important;
//                     letter-spacing: .015em;
//                     line-height: 1.25 !important;
//                 }

//                 .si-customer-ribbon .si-field input,
//                 .si-customer-ribbon .si-field select,
//                 .si-field input,
//                 .si-field select {
//                     height: 38px !important;
//                     min-height: 38px;
//                     padding: 0 11px !important;
//                     border-radius: 6px !important;
//                     font-size: 13px !important;
//                     line-height: normal;
//                 }

//                 .si-customer-ribbon .si-input-wrapper input {
//                     padding-left: 35px !important;
//                     padding-right: 30px !important;
//                 }

//                 .si-customer-ribbon .si-search-icon {
//                     left: 10px;
//                     width: 17px;
//                     height: 17px;
//                 }

//                 .si-customer-ribbon .si-readonly-input {
//                     background: color-mix(in srgb, var(--si-primary) 4%, var(--si-card)) !important;
//                     border-color: var(--si-border) !important;
//                     font-weight: 600;
//                 }

//                 .si-customer-ribbon .si-customer-action-field {
//                     min-height: 38px;
//                     align-items: end;
//                 }

//                 .si-customer-ribbon .si-view-details-btn {
//                     height: 38px;
//                     min-height: 38px !important;
//                     padding: 0 13px !important;
//                     border-radius: 6px !important;
//                     font-size: 12px !important;
//                 }

//                 .si-invoice-panel {
//                     display: flex;
//                     flex: 1 1 auto;
//                     flex-direction: column;
//                     min-height: 0;
//                     overflow: hidden;
//                     padding: 12px 14px 10px;
//                 }

//                 .si-item-search-panel {
//                     flex: 0 0 auto;
//                     grid-template-columns: minmax(150px, .72fr) minmax(300px, 2.4fr) minmax(210px, 1fr);
//                     gap: 12px;
//                     margin: 0 0 9px;
//                     padding: 10px 12px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 8px;
//                     background: color-mix(in srgb, var(--si-primary) 4%, var(--si-muted-surface));
//                 }

//                 .si-item-search-field label {
//                     margin-bottom: 5px;
//                     color: var(--si-muted);
//                     font-size: 11px;
//                     font-weight: 700;
//                 }

//                 .si-item-search-field input,
//                 .si-item-search-field select {
//                     height: 39px;
//                     padding: 0 11px;
//                     border-radius: 6px;
//                     font-size: 13px;
//                 }

//                 .si-item-search-wrap > svg {
//                     top: 11px;
//                     left: 11px;
//                     width: 17px;
//                     height: 17px;
//                 }

//                 .si-item-search-wrap input {
//                     padding-left: 37px;
//                     padding-right: 34px;
//                 }

//                 .si-item-result {
//                     min-height: 40px;
//                     padding: 9px 12px;
//                     font-size: 13px;
//                 }

//                 .si-item-result small,
//                 .si-item-dropdown-message {
//                     font-size: 11px;
//                 }

//                 .si-items-grid-wrap {
//                     display: flex;
//                     flex: 1 1 auto;
//                     flex-direction: column;
//                     min-height: 100px;
//                     margin: 0 0 9px;
//                     overflow: hidden;
//                     border-radius: 8px;
//                 }

//                 .si-items-grid-heading {
//                     flex: 0 0 auto;
//                     min-height: 42px;
//                     padding: 8px 12px;
//                 }

//                 .si-items-grid-heading strong {
//                     font-size: 14px;
//                 }

//                 .si-items-grid-heading span,
//                 .si-items-grid-hint {
//                     font-size: 11px;
//                 }

//                 .si-items-table-scroll {
//                     flex: 1 1 auto;
//                     min-height: 0;
//                     overflow: auto;
//                     overscroll-behavior: contain;
//                 }

//                 .si-items-table {
//                     width: 100%;
//                     border-collapse: separate;
//                     border-spacing: 0;
//                 }

//                 .si-items-table thead th {
//                     position: sticky;
//                     top: 0;
//                     z-index: 4;
//                     padding: 10px 12px;
//                     background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card));
//                     color: var(--si-muted);
//                     font-size: 11px;
//                     letter-spacing: .035em;
//                     text-transform: uppercase;
//                 }

//                 .si-items-table td {
//                     padding: 10px 12px;
//                     border-top: 1px solid var(--si-border);
//                     font-size: 13px;
//                     line-height: 1.35;
//                 }

//                 .si-items-table tbody tr:hover td {
//                     background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card));
//                 }

//                 .si-items-table .si-items-empty-row {
//                     padding: 30px 14px;
//                     font-size: 13px;
//                 }

//                 .si-item-delete-btn {
//                     min-height: 30px;
//                     padding: 4px 10px;
//                     border-radius: 5px;
//                     font-size: 11px;
//                 }

//                 .si-invoice-grid {
//                     flex: 0 0 auto;
//                     display: grid;
//                     grid-template-columns: repeat(4, minmax(0, 1fr));
//                     gap: 9px 12px;
//                     align-items: end;
//                     margin-top: 0;
//                     padding: 10px 12px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 8px;
//                     background: var(--si-muted-surface);
//                 }

//                 .si-invoice-grid .si-field input,
//                 .si-invoice-grid .si-field select {
//                     height: 37px !important;
//                 }

//                 .si-invoice-grid .si-notes-field {
//                     grid-column: span 1;
//                 }

//                 .si-form-actions {
//                     flex: 0 0 auto;
//                     display: flex;
//                     justify-content: flex-end;
//                     align-items: center;
//                     gap: 10px;
//                     min-height: 48px;
//                     padding: 0 2px;
//                 }

//                 .si-form-actions button {
//                     min-width: 125px;
//                     height: 40px;
//                     padding: 0 18px;
//                     border-radius: 7px;
//                     font-size: 13px;
//                     font-weight: 700;
//                 }

//                 .si-primary-btn {
//                     box-shadow: 0 3px 8px color-mix(in srgb, var(--si-primary) 20%, transparent);
//                 }

//                 .si-field-hint {
//                     flex: 0 0 auto;
//                     margin: 0 0 7px;
//                     font-size: 12px;
//                 }

//                 .si-dropdown {
//                     max-height: 260px;
//                 }

//                 .si-dropdown-item {
//                     min-height: 44px;
//                 }

//                 .si-dropdown-details strong {
//                     font-size: 13px;
//                 }

//                 .si-dropdown-details span {
//                     font-size: 11px;
//                 }

//                 @media (max-height: 820px) and (min-width: 761px) {
//                     .si-page {
//                         height: calc(100dvh - 90px);
//                         padding-top: 8px !important;
//                         padding-bottom: 7px !important;
//                     }

//                     .si-form { gap: 7px; }
//                     .si-main-panel { padding-top: 9px; padding-bottom: 9px; }
//                     .si-customer-ribbon { padding: 9px 12px !important; }
//                     .si-customer-ribbon .si-customer-grid { gap: 7px 10px; }
//                     .si-customer-ribbon .si-field input,
//                     .si-customer-ribbon .si-field select,
//                     .si-field input,
//                     .si-field select { height: 35px !important; min-height: 35px; }
//                     .si-customer-ribbon .si-customer-action-field,
//                     .si-customer-ribbon .si-view-details-btn { min-height: 35px !important; height: 35px; }
//                     .si-item-search-panel { padding-top: 7px; padding-bottom: 7px; margin-bottom: 6px; }
//                     .si-item-search-field input,
//                     .si-item-search-field select { height: 35px; }
//                     .si-items-grid-heading { min-height: 36px; padding-top: 6px; padding-bottom: 6px; }
//                     .si-items-table thead th { padding-top: 7px; padding-bottom: 7px; }
//                     .si-items-table td { padding-top: 7px; padding-bottom: 7px; }
//                     .si-invoice-grid { padding: 7px 10px; gap: 6px 10px; }
//                     .si-invoice-grid .si-field input,
//                     .si-invoice-grid .si-field select { height: 34px !important; }
//                     .si-form-actions { min-height: 40px; }
//                     .si-form-actions button { height: 35px; }
//                 }

//                 @media (max-width: 1100px) and (min-width: 761px) {
//                     .si-customer-ribbon .si-customer-grid {
//                         grid-template-columns: repeat(3, minmax(0, 1fr));
//                     }
//                     .si-item-search-panel {
//                         grid-template-columns: minmax(125px, .8fr) minmax(220px, 2fr) minmax(160px, 1fr);
//                     }
//                 }

//                 @media (max-width: 760px) {
//                     .si-page {
//                         width: 100% !important;
//                         height: auto;
//                         min-height: 100dvh;
//                         padding: 12px !important;
//                         overflow: visible;
//                     }
//                     .si-form { height: auto; overflow: visible; }
//                     .si-customer-ribbon .si-customer-grid,
//                     .si-invoice-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }
//                     .si-item-search-panel {
//                         grid-template-columns: repeat(2, minmax(0, 1fr));
//                     }
//                     .si-item-lookup-field { grid-column: 1 / -1; }
//                     .si-additional-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
//                     .si-delivery-address-field { grid-column: 1 / -1; }
//                     .si-invoice-panel { min-height: 420px; }
//                     .si-items-grid-wrap { min-height: 220px; }
//                     .si-items-table-scroll { max-height: 42vh; }
//                     .si-form-actions {
//                         position: sticky;
//                         bottom: 0;
//                         z-index: 10;
//                         padding: 9px 0;
//                         background: var(--si-bg);
//                     }
//                 }

//                 @media (max-width: 430px) {
//                     .si-customer-ribbon .si-customer-grid,
//                     .si-invoice-grid,
//                     .si-item-search-panel {
//                         grid-template-columns: 1fr;
//                     }
//                     .si-item-lookup-field { grid-column: auto; }
//                     .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
//                     .si-form-actions button { flex: 1; min-width: 0; }
//                 }

//                 /* Full redesign: 2-column POS workspace, single-viewport, app-theme matched */
//                 @media (min-width: 761px) {
//                     .si-page {
//                         width: 100% !important;
//                         max-width: none !important;
//                         height: calc(100dvh - 50px) !important;
//                         min-height: 0 !important;
//                         max-height: calc(100dvh - 50px) !important;
//                         margin: 0 !important;
//                         padding: 4px !important;
//                         overflow: hidden !important;
//                         font-size: 11px !important;
//                         background: var(--si-bg) !important;
//                     }

//                     .si-form {
//                         height: 100% !important;
//                         min-height: 0 !important;
//                         display: grid !important;
//                         grid-template-columns: minmax(0, 1fr) 350px !important;
//                         grid-template-rows: auto 1fr auto !important;
//                         gap: 6px !important;
//                         overflow: hidden !important;
//                     }

//                     .si-main-panel {
//                         padding: 8px 10px !important;
//                         border-radius: 9px !important;
//                         border: 1px solid var(--si-border) !important;
//                         background: var(--si-card) !important;
//                         box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
//                     }

//                     /* Left workspace: Item search + full-width items table + invoice payment strip */
//                     .si-invoice-panel {
//                         grid-column: 1 !important;
//                         grid-row: 1 / -1 !important;
//                         min-height: 0 !important;
//                         display: flex !important;
//                         flex-direction: column !important;
//                         gap: 7px !important;
//                         padding: 6px 8px !important;
//                         overflow-y: auto !important;
//                         overflow-x: hidden !important;
//                     }

//                     .si-item-search-panel {
//                         flex: 0 0 auto !important;
//                         margin: 0 !important;
//                         padding: 8px 10px !important;
//                         gap: 8px !important;
//                         border-radius: 8px !important;
//                         border: 1px solid var(--si-border) !important;
//                         background: var(--si-muted-surface) !important;
//                     }

//                     .si-item-search-field label {
//                         margin-bottom: 3px !important;
//                         font-size: 10px !important;
//                         font-weight: 700 !important;
//                         color: var(--si-muted) !important;
//                     }

//                     .si-item-search-field input,
//                     .si-item-search-field select {
//                         height: 30px !important;
//                         padding: 0 8px !important;
//                         font-size: 11px !important;
//                         border-radius: 6px !important;
//                     }

//                     .si-item-search-wrap > svg {
//                         top: 7px !important;
//                         left: 9px !important;
//                         width: 15px !important;
//                         height: 15px !important;
//                     }

//                     .si-item-search-wrap input {
//                         padding-left: 30px !important;
//                         padding-right: 28px !important;
//                     }

//                     .si-items-grid-wrap {
//                         flex: 1 1 180px !important;
//                         min-height: 120px !important;
//                         margin: 0 !important;
//                         display: flex !important;
//                         flex-direction: column !important;
//                         overflow: hidden !important;
//                         border: 1px solid var(--si-border) !important;
//                         border-radius: 8px !important;
//                         background: var(--si-card) !important;
//                     }

//                     .si-items-grid-heading {
//                         flex: 0 0 auto !important;
//                         min-height: 34px !important;
//                         padding: 6px 10px !important;
//                         background: var(--si-primary-dark) !important;
//                         border-bottom: 1px solid var(--si-primary-dark) !important;
//                         color: #ffffff !important;
//                     }

//                     .si-items-grid-heading strong {
//                         font-size: 11px !important;
//                         color: #ffffff !important;
//                     }

//                     .si-items-grid-heading span,
//                     .si-items-grid-hint {
//                         font-size: 10px !important;
//                         color: rgba(255, 255, 255, 0.85) !important;
//                     }

//                     .si-items-table-scroll {
//                         flex: 1 1 0 !important;
//                         min-height: 0 !important;
//                         max-height: none !important;
//                         overflow: auto !important;
//                         scrollbar-width: thin;
//                         scrollbar-color: var(--si-border) transparent;
//                     }

//                     .si-items-table thead th {
//                         position: sticky !important;
//                         top: 0 !important;
//                         z-index: 4 !important;
//                         padding: 7px 10px !important;
//                         font-size: 10px !important;
//                         font-weight: 700 !important;
//                         letter-spacing: 0.04em !important;
//                         text-transform: uppercase !important;
//                         background: var(--si-primary-dark) !important;
//                         color: #ffffff !important;
//                         border-bottom: 1px solid var(--si-primary-dark) !important;
//                     }

//                     .si-items-table td {
//                         padding: 6px 10px !important;
//                         font-size: 11px !important;
//                         font-variant-numeric: tabular-nums;
//                         border-top: 1px solid var(--si-border) !important;
//                     }

//                     .si-items-table tbody tr:hover td {
//                         background: color-mix(in srgb, var(--si-primary-soft) 50%, var(--si-card)) !important;
//                     }

//                     .si-invoice-grid {
//                         flex: 0 0 auto !important;
//                         grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
//                         gap: 6px 8px !important;
//                         padding: 8px 10px !important;
//                         border-radius: 8px !important;
//                         border: 1px solid var(--si-border) !important;
//                         background: var(--si-muted-surface) !important;
//                     }

//                     /* Right sidebar: Compact customer panel on top + Invoice Totals + action footer */
//                     .si-customer-panel {
//                         grid-column: 2 !important;
//                         grid-row: 1 !important;
//                         align-self: start !important;
//                         min-height: 0 !important;
//                         overflow: visible !important;
//                         padding: 7px 11px !important;
//                         border-top: 3px solid var(--si-primary) !important;
//                         font-size: 11px !important;
//                     }

//                     .si-customer-ribbon .si-customer-grid {
//                         grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
//                         gap: 8px 10px !important;
//                         align-items: end !important;
//                     }

//                     /* Make Customer Code, Customer Name, Trans Type, and Details button span full width of sidebar */
//                     .si-customer-ribbon .si-customer-grid > .si-field:nth-child(1),
//                     .si-customer-ribbon .si-customer-grid > .si-field:nth-child(2),
//                     .si-customer-ribbon .si-customer-grid > .si-field:nth-child(7),
//                     .si-customer-ribbon .si-customer-action-field {
//                         grid-column: 1 / -1 !important;
//                     }

//                     .si-customer-ribbon .si-field label {
//                         margin-bottom: 2px !important;
//                         font-size: 9.5px !important;
//                         line-height: 1.15 !important;
//                     }

//                     .si-customer-ribbon .si-field input,
//                     .si-customer-ribbon .si-field select {
//                         height: 29px !important;
//                         min-height: 29px !important;
//                         padding: 0 8px !important;
//                         font-size: 11px !important;
//                         border-radius: 5px !important;
//                     }

//                     .si-customer-ribbon .si-input-wrapper input {
//                         padding-left: 24px !important;
//                         padding-right: 22px !important;
//                     }

//                     .si-customer-ribbon .si-dropdown-details strong {
//                         font-size: 11px !important;
//                     }

//                     .si-customer-ribbon .si-dropdown-details span,
//                     .si-customer-ribbon .si-field-hint {
//                         font-size: 10px !important;
//                     }

//                     .si-customer-action-field {
//                         min-height: 26px !important;
//                         margin-top: 1px !important;
//                     }

//                     .si-customer-ribbon .si-view-details-btn,
//                     .si-view-details-btn {
//                         width: 100% !important;
//                         min-height: 26px !important;
//                         height: 26px !important;
//                         padding: 0 10px !important;
//                         font-size: 10.5px !important;
//                         font-weight: 600 !important;
//                         border-radius: 5px !important;
//                         border: 1px solid var(--si-primary-dark) !important;
//                         background: var(--si-primary-dark) !important;
//                         color: #ffffff !important;
//                     }

//                     .si-customer-ribbon .si-view-details-btn:hover,
//                     .si-view-details-btn:hover {
//                         border-color: #1a4b31 !important;
//                         background: #1a4b31 !important;
//                         color: #ffffff !important;
//                     }

//                     .si-field label {
//                         margin-bottom: 3px !important;
//                         font-size: 10px !important;
//                         font-weight: 650 !important;
//                         color: var(--si-muted) !important;
//                     }

//                     .si-field input,
//                     .si-field select {
//                         height: 30px !important;
//                         min-height: 30px !important;
//                         padding: 0 8px !important;
//                         font-size: 11px !important;
//                         border-radius: 6px !important;
//                         border-color: var(--si-input) !important;
//                         background: var(--si-card) !important;
//                         color: var(--si-text) !important;
//                     }

//                     .si-field input:focus,
//                     .si-field select:focus {
//                         border-color: var(--si-primary) !important;
//                         box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent) !important;
//                     }

//                     .si-input-wrapper input {
//                         padding-left: 28px !important;
//                         padding-right: 26px !important;
//                     }

//                     .si-search-icon {
//                         left: 8px !important;
//                         width: 14px !important;
//                         height: 14px !important;
//                     }

//                     .si-summary-panel {
//                         grid-column: 2 !important;
//                         grid-row: 2 !important;
//                         align-self: stretch !important;
//                         min-height: 0 !important;
//                         display: flex !important;
//                         flex-direction: column !important;
//                         justify-content: flex-start !important;
//                         gap: 5px !important;
//                         padding: 6px 11px !important;
//                         border-top: 2px solid color-mix(in srgb, var(--si-primary) 55%, var(--si-border)) !important;
//                         overflow: visible !important;
//                     }

//                     .si-summary-header {
//                         display: flex;
//                         align-items: center;
//                         justify-content: space-between;
//                         gap: 1px;

//                     }

//                     .si-summary-title {
//                         font-size: 10px;
//                         font-weight: 700;
//                         letter-spacing: 0.04em;
//                         text-transform: uppercase;
//                         color: var(--si-muted);
//                     }

//                     .si-summary-badge {
//                         padding: 2px 8px;
//                         border-radius: 999px;
//                         background: var(--si-primary-soft);
//                         color: var(--si-primary-dark);
//                         font-size: 9.5px;
//                         font-weight: 700;
//                     }

//                     .si-totals-grid {
//                         display: flex;
//                         flex-direction: column;
//                         gap: 3px;
//                     }

//                     .si-total-row {
//                         display: grid;
//                         grid-template-columns: minmax(0, 1fr) 142px;
//                         align-items: center;
//                         gap: 8px;
//                     }

//                     .si-total-row label {
//                         margin: 0;
//                         font-size: 10.5px;
//                         font-weight: 600;
//                         color: var(--si-muted);
//                         white-space: nowrap;
//                         overflow: hidden;
//                         text-overflow: ellipsis;
//                     }

//                     .si-total-row input {
//                         width: 100%;
//                         height: 25px;
//                         padding: 0 8px;
//                         border: 1px solid var(--si-input);
//                         border-radius: 5px;
//                         background: var(--si-card);
//                         color: var(--si-text);
//                         font-family: inherit;
//                         font-size: 11px;
//                         font-variant-numeric: tabular-nums;
//                         text-align: right;
//                         outline: none;
//                     }

//                     .si-total-row input:focus {
//                         border-color: var(--si-primary);
//                         box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
//                     }

//                     .si-total-readonly {
//                         background: var(--si-muted-surface) !important;
//                         border-color: var(--si-border) !important;
//                         font-weight: 650;
//                     }

//                     .si-total-highlight label {
//                         color: var(--si-text);
//                         font-weight: 700;
//                     }

//                     .si-total-grand-input {
//                         background: var(--si-primary-soft) !important;
//                         border-color: color-mix(in srgb, var(--si-primary) 30%, var(--si-border)) !important;
//                         color: var(--si-primary-dark) !important;
//                         font-weight: 750 !important;
//                         font-size: 11.5px !important;
//                     }

//                     .si-discount-inputs {
//                         display: grid;
//                         grid-template-columns: 44px auto minmax(0, 1fr);
//                         align-items: center;
//                         gap: 4px;
//                     }

//                     .si-discount-inputs span {
//                         font-size: 10px;
//                         font-weight: 700;
//                         color: var(--si-muted);
//                     }

//                     .si-payment-trigger-btn {
//                         display: inline-flex;
//                         align-items: center;
//                         justify-content: center;
//                         gap: 6px;
//                         width: 100%;
//                         min-height: 36px;
//                         padding: 8px 14px;
//                         border: 1px solid var(--si-primary-dark);
//                         border-radius: 6px;
//                         background: var(--si-primary-dark);
//                         color: #ffffff;
//                         font-family: inherit;
//                         font-size: 11px;
//                         font-weight: 650;
//                         cursor: pointer;
//                         transition: background-color 0.15s ease, border-color 0.15s ease;
//                     }

//                     .si-payment-trigger-btn:hover {
//                         border-color: #1a4b31;
//                         background: #1a4b31;
//                         color: #ffffff;
//                     }

//                     .si-payment-trigger-btn:hover {
//                         border-color: var(--si-primary);
//                          background: #2b764e;
//                     }

//                     .si-form-actions {
//                         grid-column: 2 !important;
//                         grid-row: 3 !important;
//                         display: flex !important;
//                         gap: 8px !important;
//                         min-height: 0 !important;
//                         padding: 9px 10px !important;
//                         border-radius: 10px !important;
//                         border: 1px solid var(--si-border) !important;
//                         background: var(--si-card) !important;
//                         box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
//                     }

//                     .si-form-actions button {
//                         flex: 1 !important;
//                         min-width: 0 !important;
//                         height: 32px !important;
//                         padding: 0 10px !important;
//                         font-size: 11px !important;
//                         font-weight: 650 !important;
//                         border-radius: 6px !important;
//                     }

//                     .si-primary-btn {
//                         border-color: var(--si-primary-dark) !important;
//                         background: var(--si-primary-dark) !important;
//                         color: var(--si-primary-foreground) !important;
//                         box-shadow: 0 2px 6px color-mix(in srgb, var(--si-primary) 24%, transparent) !important;
//                     }

//                     .si-primary-btn:hover:not(:disabled) {
//                         border-color: #1a4b31 !important;
//                         background: #1a4b31 !important;
//                         color: #ffffff !important;
//                     }

//                     .si-secondary-btn {
//                         border-color: var(--si-border) !important;
//                         background: var(--si-card) !important;
//                         color: var(--si-text) !important;
//                     }

//                     .si-secondary-btn:hover {
//                         background: var(--si-primary-soft) !important;
//                         border-color: var(--si-primary) !important;
//                         color: var(--si-primary-dark) !important;
//                     }
//                 }

//                 .si-details-modal {
//                     max-width: 520px !important;
//                     border-color: color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
//                     border-radius: 10px !important;
//                     background: var(--si-card) !important;
//                     color: var(--si-text) !important;
//                 }

//                 .si-modal-header {
//                     padding: 12px 16px !important;
//                     border-bottom-color: var(--si-border) !important;
//                     background: var(--si-primary-soft) !important;
//                 }

//                 .si-modal-eyebrow {
//                     font-size: 9px !important;
//                     color: var(--si-primary-dark) !important;
//                 }
//                 .si-modal-header h2 {
//                     font-size: 13px !important;
//                     color: var(--si-text) !important;
//                 }
//                 .si-modal-header p,
//                 .si-detail-item span {
//                     font-size: 10px !important;
//                     color: var(--si-muted) !important;
//                 }
//                 .si-modal-close {
//                     width: 26px !important;
//                     height: 26px !important;
//                     font-size: 15px !important;
//                     border: 1px solid color-mix(in srgb, var(--si-primary) 18%, var(--si-border)) !important;
//                     background: var(--si-card) !important;
//                     color: var(--si-primary-dark) !important;
//                 }
//                 .si-modal-close:hover {
//                     background: var(--si-primary-soft) !important;
//                 }
//                 .si-details-grid {
//                     padding: 10px 16px !important;
//                     gap: 4px 14px !important;
//                 }
//                 .si-detail-item {
//                     padding: 7px 0 !important;
//                     border-bottom-color: var(--si-border) !important;
//                 }
//                 .si-detail-item strong {
//                     font-size: 11px !important;
//                     color: var(--si-text) !important;
//                 }
//                 .si-modal-footer {
//                     padding: 10px 16px !important;
//                 }
//                 .si-modal-done {
//                     height: 30px !important;
//                     padding: 0 14px !important;
//                     font-size: 11px !important;
//                     border-color: var(--si-primary) !important;
//                     background: var(--si-primary) !important;
//                     color: var(--si-primary-foreground) !important;
//                 }

//                 .si-payment-modal {
//                     max-width: 440px !important;
//                 }

//                 .si-payment-modal-body {
//                     display: grid;
//                     grid-template-columns: repeat(2, minmax(0, 1fr));
//                     gap: 10px 12px;
//                     padding: 14px 16px;
//                 }

//                 .si-payment-modal-body .si-field label {
//                     margin-bottom: 4px;
//                     font-size: 10px;
//                     font-weight: 650;
//                     color: var(--si-muted);
//                 }

//                 .si-payment-modal-body .si-field input,
//                 .si-payment-modal-body .si-field select {
//                     height: 32px;
//                     padding: 0 9px;
//                     font-size: 11px;
//                     border-radius: 6px;
//                     border: 1px solid var(--si-input);
//                     background: var(--si-card);
//                     color: var(--si-text);
//                 }

//                 .si-payment-notes-full {
//                     grid-column: 1 / -1;
//                 }

//                 .si-kbd {
//                     display: inline-flex;
//                     align-items: center;
//                     padding: 1px 5px;
//                     border-radius: 4px;
//                     background: rgba(255, 255, 255, 0.18);
//                     border: 1px solid rgba(255, 255, 255, 0.28);
//                     font-family: inherit;
//                     font-size: 9px;
//                     font-weight: 600;
//                     line-height: 1.3;
//                     letter-spacing: 0.02em;
//                 }

//                 .si-kbd-dark {
//                     background: var(--si-muted-surface);
//                     border-color: var(--si-border);
//                     color: var(--si-muted);
//                 }

//                 .si-payment-trigger-btn:disabled {
//                     opacity: 0.5;
//                     cursor: not-allowed;
//                 }

//                 /* Compact, clean item search dropdown */
//                 .si-item-dropdown {
//                     max-height: 200px !important;
//                     border: 1px solid var(--si-border) !important;
//                     border-radius: 7px !important;
//                     background: var(--si-popover) !important;
//                     box-shadow: 0 8px 20px rgb(25 43 31 / 12%) !important;
//                     scrollbar-width: thin;
//                 }

//                 .si-item-result {
//                     min-height: 28px !important;
//                     padding: 4px 10px !important;
//                     font-size: 10.5px !important;
//                     line-height: 1.3 !important;
//                     border-bottom: 1px solid color-mix(in srgb, var(--si-border) 60%, transparent) !important;
//                     transition: background-color 0.12s ease, color 0.12s ease;
//                 }

//                 .si-item-result:hover:not(:disabled) {
//                     background: var(--si-primary-soft) !important;
//                     color: var(--si-primary-dark) !important;
//                 }

//                 .si-item-result small,
//                 .si-item-dropdown-message {
//                     font-size: 10px !important;
//                     padding: 8px 10px !important;
//                 }

//                 /* Unified custom select dropdown styling */
//                 .si-page select {
//                     appearance: none !important;
//                     -webkit-appearance: none !important;
//                     accent-color: var(--si-primary) !important;
//                     background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2366716b' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
//                     background-repeat: no-repeat !important;
//                     background-position: right 7px center !important;
//                     background-size: 11px 11px !important;
//                     padding-right: 22px !important;
//                     cursor: pointer;
//                 }

//                 .si-page select option {
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-size: 11px;
//                 }

//                 .si-page select option:checked,
//                 .si-page select option:hover {
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                 }

//                 .si-page select:hover:not(:disabled) {
//                     border-color: var(--si-primary) !important;
//                 }

//                 .si-added-payments-list {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 6px;
//                     max-height: 160px;
//                     overflow-y: auto;
//                     padding: 8px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 6px;
//                     background: var(--si-muted-surface);
//                 }

//                 .si-added-payments-heading {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     font-size: 10px;
//                     color: var(--si-muted);
//                 }

//                 .si-added-payments-heading strong {
//                     color: var(--si-primary-dark);
//                     font-size: 11px;
//                 }

//                 .si-added-payment-row {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     gap: 8px;
//                     padding: 6px 8px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 5px;
//                     background: var(--si-card);
//                 }

//                 .si-added-payment-info {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 1px;
//                     min-width: 0;
//                 }

//                 .si-added-payment-info strong {
//                     font-size: 11px;
//                     color: var(--si-text);
//                 }

//                 .si-added-payment-info span {
//                     font-size: 10px;
//                     color: var(--si-muted);
//                     white-space: nowrap;
//                     overflow: hidden;
//                     text-overflow: ellipsis;
//                 }

//                 .si-added-payment-right {
//                     display: flex;
//                     align-items: center;
//                     gap: 8px;
//                     flex-shrink: 0;
//                 }

//                 .si-added-payment-right strong {
//                     font-size: 11px;
//                     color: var(--si-text);
//                     font-variant-numeric: tabular-nums;
//                 }

//                 .si-added-payment-remove {
//                     display: inline-flex;
//                     align-items: center;
//                     justify-content: center;
//                     width: 20px;
//                     height: 20px;
//                     border: 1px solid #e7b8b8;
//                     border-radius: 4px;
//                     background: #fff7f7;
//                     color: #b42318;
//                     font-size: 13px;
//                     line-height: 1;
//                     cursor: pointer;
//                 }

//                 .si-added-payment-remove:hover {
//                     background: #feecec;
//                 }

//                 .si-serial-modal {
//                     max-width: 920px !important;
//                     width: 94vw !important;
//                     max-height: 88vh !important;
//                 }

//                 .si-serial-body {
//                     display: flex;
//                     flex-direction: column;
//                     gap: 10px;
//                     padding: 12px 16px;
//                 }

//                 .si-serial-find-row,
//                 .si-serial-load-bar,
//                 .si-serial-summary-row {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     gap: 10px;
//                 }

//                 .si-serial-find-row label {
//                     font-size: 11px;
//                     font-weight: 700;
//                     color: var(--si-text);
//                 }

//                 .si-serial-find-row input,
//                 .si-serial-load-group input,
//                 .si-serial-req-box input,
//                 .si-serial-summary-row input {
//                     height: 26px;
//                     padding: 0 8px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 5px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-size: 11px;
//                     outline: none;
//                 }

//                 .si-serial-find-row input {
//                     flex: 1;
//                 }

//                 .si-serial-table-wrap {
//                     max-height: 210px;
//                     min-height: 150px;
//                     overflow-y: auto;
//                     border: 1px solid var(--si-border);
//                     border-radius: 6px;
//                     scrollbar-width: thin;
//                 }

//                 .si-serial-load-group {
//                     display: flex;
//                     align-items: center;
//                     gap: 6px;
//                     flex: 1;
//                 }

//                 .si-serial-load-group input {
//                     flex: 1;
//                 }

//                 .si-serial-req-box,
//                 .si-serial-summary-row > div {
//                     display: flex;
//                     align-items: center;
//                     gap: 6px;
//                     font-size: 10.5px;
//                     font-weight: 600;
//                     color: var(--si-muted);
//                 }

//                 .si-serial-req-box input,
//                 .si-serial-summary-row input {
//                     width: 80px;
//                     text-align: right;
//                     background: var(--si-muted-surface);
//                 }

//                 .si-serial-summary-row {
//                     justify-content: flex-end;
//                 }

//                 .si-grid-center {
//                     text-align: center;
//                 }

//                 .si-grid-checkbox {
//                     width: 14px;
//                     height: 14px;
//                     accent-color: var(--si-primary);
//                     cursor: pointer;
//                 }

//                 .si-grid-btn {
//                     height: 24px;
//                     padding: 0 8px;
//                     border: 1px solid var(--si-border);
//                     border-radius: 4px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-family: inherit;
//                     font-size: 10px;
//                     font-weight: 650;
//                     cursor: pointer;
//                     white-space: nowrap;
//                 }

//                 .si-grid-btn:hover {
//                     border-color: var(--si-primary);
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                 }

//                 .si-grid-select,
//                 .si-grid-input {
//                     height: 22px;
//                     padding: 0 4px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 4px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-family: inherit;
//                     font-size: 10px;
//                     outline: none;
//                 }

//                 .si-grid-select {
//                     width: 72px;
//                     min-width: 0;
//                     max-width: 76px;
//                 }

//                 .si-grid-select-sm {
//                     width: 58px;
//                     min-width: 0;
//                     max-width: 62px;
//                 }

//                 .si-grid-input {
//                     width: 66px;
//                 }

//                 .si-items-table-scroll {
//                     overflow-x: hidden !important;
//                     overflow-y: auto !important;
//                 }

//                 .si-items-dynamic-table {
//                     width: 100% !important;
//                     min-width: 0 !important;
//                     table-layout: auto;
//                 }

//                 .si-items-dynamic-table th,
//                 .si-items-dynamic-table td {
//                     padding: 5px 4px !important;
//                     text-align: center !important;
//                     vertical-align: middle !important;
//                     font-size: 10px !important;
//                     white-space: nowrap;
//                 }

//                 .si-item-details-modal {
//                     max-width: 520px !important;
//                 }

//                 .si-label-trigger {
//                     display: inline-flex;
//                     align-items: center;
//                     gap: 4px;
//                     padding: 0;
//                     border: 0;
//                     background: transparent;
//                     color: var(--si-primary-dark);
//                     font-family: inherit;
//                     font-size: inherit;
//                     font-weight: 700;
//                     cursor: pointer;
//                     text-decoration: underline;
//                     text-underline-offset: 2px;
//                 }

//                 .si-label-trigger:hover {
//                     color: var(--si-primary);
//                 }

//                 .si-clickable-input {
//                     cursor: pointer !important;
//                 }

//                 .si-clickable-input:hover {
//                     border-color: var(--si-primary) !important;
//                 }

//                 .si-modal-backdrop-top {
//                     z-index: 1100 !important;
//                 }

//                 .si-invoice-list-modal {
//                     max-width: 480px !important;
//                 }

//                 .si-invoice-list-search-wrap {
//                     padding: 10px 16px 8px;
//                     border-bottom: 1px solid var(--si-border);
//                     background: var(--si-card);
//                 }

//                 .si-invoice-list-search {
//                     width: 100%;
//                     height: 30px;
//                     padding: 0 10px;
//                     border: 1px solid var(--si-input);
//                     border-radius: 6px;
//                     background: var(--si-card);
//                     color: var(--si-text);
//                     font-family: inherit;
//                     font-size: 11px;
//                     outline: none;
//                 }

//                 .si-invoice-list-search:focus {
//                     border-color: var(--si-primary);
//                     box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent);
//                 }

//                 .si-invoice-list-scroll {
//                     max-height: 260px;
//                     overflow-y: auto;
//                     scrollbar-width: thin;
//                 }

//                 .si-invoice-list-table {
//                     width: 100%;
//                     min-width: 0 !important;
//                 }

//                 .si-invoice-list-table th,
//                 .si-invoice-list-table td {
//                     padding: 7px 12px !important;
//                     text-align: center !important;
//                     font-size: 11px !important;
//                 }

//                 .si-invoice-list-table tbody tr {
//                     cursor: pointer;
//                     transition: background-color 0.12s ease;
//                 }

//                 .si-invoice-list-table tbody tr:hover td {
//                     background: var(--si-primary-soft) !important;
//                 }

//                 .si-invoice-row-selected td {
//                     background: color-mix(in srgb, var(--si-primary) 16%, var(--si-card)) !important;
//                     color: var(--si-primary-dark) !important;
//                 }

//                 .si-invoice-list-footer {
//                     gap: 8px;
//                 }

//                 .si-modal-cancel {
//                     height: 30px !important;
//                     padding: 0 14px !important;
//                     border-radius: 7px;
//                     font-size: 11px !important;
//                     font-weight: 650;
//                     cursor: pointer;
//                 }

//                 .si-modal-done:disabled {
//                     opacity: 0.5;
//                     cursor: not-allowed;
//                 }

//                 .si-items-dynamic-table .si-item-action-header,
//                 .si-items-dynamic-table .si-item-action-cell {
//                     position: sticky !important;
//                     right: 0 !important;
//                     z-index: 3 !important;
//                     background: var(--si-card) !important;
//                     box-shadow: -4px 0 8px rgb(25 43 31 / 5%);
//                 }

//                 .si-items-dynamic-table .si-item-action-header {
//                     z-index: 5 !important;
//                     background: var(--si-primary-dark) !important;
//                     color: #ffffff !important;
//                 }

//                 .si-item-delete-icon-btn {
//                     width: 24px !important;
//                     min-width: 24px !important;
//                     min-height: 24px !important;
//                     height: 24px !important;
//                     padding: 0 !important;
//                 }

//                 .si-grid-input-num {
//                     width: 46px;
//                     text-align: center;
//                     font-variant-numeric: tabular-nums;
//                 }

//                 .si-qty-stepper {
//                     display: inline-flex;
//                     align-items: center;
//                     justify-content: center;
//                     border: 1px solid var(--si-input);
//                     border-radius: 4px;
//                     background: var(--si-card);
//                     overflow: hidden;
//                 }

//                 .si-qty-btn {
//                     display: inline-flex;
//                     align-items: center;
//                     justify-content: center;
//                     width: 22px;
//                     height: 22px;
//                     border: 0;
//                     background: var(--si-muted-surface);
//                     color: var(--si-text);
//                     font-size: 12px;
//                     font-weight: 700;
//                     line-height: 1;
//                     cursor: pointer;
//                     transition: background-color 0.14s ease, color 0.14s ease;
//                 }

//                 .si-qty-btn:hover {
//                     background: var(--si-primary-soft);
//                     color: var(--si-primary-dark);
//                 }

//                 .si-grid-input-qty {
//                     width: 38px !important;
//                     height: 22px !important;
//                     padding: 0 2px !important;
//                     border: 0 !important;
//                     border-left: 1px solid var(--si-border) !important;
//                     border-right: 1px solid var(--si-border) !important;
//                     border-radius: 0 !important;
//                     text-align: center;
//                     font-variant-numeric: tabular-nums;
//                 }

//                 .si-grid-input-qty:focus {
//                     box-shadow: none !important;
//                 }

//                 .si-grid-desc {
//                     max-width: 180px;
//                     overflow: hidden;
//                     text-overflow: ellipsis;
//                 }

//                 .si-grid-select:focus,
//                 .si-grid-input:focus {
//                     border-color: var(--si-primary);
//                     box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
//                 }


//                 /* Copy From document list */
//                 .si-document-results {
//                     min-width: 0;
//                     margin-top: 4px;
//                 }

//                 .si-document-results-heading {
//                     display: flex;
//                     align-items: center;
//                     justify-content: space-between;
//                     gap: 10px;
//                     margin-bottom: 8px;
//                     color: var(--si-text);
//                     font-size: 11px;
//                 }

//                 .si-document-results-heading span {
//                     color: var(--si-muted);
//                     font-size: 10px;
//                     font-weight: 500;
//                 }

//                 .si-document-state {
//                     display: flex;
//                     align-items: center;
//                     justify-content: center;
//                     min-height: 90px;
//                     padding: 14px;
//                     border: 1px dashed var(--si-border);
//                     border-radius: 8px;
//                     color: var(--si-muted);
//                     background: var(--si-card);
//                     font-size: 11px;
//                     text-align: center;
//                 }

//                 .si-document-error {
//                     color: #b42318;
//                     border-color: #f2b8b5;
//                     background: #fff7f6;
//                 }

//                 .si-document-spinner {
//                     width: 14px;
//                     height: 14px;
//                     margin-right: 8px;
//                     border: 2px solid var(--si-border);
//                     border-top-color: var(--si-primary);
//                     border-radius: 50%;
//                     animation: si-document-spin .7s linear infinite;
//                 }

//                 @keyframes si-document-spin {
//                     to { transform: rotate(360deg); }
//                 }

//                 .si-document-table-wrap {
//                     max-height: 310px;
//                     overflow: auto;
//                     border: 1px solid var(--si-border);
//                     border-radius: 8px;
//                     background: var(--si-card);
//                 }

//                 .si-document-table {
//                     width: 100%;
//                     border-collapse: separate;
//                     border-spacing: 0;
//                     font-size: 10px;
//                 }

//                 .si-document-table th,
//                 .si-document-table td {
//                     max-width: 220px;
//                     padding: 8px 10px;
//                     border-bottom: 1px solid var(--si-border);
//                     color: var(--si-text);
//                     text-align: left;
//                     white-space: nowrap;
//                     overflow: hidden;
//                     text-overflow: ellipsis;
//                 }

//                 .si-document-table th {
//                     position: sticky;
//                     top: 0;
//                     z-index: 1;
//                     background: var(--si-bg);
//                     color: var(--si-muted);
//                     font-weight: 700;
//                 }

//                 .si-document-table tbody tr {
//                     cursor: pointer;
//                 }

//                 .si-document-table tbody tr:hover,
//                 .si-document-table tbody tr.si-document-selected {
//                     background: var(--si-primary-soft);
//                 }

//                 .si-document-selected-info {
//                     padding: 8px 10px;
//                     border-radius: 7px;
//                     background: var(--si-primary-soft);
//                     color: var(--si-text);
//                     font-size: 10px;
//                 }
//                      @media (min-width: 761px) {
//     .si-page {
//         height: calc(100dvh - 70px) !important;
//         min-height: 0 !important;
//         max-height: calc(100dvh - 70px) !important;
//         overflow-y: auto !important;
//         overflow-x: hidden !important;
//         margin: 0 !important;
//     }
// }

//             `}</style>
//         </div>
//     );
// }

"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import type { CreateBusinessTransactionInput } from "@/types/pos";
import {
    getCustomerCodes,
    getCustomerDetails,
    type SalesInvoiceCustomerDetails,
    type GSTTypeOption,
    type PlaceOfSupplyOption,
    searchItems,
    TaxCodeOption,
    FinanceTypeOption,
} from "@/services/api";
import { API_ROUTES } from "@/constants/api-routes";
import { getDeliveryWarehouses, type DeliveryWarehouse } from "@/services/common-api";
import ThemePopup from "../ui/ThemePopup";

interface CustomerCodeOption {
    custId: string;
}

function normalizeCustomerDetails(value: unknown): SalesInvoiceCustomerDetails {
    const raw = (value ?? {}) as Record<string, unknown>;

    const read = (camel: string, pascal: string): string | null => {
        const result = raw[camel] ?? raw[pascal];
        return result === null || result === undefined ? null : String(result);
    };

    const balanceValue = raw.balance ?? raw.Balance;
    const balance =
        balanceValue === null || balanceValue === undefined || balanceValue === ""
            ? 0
            : Number(balanceValue);

    return {
        CardCode: read("cardCode", "CardCode") ?? "",
        CardName: read("cardName", "CardName") ?? "",
        County: read("county", "County"),
        Street: read("street", "Street"),
        Block: read("block", "Block"),
        ZipCode: read("zipCode", "ZipCode"),
        PANNo: read("panNo", "PANNo"),
        GSTinNo: read("gsTinNo", "GSTinNo"),
        GSTType: read("gstType", "GSTType"),
        PlaceSupply: read("placeSupply", "PlaceSupply"),
        City: read("city", "City"),
        State: read("state", "State"),
        Country: read("country", "Country"),
        Balance: Number.isFinite(balance) ? balance : 0,
    };
}
interface InvoiceList {
    rowId: string;
    docEntry: string;
    docNum: string;
}
interface SalesInvoicePageProps {
    currentDate: string;
    userId: string;
    onCancel: () => void;
    onSave: (input: CreateBusinessTransactionInput) => void | Promise<void>;
}

export default function SalesInvoicePage({
    currentDate,
    userId,
    onCancel,
}: SalesInvoicePageProps) {
    const [customerCode, setCustomerCode] = useState("");
    const searchRequestId = useRef(0);
    const selectedCustomerCodeRef = useRef("");

    const [customerDetails, setCustomerDetails] =
        useState<SalesInvoiceCustomerDetails | null>(null);

    const [invoiceDate, setInvoiceDate] = useState(currentDate);
    const [amount, setAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("Cash");
    const [notes, setNotes] = useState("");
    const [transType, setTransType] = useState("");
    const [invoiceList, setInvoiceList] = useState<InvoiceList[]>([]);
    // Item search UI state. API integration can be added without changing this layout.
    const [itemSearchBy, setItemSearchBy] = useState("Item");
    const [itemSearchText, setItemSearchText] = useState("");
    const [showItemDropdown, setShowItemDropdown] = useState(false);
    const [itemSuggestions, setItemSuggestions] = useState<any[]>([]);
    const [searchingItems, setSearchingItems] = useState(false);
    const [loadingSelectedItem, setLoadingSelectedItem] = useState(false);
    const [itemSelectionError, setItemSelectionError] = useState("");
    const itemRequestId = useRef(0);
    const [selectedSalesEmployee, setSelectedSalesEmployee] = useState("");
    const [taxCode, setTaxCode] = useState<TaxCodeOption[]>([]);
    const [financeType, setFinanceType] = useState<FinanceTypeOption[]>([]);
    const [creditType, setCreditType] = useState<string[]>([]);
    const [approvalList, setApprovalList] = useState<{ descr: string }[]>([]);
    const [popup, setPopup] = useState({
        open: false,
        message: "",
        type: "info" as "success" | "error" | "warning" | "info",
    });

    const showPopup = (
        message: string,
        type: "success" | "error" | "warning" | "info" = "info"
    ) => {
        setPopup({ open: true, message, type });
    };
    type InvoiceItemRow = Record<string, any> & {
        code: string;
        description: string;
        quantity: number;
        price: number;
    };
    // const [salesEmployees, setSalesEmployees] = useState<
    //     Array<{ Code: string; Name: string }>
    // >([]);
    const [salesEmployees, setSalesEmployees] = useState<string[]>([])
    const [insType, setInsType] = useState<string[]>([]);
    const [deliveryWarehouses, setDeliveryWarehouses] = useState<DeliveryWarehouse[]>([]);
    const [selectedItems, setSelectedItems] = useState<InvoiceItemRow[]>([]);
    const recalculateTotals = async (rows: any[]) => {
        try {
            const requestData = {
                Rows: rows,
                DiscountPercent: documentTotals.discountPercent,
                DiscountValue: documentTotals.discountValue,
                DocumentMode: "SalesInvoice",
            };

            const response = await axios.post(
                API_ROUTES.calculateTotals,
                requestData
            );

            const result = response.data?.data ?? response.data;

            if (result?.success === false || result?.Success === false) {
                throw new Error(result?.message ?? "Total calculation failed.");
            }

            const totals = result?.totals ?? result?.Totals ?? result;

            setDocumentTotals({
                totalBeforeDiscount: Number(totals.totalBeforeDiscount ?? totals.TotalBeforeDiscount ?? 0),
                discountPercent: Number(totals.discountPercent ?? totals.DiscountPercent ?? 0),
                discountValue: Number(totals.discountValue ?? totals.DiscountValue ?? 0),
                tax: Number(totals.tax ?? totals.Tax ?? 0),
                rounding: Number(totals.rounding ?? totals.Rounding ?? 0),
                documentTotal: Number(totals.documentTotal ?? totals.DocumentTotal ?? 0),
                balanceDue: Number(totals.balanceDue ?? totals.BalanceDue ?? 0),
            });

        } catch (error) {
            console.error("Calculate Totals Error:", error);
        }
    };

    // const handleRowChange = async (
    //     index: number,
    //     key: string,
    //     value: any
    // ) => {
    //     const updatedRows = selectedItems.map((row: any, rowIndex: number) => {
    //         if (rowIndex !== index) return row;

    //         const updated = { ...row };

    //         if (key === "Quantity" || key === "quantity") {
    //             const qty = Number(value) || 0;

    //             updated.quantity = qty;
    //             updated.Quantity = qty;
    //         } else {
    //             updated[key] = value;
    //         }

    //         return updated;
    //     });

    //     setSelectedItems(updatedRows);

    //     // Recalculate totals when quantity, price or discount changes.
    //     if (
    //         ["Quantity", "quantity", "Price", "price", "Discount", "discount", "Tax", "tax"]
    //             .includes(key)
    //     ) {
    //         await recalculateTotals(updatedRows);
    //     }
    // };

    const totalsRequestId = useRef(0);

    const [totalsLoading, setTotalsLoading] = useState(false);

    const callCalculateTotals = async (
        rows: InvoiceItemRow[],
        discountPerc: string = discountPercent,
        discountAmt: string = discountAmount,
        paymentRows = addedPayments
    ) => {
        const requestId = ++totalsRequestId.current;

        try {
            setTotalsLoading(true);

            const requestData = {
                CardCode: customerDetails?.CardCode ?? customerCode,

                Rows: rows,

                DiscountPercent: Number(discountPerc) || 0,

                // IMPORTANT: ASP.NET property is DiscountValue,
                // not DiscountAmount.
                DiscountValue: Number(discountAmt) || 0,

                DocMod: "SalesInvoice",

                PaymentRows: paymentRows.map(payment => ({
                    Type: payment.paymentDetails.Type,
                    Amount: Number(payment.amount) || 0
                }))
            };

            const response = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/SalesOrder/CalculateTotals`,
                requestData
            );

            // Ignore outdated API responses.
            if (requestId !== totalsRequestId.current) return;

            const result =
                response.data?.data ??
                response.data?.Data ??
                response.data;

            if (
                result?.success === false ||
                result?.Success === false
            ) {
                throw new Error(
                    result?.message ??
                    result?.Message ??
                    "Total calculation failed."
                );
            }

            const totals =
                result?.totals ??
                result?.Totals ??
                result;

            const updatedTotals = {
                totalBeforeDiscount: Number(
                    totals.totalBeforeDiscount ??
                    totals.TotalBeforeDiscount ?? 0
                ),

                discountPercent: Number(
                    totals.discountPercent ??
                    totals.DiscountPercent ?? 0
                ),

                discountValue: Number(
                    totals.discountValue ??
                    totals.DiscountValue ?? 0
                ),

                tax: Number(
                    totals.tax ??
                    totals.Tax ?? 0
                ),

                rounding: Number(
                    totals.rounding ??
                    totals.Rounding ?? 0
                ),

                documentTotal: Number(
                    totals.documentTotal ??
                    totals.DocumentTotal ?? 0
                ),

                balanceDue: Number(
                    totals.balanceDue ??
                    totals.BalanceDue ?? 0
                )
            };

            setDocumentTotals(updatedTotals);

        } catch (error) {
            console.error("CalculateTotals API error:", error);

        } finally {
            if (requestId === totalsRequestId.current) {
                setTotalsLoading(false);
            }
        }
    };



    const handleRowChange = async (
        index: number,
        key: string,
        value: any
    ) => {
        const updatedRows = selectedItems.map(
            (row, rowIndex) => {
                if (rowIndex !== index) return row;

                const updated = { ...row };

                updated[key] = value;

                if (
                    key === "Quantity" ||
                    key === "quantity"
                ) {
                    updated.Quantity = Number(value) || 0;
                    updated.quantity = Number(value) || 0;
                }

                return updated;
            }
        );

        setSelectedItems(updatedRows);

        const calculationFields = [
            "Quantity",
            "quantity",
            "Price",
            "price",
            "Tax",
            "tax",
            "Discount",
            "discount",
            "Cumulative",
            "cumulative"
        ];

        if (calculationFields.includes(key)) {
            await callCalculateTotals(updatedRows);
        }
    };

    const handleUpdateItemField = (
        rowIndex: number,
        key: string,
        value: unknown
    ) => {
        const updatedRows = selectedItems.map(
            (row, index) => {
                if (index !== rowIndex) return row;

                const updated: InvoiceItemRow = {
                    ...row,
                    [key]: value
                };

                if (
                    key === "Quantity" ||
                    key === "quantity"
                ) {
                    updated.quantity = Number(value) || 0;
                    updated.Quantity = Number(value) || 0;
                }

                return updated;
            }
        );

        setSelectedItems(updatedRows);

        if (
            [
                "Quantity",
                "quantity",
                "Price",
                "price",
                "Tax",
                "tax",
                "Cumulative",
                "cumulative"
            ].includes(key)
        ) {
            void callCalculateTotals(updatedRows);
        }
    };

    const [documentTotals, setDocumentTotals] = useState({
        totalBeforeDiscount: 0,
        discountPercent: 0,
        discountValue: 0,
        tax: 0,
        rounding: 0,
        documentTotal: 0,
        balanceDue: 0,
    });
    const invoiceVisibleColumnDefinitions = [
        { key: "chkwrty", label: "Warranty", aliases: ["chkwrty", "Warranty", "BaseItem"] },
        { key: "SalesEmployee", label: "Sales Employee", aliases: ["SalesEmployee", "salesEmployee"] },
        { key: "DONum", label: "DO Number", aliases: ["DONum", "DONumber", "doNum"] },
        { key: "btnView", label: "View", aliases: ["btnView", "View"] },
        { key: "InvoiceNumber", label: "Invoice Number", aliases: ["InvoiceNumber", "invoiceNumber"] },
        { key: "InsAmt", label: "Insurance Amount", aliases: ["InsAmt", "insAmt"] },
        { key: "InvDE", label: "Invoice Details", aliases: ["InvDE", "invDE"] },
        { key: "SITypeCmb", label: "Invoice Type", aliases: ["SITypeCmb", "SIType", "siTypeCmb"] },
        { key: "DelWarehouse", label: "Delivery Warehouse", aliases: ["DelWarehouse", "DeliveryWarehouse", "delWarehouse"] },
        { key: "Description", label: "Description", aliases: ["Description", "ItemName", "ItemDescription", "description"] },
        { key: "MRP", label: "MRP", aliases: ["MRP", "mrp"] },
        { key: "Price", label: "Floor Price", aliases: ["Price", "price", "UnitPrice"] },
        { key: "AgeDays", label: "Age Days", aliases: ["AgeDays", "ageDays"] },
        { key: "Cumulative", label: "Cumulative", aliases: ["Cumulative", "cumulative"] },
        { key: "Quantity", label: "Quantity", aliases: ["Quantity", "quantity"] },
        { key: "InStock", label: "In Stock", aliases: ["InStock", "Instock", "inStock"] },
        { key: "BranchStock", label: "Branch Stock", aliases: ["BranchStock", "Branchstock", "branchStock"] },
        { key: "FreeText", label: "Free Text", aliases: ["FreeText", "freeText"] },
    ];

    const getItemColumnSourceKey = (row: InvoiceItemRow, key: string) => {
        const definition = invoiceVisibleColumnDefinitions.find((column) => column.key === key);
        const aliases = definition?.aliases ?? [key];
        const rowKeys = Object.keys(row);
        return aliases.find((alias) => rowKeys.some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase()))
            ?? rowKeys.find((rowKey) => rowKey.toLowerCase() === key.toLowerCase());
    };

    const itemGridColumns = useMemo(() => {
        const firstRow = selectedItems[0];
        if (!firstRow) return ["Description", "MRP", "Price", "AgeDays", "Cumulative", "Quantity", "InStock", "BranchStock"];

        return invoiceVisibleColumnDefinitions
            .filter((column) => {
                // Keep only columns actually supplied by the item-details API.
                // Product/LineId/Tax/Discount and other legacy-hidden fields never appear here.
                return column.aliases.some((alias) =>
                    Object.keys(firstRow).some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase())
                );
            })
            .map((column) => column.key);
    }, [selectedItems]);

    const getItemColumnLabel = (key: string) =>
        invoiceVisibleColumnDefinitions.find((column) => column.key === key)?.label ?? key;

    const getItemColumnValue = (row: InvoiceItemRow, key: string) => {
        const sourceKey = getItemColumnSourceKey(row, key);
        const value = sourceKey ? row[sourceKey] : undefined;
        if (value === null || value === undefined || value === "") return "—";
        if (typeof value === "boolean") return value ? "Yes" : "No";
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
    };

    const handleDeleteItem = (rowIndex: number) => {
        setActiveItemIndex((current) => {
            if (current === null) return null;
            if (current === rowIndex) return null;
            return current > rowIndex ? current - 1 : current;
        });
        setSelectedItems((previous) =>
            previous.filter((_, index) => index !== rowIndex)
        );
    };

    const [gstTypes, setGstTypes] = useState<GSTTypeOption[]>([]);
    const [placeOfSupplyOptions, setPlaceOfSupplyOptions] = useState<PlaceOfSupplyOption[]>([]);
    const [selectedGSTType, setSelectedGSTType] = useState("");
    const [selectedPlaceOfSupply, setSelectedPlaceOfSupply] = useState("");
    const [loadingDropdowns, setLoadingDropdowns] = useState(false);
    const [dropdownError, setDropdownError] = useState("");

    const [suggestions, setSuggestions] = useState<CustomerCodeOption[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const [searching, setSearching] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [customerError, setCustomerError] = useState("");
    const [saving, setSaving] = useState(false);
    const [showCustomerDetails, setShowCustomerDetails] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showSerialModal, setShowSerialModal] = useState(false);
    const [serialFindQuery, setSerialFindQuery] = useState("");
    const [serialSelectedIdx, setSerialSelectedIdx] = useState<number>(0);
    const [serialLoadInput, setSerialLoadInput] = useState("");
    const [serialDraftMap, setSerialDraftMap] = useState<Record<number, Array<{
        serialNo: string;
        quantity: number;
        warehouse: string;
        agingDays: number;
        selected: boolean;
        SysNumber?: number | string | null;
        BinEntry?: number | string | null;
        InDate?: string | null;
        ItemCode?: string;
        WhsCode?: string;
        ScanNo?: string;
        RowNo?: string;
        ManageBy?: string;
    }>>>({});
    const [serialHeaderRows, setSerialHeaderRows] = useState<Record<string, any>[]>([]);
    const [serialHeaderLoading, setSerialHeaderLoading] = useState(false);
    const [serialDetailLoading, setSerialDetailLoading] = useState(false);
    const [serialScanLoading, setSerialScanLoading] = useState(false);
    const [serialError, setSerialError] = useState("");
    const serialHeaderRequestId = useRef(0);
    const serialDetailRequestId = useRef(0);
    const [serialSearchSuggestions, setSerialSearchSuggestions] = useState<any[]>([]);
    const [serialSearchLoading, setSerialSearchLoading] = useState(false);
    const [serialConfirmLoading, setSerialConfirmLoading] = useState(false);
    const [pendingOldStockPayload, setPendingOldStockPayload] = useState<Record<string, any> | null>(null);

    const unwrapSerialResponse = (responseData: any): any => {
        let value = responseData;
        for (let depth = 0; depth < 5; depth += 1) {
            if (!value || typeof value !== "object" || Array.isArray(value)) break;
            const nested =
                value.data ?? value.Data ?? value.result ?? value.Result ??
                value.payload ?? value.Payload;
            if (nested === undefined || nested === value) break;
            value = nested;
        }
        return value;
    };

    const getSerialResponseRows = (responseData: any): any[] => {
        const value = unwrapSerialResponse(responseData);
        if (Array.isArray(value)) return value;
        const rows =
            value?.rows ?? value?.Rows ??
            value?.items ?? value?.Items ??
            value?.serials ?? value?.Serials ??
            value?.serialDetails ?? value?.SerialDetails ??
            value?.details ?? value?.Details;
        return Array.isArray(rows) ? rows : [];
    };

    const getSerialHeaderValue = (header: Record<string, any>, ...keys: string[]) => {
        for (const key of keys) {
            const value = header?.[key];
            if (value !== null && value !== undefined && value !== "") return value;
        }
        return "";
    };

    const getSerialActionRequest = (
        header: Record<string, any>,
        action: "2" | "3" | "4",
        searchText = ""
    ) => ({
        ItemCode: String(getSerialHeaderValue(header, "ItemCode", "itemCode", "Product", "code")).trim(),
        WhsCode: String(getSerialHeaderValue(header, "WhsCode", "whsCode", "Warehouse", "warehouse", "DelWarehouse")).trim(),
        LineNo: String(getSerialHeaderValue(
            header, "LineNo", "lineNo", "LineNum", "lineNum", "__sourceRowIndex"
        ) ?? ""),
        BinEntry: String(getSerialHeaderValue(header, "BinEntry", "binEntry") || "0"),
        DocType: String(getSerialHeaderValue(header, "DocType", "docType") || "SalesInvoice"),
        BaseEntry: String(getSerialHeaderValue(header, "BaseEntry", "baseEntry") || "0"),
        DSDocEntry: String(getSerialHeaderValue(header, "DSDocEntry", "dsDocEntry") || ""),
        SearchText: searchText,
        Action: action,
    });

    // Action 4 loads the available serials. The API performs the VB.NET
    // bin-detail Action 1 first, then retrieves the serial list.
    const loadSerialDetailsForHeader = async (
        headerRow: Record<string, any>,
        headerIndex: number
    ) => {
        const requestId = ++serialDetailRequestId.current;
        const itemCode = String(getSerialHeaderValue(
            headerRow, "ItemCode", "itemCode", "Product", "code"
        )).trim();
        const warehouse = String(getSerialHeaderValue(
            headerRow, "WhsCode", "whsCode", "Warehouse", "warehouse", "DelWarehouse"
        )).trim();

        if (!itemCode || !warehouse) {
            setSerialDraftMap((previous) => ({ ...previous, [headerIndex]: [] }));
            setSerialError("The selected serial header does not contain ItemCode or Warehouse.");
            return;
        }

        try {
            setSerialDetailLoading(true);
            setSerialError("");
            setSerialSearchSuggestions([]);
            debugger;
            const response = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
                getSerialActionRequest(headerRow, "4")
            );

            if (requestId !== serialDetailRequestId.current) return;

            const result = unwrapSerialResponse(response.data);
            if (result?.success === false || result?.Success === false) {
                throw new Error(
                    result?.message ?? result?.Message ?? "Unable to load serial details."
                );
            }

            const apiRows = getSerialResponseRows(response.data);
            const mappedSerials = apiRows.map((row: any) => ({
                serialNo: String(
                    row.DistNumber ?? row.distNumber ??
                    row.SerialNo ?? row.serialNo ??
                    row.DistNumber1 ?? ""
                ).trim(),
                quantity: Number(row.Quantity ?? row.quantity ?? 1) || 1,
                warehouse: String(
                    row.WhsCode ?? row.whsCode ??
                    row.Warehouse ?? row.warehouse ?? warehouse
                ),
                agingDays: Number(
                    row.AgingDays ?? row.agingDays ?? row.AgeDays ?? row.ageDays ?? 0
                ) || 0,
                // Serial numbers must be explicitly selected by the user.
                selected: false,
                SysNumber: row.SysNumber ?? row.sysNumber ?? null,
                BinEntry: row.BinEntry ?? row.binEntry ?? null,
                InDate: row.InDate ?? row.inDate ?? null,
                ItemCode: row.ItemCode ?? row.itemCode ?? itemCode,
                WhsCode: row.WhsCode ?? row.whsCode ?? warehouse,
            })).filter((row: any) => row.serialNo);

            setSerialDraftMap((previous) => ({
                ...previous,
                [headerIndex]: mappedSerials,
            }));
        } catch (error: any) {
            if (requestId !== serialDetailRequestId.current) return;
            console.error("GetSerialDetails Action 4 API Error:", error);
            setSerialDraftMap((previous) => ({
                ...previous,
                [headerIndex]: [],
            }));
            setSerialError(
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.message ??
                "Unable to load serial details."
            );
        } finally {
            if (requestId === serialDetailRequestId.current) {
                setSerialDetailLoading(false);
            }
        }
    };

    // Action 2 is the VB.NET serial-search suggestion flow.
    useEffect(() => {
        const activeHeader = serialHeaderRows[serialSelectedIdx];
        const searchText = serialLoadInput.trim();
        if (!showSerialModal || !activeHeader || searchText.length < 2) {
            setSerialSearchSuggestions([]);
            setSerialSearchLoading(false);
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            try {
                setSerialSearchLoading(true);
                const response = await axios.post(
                    `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
                    getSerialActionRequest(activeHeader, "2", searchText)
                );
                if (cancelled) return;

                const result = unwrapSerialResponse(response.data);
                if (result?.success === false || result?.Success === false) {
                    throw new Error(result?.message ?? result?.Message ?? "Serial search failed.");
                }

                const rows = getSerialResponseRows(response.data).map((row: any) => ({
                    serialNo: String(
                        row.DistNumber ?? row.distNumber ??
                        row.SerialNo ?? row.serialNo ?? row.DistNumber1 ?? ""
                    ).trim(),
                    quantity: Number(row.Quantity ?? row.quantity ?? 1) || 1,
                    warehouse: String(
                        row.WhsCode ?? row.whsCode ??
                        row.Warehouse ?? row.warehouse ??
                        getSerialHeaderValue(activeHeader, "WhsCode", "whsCode", "Warehouse", "warehouse")
                    ),
                    agingDays: Number(row.AgingDays ?? row.agingDays ?? row.AgeDays ?? row.ageDays ?? 0) || 0,
                    SysNumber: row.SysNumber ?? row.sysNumber ?? null,
                    BinEntry: row.BinEntry ?? row.binEntry ?? null,
                    InDate: row.InDate ?? row.inDate ?? null,
                    ItemCode: row.ItemCode ?? row.itemCode ??
                        getSerialHeaderValue(activeHeader, "ItemCode", "itemCode"),
                    WhsCode: row.WhsCode ?? row.whsCode ??
                        getSerialHeaderValue(activeHeader, "WhsCode", "whsCode", "Warehouse", "warehouse"),
                })).filter((row: any) => row.serialNo);

                setSerialSearchSuggestions(rows);
            } catch (error) {
                if (!cancelled) {
                    console.error("Serial search Action 2 API Error:", error);
                    setSerialSearchSuggestions([]);
                }
            } finally {
                if (!cancelled) setSerialSearchLoading(false);
            }
        }, 250);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [serialLoadInput, serialSelectedIdx, serialHeaderRows, showSerialModal]);

    const addSerialToDraft = (serial: Record<string, any>, headerIndex = serialSelectedIdx) => {
        const serialNo = String(
            serial.serialNo ?? serial.DistNumber ?? serial.distNumber ??
            serial.SerialNo ?? serial.serialNo ?? ""
        ).trim();
        if (!serialNo) return;

        setSerialDraftMap((previous) => {
            const current = previous[headerIndex] ?? [];
            if (current.some((entry) => entry.serialNo.toLowerCase() === serialNo.toLowerCase())) {
                return previous;
            }

            return {
                ...previous,
                [headerIndex]: [
                    ...current,
                    {
                        serialNo,
                        quantity: Number(serial.quantity ?? serial.Quantity ?? 1) || 1,
                        warehouse: String(serial.warehouse ?? serial.WhsCode ?? serial.whsCode ?? ""),
                        agingDays: Number(serial.agingDays ?? serial.AgingDays ?? serial.AgeDays ?? 0) || 0,
                        selected: true,
                        SysNumber: serial.SysNumber ?? serial.sysNumber ?? null,
                        BinEntry: serial.BinEntry ?? serial.binEntry ?? null,
                        InDate: serial.InDate ?? serial.inDate ?? null,
                        ItemCode: serial.ItemCode ?? serial.itemCode ?? "",
                        WhsCode: serial.WhsCode ?? serial.whsCode ?? "",
                    },
                ],
            };
        });
        setSerialSearchSuggestions([]);
        setSerialLoadInput("");
        setSerialError("");
    };

    // Action 1 + Action 4 are executed by GetSerialDetails on the API side.
    // The header API is called first, matching btnARSerial_Click.
    const handleOpenSerialAllocation = async () => {
        if (selectedItems.length === 0) return;

        const requestId = ++serialHeaderRequestId.current;
        serialDetailRequestId.current += 1;

        setSerialFindQuery("");
        setSerialSelectedIdx(0);
        setSerialLoadInput("");
        setSerialSearchSuggestions([]);
        setSerialHeaderRows([]);
        setSerialDraftMap({});
        setSerialError("");
        setSerialHeaderLoading(true);
        setSerialDetailLoading(false);
        setShowSerialModal(true);

        try {
            const requestData = {
                APMode: "SalesInvoice",
                DocMod: "SalesInvoice",
                UserId: userId,
                PlaceSupply: selectedPlaceOfSupply,
                CardCode: customerCode,
                TinNo: "",
                Rows: selectedItems.map((item: any) => ({
                    ...item,
                    PricePolID: String(item.PricePolID ?? "0"),
                    PromoID: String(item.PromoID ?? "0"),
                    BaseEntry: String(item.BaseEntry ?? "0"),
                    BaseLine: String(item.BaseLine ?? "-1"),
                    LineId: String(item.LineId ?? ""),
                    Quantity: Number(item.Quantity ?? item.quantity ?? 0),
                    Type: String(item.Type ?? ""),
                    TaxCode: String(item.TaxCode ?? ""),
                    Product: String(item.Product ?? item.ItemCode ?? item.code ?? ""),
                    DelWarehouse: String(item.DelWarehouse ?? item.delWarehouse ?? item.Warehouse ?? item.warehouse ?? ""),
                    Select: String(item.Select ?? ""),
                })),
                SelectedSerials: [],
            };

            const response = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialHeaders`,
                requestData
            );

            if (requestId !== serialHeaderRequestId.current) return;

            const result = unwrapSerialResponse(response.data);
            if (result?.success === false || result?.Success === false) {
                throw new Error(
                    result?.message ?? result?.Message ??
                    "Unable to load serial allocation header details."
                );
            }

            const apiRows = getSerialResponseRows(response.data);
            if (apiRows.length === 0) {
                setSerialHeaderRows([]);
                setSerialError("No serial-managed item rows were returned.");
                return;
            }

            const headers = apiRows.map((row: any, index: number) => {
                const returnedItemCode = String(row.ItemCode ?? row.itemCode ?? "").trim().toLowerCase();
                const returnedWarehouse = String(row.WhsCode ?? row.whsCode ?? "").trim().toLowerCase();

                let sourceRowIndex = selectedItems.findIndex((source: any) => {
                    const sourceItemCode = String(
                        source.ItemCode ?? source.Product ?? source.code ?? ""
                    ).trim().toLowerCase();
                    const sourceWarehouse = String(
                        source.WhsCode ?? source.Warehouse ?? source.warehouse ??
                        source.DelWarehouse ?? source.delWarehouse ?? ""
                    ).trim().toLowerCase();

                    return returnedItemCode !== "" &&
                        sourceItemCode === returnedItemCode &&
                        (returnedWarehouse === "" || sourceWarehouse === returnedWarehouse);
                });

                if (sourceRowIndex < 0) sourceRowIndex = index;
                const sourceRow = selectedItems[sourceRowIndex] ?? {};

                const rawLineNo = row.LineNo ?? row.lineNo ?? row.LineNum ?? row.lineNum;
                const validLineNo =
                    typeof rawLineNo === "number" ||
                    (typeof rawLineNo === "string" &&
                        rawLineNo.trim() !== "" &&
                        Number.isFinite(Number(rawLineNo)));

                const sourceLineNo = sourceRow.LineNo ?? sourceRow.LineNum ?? sourceRow.LineId;
                const lineNo = validLineNo
                    ? Number(rawLineNo)
                    : Number.isFinite(Number(sourceLineNo))
                        ? Number(sourceLineNo)
                        : sourceRowIndex;

                return {
                    ...row,
                    __sourceRowIndex: sourceRowIndex,
                    RowNo: Number(row.RowNo ?? index + 1),
                    LineNo: lineNo,
                    ItemCode: row.ItemCode ?? row.itemCode ??
                        sourceRow.ItemCode ?? sourceRow.Product ?? sourceRow.code ?? "",
                    ItemName: row.ItemName ?? row.itemName ??
                        sourceRow.ItemName ?? sourceRow.Description ?? sourceRow.description ?? "",
                    WhsCode: row.WhsCode ?? row.whsCode ??
                        sourceRow.WhsCode ?? sourceRow.Warehouse ?? sourceRow.warehouse ??
                        sourceRow.DelWarehouse ?? sourceRow.delWarehouse ?? "",
                    Quantity: Number(
                        row.Quantity ?? row.quantity ??
                        sourceRow.Quantity ?? sourceRow.quantity ?? 0
                    ) || 0,
                    TotalQuantity: Number(row.TotalQuantity ?? row.totalQuantity ?? 0) || 0,
                    ManageMethod: row.ManageMethod ?? row.manageMethod ?? "Load",
                    BaseLineNo: Number(row.BaseLineNo ?? row.BaseLine ?? -1),
                    DSDocEntry: Number(row.DSDocEntry ?? row.dsDocEntry ?? 0),
                    DocType: row.DocType ?? row.docType ?? "SalesInvoice",
                    BaseEntry: row.BaseEntry ?? row.baseEntry ?? sourceRow.BaseEntry ?? 0,
                    BinEntry: row.BinEntry ?? row.binEntry ?? 0,
                };
            });

            setSerialHeaderRows(headers);
            setSerialSelectedIdx(0);

            // First header is selected by default. The API performs bin Action 1
            // before serial Action 4 for this selected row.
            await loadSerialDetailsForHeader(headers[0], 0);
        } catch (error: any) {
            if (requestId !== serialHeaderRequestId.current) return;
            console.error("GetSerialHeaders API Error:", error);
            setSerialError(
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.message ??
                "Unable to load serial allocation header details."
            );
        } finally {
            if (requestId === serialHeaderRequestId.current) {
                setSerialHeaderLoading(false);
            }
        }
    };

    const [paymentError, setPaymentError] = useState("");
    const [paymentEntryAmount, setPaymentEntryAmount] = useState("");
    const [cashGiven, setCashGiven] = useState("");
    const [chequeDate, setChequeDate] = useState(currentDate);
    const [chequeNo, setChequeNo] = useState("");
    const [chequeBankName, setChequeBankName] = useState("");
    const [cardExpiryDate, setCardExpiryDate] = useState("");
    const [cardNo, setCardNo] = useState("");
    const [cardName, setCardName] = useState("");
    const [voucherNo, setVoucherNo] = useState("");
    const [cardMachine, setCardMachine] = useState("");
    const [pymtType, setPymtType] = useState("");
    const [transferDate, setTransferDate] = useState(currentDate);
    const [glAccount, setGlAccount] = useState("");
    const [transferReference, setTransferReference] = useState("");
    const [upiBankName, setUpiBankName] = useState("");
    const [upiTransId, setUpiTransId] = useState("");
    const [upiMachine, setUpiMachine] = useState("");
    const [addedPayments, setAddedPayments] = useState<Array<{
        id: string;
        mode: string;
        amount: number;
        summary: string;
        paymentDetails: Record<string, any>;
    }>>([]);
    const [activeAdditionalModal, setActiveAdditionalModal] = useState<"document" | "exchange" | "finance" | "delivery" | "copyFrom" | null>(null);
    const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
    const [showInvoiceListModal, setShowInvoiceListModal] = useState(false);
    const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
    const [selectedInvoiceRow, setSelectedInvoiceRow] = useState<InvoiceList | null>(null);
    const [customerBalance, setCustomerBalance] = useState<number | null>(null);
    const [discountPercent, setDiscountPercent] = useState("");
    const [discountAmount, setDiscountAmount] = useState("");
    const [roundingAmount, setRoundingAmount] = useState("");
    const [totalFinanceDP, setTotalFinanceDP] = useState("");
    const [tcsAmount, setTcsAmount] = useState("");

    // Additional Sales Invoice header / finance / exchange / delivery fields
    const [documentNumber, setDocumentNumber] = useState("");
    const [deliveryDate, setDeliveryDate] = useState(currentDate);
    const [exchange, setExchange] = useState("NO");
    const [exchangeAmount, setExchangeAmount] = useState("");
    const [selectedFinanceType, setSelectedFinanceType] = useState("");
    const [financeNo, setFinanceNo] = useState("");
    const [selectedCreditType, setSelectedCreditType] = useState("");
    const [selectedApproval, setSelectedApproval] = useState("");
    const [appliedAmount, setAppliedAmount] = useState("");
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [deliveryPinCode, setDeliveryPinCode] = useState("");
    const [isExport, setIsExport] = useState(false);
    const [isDelivery, setIsDelivery] = useState(false);
    const [refBy, setRefBy] = useState("");
    const [copyFromType, setCopyFromType] = useState("");
    const [customerMobile, setCustomerMobile] = useState("");
    const [documentRows, setDocumentRows] = useState<Record<string, any>[]>([]);
    const [documentLoading, setDocumentLoading] = useState(false);
    const [documentError, setDocumentError] = useState("");
    const [selectedDocument, setSelectedDocument] = useState<Record<string, any> | null>(null);
    const documentRequestId = useRef(0);
    const [bankOption, setBankOption] = useState<string[]>([]);
    const handleDocumentModeChange = async (mode: string) => {
        setCopyFromType(mode);
        setDocumentRows([]);
        setSelectedDocument(null);
        setDocumentError("");

        const cardCode = customerDetails?.CardCode?.trim() || customerCode.trim();
        if (!cardCode) {
            setDocumentError("Please select a customer before choosing a document type.");
            return;
        }

        const requestId = ++documentRequestId.current;
        const requestData = {
            CardCode: cardCode,
            CardName: customerDetails?.CardName ?? "",
            Mobile: customerMobile,
            Mode: mode,
        };

        try {
            setDocumentLoading(true);
            // GetDocumentList is exposed by the Common controller.
            const response = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/Common/GetDocumentList`,
                requestData
            );

            if (requestId !== documentRequestId.current) return;

            let result: any = response.data;
            for (let depth = 0; depth < 5; depth += 1) {
                if (Array.isArray(result)) break;
                if (!result || typeof result !== "object") break;
                const nested = result.data ?? result.Data ?? result.result ?? result.Result ?? result.items ?? result.Items;
                if (nested === undefined || nested === result) break;
                result = nested;
            }

            const rows = Array.isArray(result)
                ? result
                : result?.rows ?? result?.Rows ?? result?.documents ?? result?.Documents ?? [];

            if (!Array.isArray(rows)) {
                throw new Error("The document list API returned an unexpected response format.");
            }

            const validRows = rows.filter((row: any) => row && typeof row === "object");
            setDocumentRows(validRows);
            if (validRows.length === 0) {
                setDocumentError("No documents found for this customer and document type.");
            }
        } catch (error: any) {
            if (requestId !== documentRequestId.current) return;
            console.error("GetDocumentList API Error:", error);
            setDocumentError(
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.message ??
                "Unable to load documents."
            );
        } finally {
            if (requestId === documentRequestId.current) {
                setDocumentLoading(false);
            }
        }
    };

    const invoiceSummary = useMemo(() => {
        const hasApiTotals =
            documentTotals.totalBeforeDiscount > 0 ||
            documentTotals.documentTotal > 0 ||
            documentTotals.tax > 0;

        let totalBeforeDiscount = hasApiTotals ? documentTotals.totalBeforeDiscount : 0;
        let itemDiscount = hasApiTotals ? documentTotals.discountValue : 0;
        let totalTax = hasApiTotals ? documentTotals.tax : 0;

        if (!hasApiTotals) {
            selectedItems.forEach((row) => {
                const qty = Number(row.Quantity ?? row.quantity ?? 1) || 1;
                const unitPrice = Number(row.Price ?? row.price ?? row.UnitPrice ?? row.MRP ?? 0) || 0;
                const rawLine = Number(row.LineTotal ?? row.lineTotal ?? row.Cumulative ?? row.cumulative);
                const rowLine = Number.isFinite(rawLine) && rawLine > 0 ? rawLine : unitPrice * qty;
                const rowDiscount = Number(row.Discount ?? row.discount ?? row.DiscountAmt ?? row.ExDisc ?? 0) || 0;
                const rowTax = Number(row.Tax ?? row.tax ?? row.TaxAmount ?? row.taxAmount ?? row.GST ?? 0) || 0;

                totalBeforeDiscount += rowLine;
                itemDiscount += rowDiscount;
                totalTax += rowTax;
            });
        }

        const pct = Number(discountPercent);
        const manualDisc = Number(discountAmount);
        const effectiveDiscount =
            discountPercent !== "" && Number.isFinite(pct)
                ? (totalBeforeDiscount * pct) / 100
                : discountAmount !== "" && Number.isFinite(manualDisc)
                    ? manualDisc
                    : itemDiscount;

        const netBeforeRounding = Math.max(0, totalBeforeDiscount - effectiveDiscount + totalTax);
        const autoRounding = hasApiTotals
            ? documentTotals.rounding
            : selectedItems.length > 0
                ? Math.round(netBeforeRounding) - netBeforeRounding
                : 0;
        const manualRounding = Number(roundingAmount);
        const effectiveRounding =
            roundingAmount !== "" && Number.isFinite(manualRounding) ? manualRounding : autoRounding;

        const tcs = Number(tcsAmount) || 0;
        const hasManualOverride =
            discountPercent !== "" ||
            discountAmount !== "" ||
            roundingAmount !== "" ||
            tcsAmount !== "";
        const grandTotal =
            hasApiTotals && !hasManualOverride && documentTotals.documentTotal > 0
                ? documentTotals.documentTotal
                : Math.max(0, netBeforeRounding + effectiveRounding + tcs);

        return {
            totalBeforeDiscount,
            effectiveDiscount,
            totalTax,
            effectiveRounding,
            grandTotal,
        };
    }, [selectedItems, documentTotals, discountPercent, discountAmount, roundingAmount, tcsAmount]);

    useEffect(() => {
        const handleGlobalShortcut = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                if (showInvoiceListModal) {
                    setShowInvoiceListModal(false);
                } else if (activeItemIndex !== null) {
                    setActiveItemIndex(null);
                } else if (showPaymentModal) {
                    setShowPaymentModal(false);
                } else if (showCustomerDetails) {
                    setShowCustomerDetails(false);
                } else if (activeAdditionalModal) {
                    setActiveAdditionalModal(null);
                }
                return;
            }

            if (event.key === "F9") {
                event.preventDefault();
                if (showInvoiceListModal) setShowInvoiceListModal(false);
                else if (activeItemIndex !== null) setActiveItemIndex(null);
                else if (showPaymentModal) setShowPaymentModal(false);
                else if (showCustomerDetails) setShowCustomerDetails(false);
                else if (activeAdditionalModal) setActiveAdditionalModal(null);
                return;
            }

            if (showPaymentModal) {
                if (event.key === "Enter") {
                    const tag = (event.target as HTMLElement | null)?.tagName;
                    if (tag !== "BUTTON" && tag !== "SELECT") {
                        event.preventDefault();
                        const addBtn = document.getElementById("si-add-payment-btn") as HTMLButtonElement | null;
                        addBtn?.click();
                    }
                    return;
                }
                if (event.key === "F1") { event.preventDefault(); setPaymentMethod("Cash"); return; }
                if (event.key === "F2") { event.preventDefault(); setPaymentMethod("Cheque"); return; }
                if (event.key === "F3") { event.preventDefault(); setPaymentMethod("Card"); return; }
                if (event.key === "F4") { event.preventDefault(); setPaymentMethod("Bank Transfer"); return; }
                if (event.key === "F5") { event.preventDefault(); setPaymentMethod("UPI"); return; }
            }

            if (event.key === "F1" && customerDetails) {
                event.preventDefault();
                setShowCustomerDetails(true);
            } else if (event.key === "F2") {
                event.preventDefault();
                setActiveAdditionalModal("document");
            } else if (event.key === "F3") {
                event.preventDefault();
                setActiveAdditionalModal("exchange");
            } else if (event.key === "F4") {
                event.preventDefault();
                setActiveAdditionalModal("finance");
            } else if (event.key === "F5") {
                event.preventDefault();
                setActiveAdditionalModal("delivery");
            } else if (event.key === "F6") {
                event.preventDefault();
                setActiveAdditionalModal("copyFrom");
            } else if (event.key === "F7" && selectedItems.length > 0) {
                event.preventDefault();
                setPaymentError("");
                setShowPaymentModal(true);
            } else if (event.key === "F8") {
                event.preventDefault();
                if (showInvoiceListModal && selectedInvoiceRow && activeItemIndex !== null) {
                    handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(selectedInvoiceRow.docNum ?? ""));
                    setShowInvoiceListModal(false);
                } else if (showPaymentModal) {
                    const addBtn = document.getElementById("si-add-payment-btn") as HTMLButtonElement | null;
                    addBtn?.click();
                } else {
                    const form = document.querySelector(".si-form") as HTMLFormElement | null;
                    form?.requestSubmit();
                }
            }
        };

        window.addEventListener("keydown", handleGlobalShortcut);
        return () => window.removeEventListener("keydown", handleGlobalShortcut);
    }, [
        showInvoiceListModal,
        selectedInvoiceRow,
        activeItemIndex,
        showPaymentModal,
        showCustomerDetails,
        activeAdditionalModal,
        customerDetails,
        selectedItems.length,
    ]);

    useEffect(() => {
        if (selectedItems.length > 0) {
            setAmount(invoiceSummary.grandTotal.toFixed(2));
        }
    }, [selectedItems.length, invoiceSummary.grandTotal]);
    const getOptionCode = (
        value: string | null | undefined,
        options: Array<{ Code: string; Name: string }>,
    ) => {
        if (!value) return "";
        const normalized = value.trim().toLowerCase();
        const match = options.find(
            (option) =>
                option.Code.trim().toLowerCase() === normalized ||
                option.Name.trim().toLowerCase() === normalized,
        );
        return match?.Code ?? "";
    };
    const getFinanceOptionName = (
        code: string,
        options: Array<{ code: string; name: string }>,
    ) => options.find((option) => option.code === code)?.name ?? code;
    const getOptionName = (
        code: string,
        options: Array<{ Code: string; Name: string }>,
    ) => options.find((option) => option.Code === code)?.Name ?? code;
    const [searchText, setSearchText] = useState("");

    useEffect(() => {
        const text = searchText.trim();
        const requestId = ++itemRequestId.current;

        if (text.length < 2) {
            setItemSuggestions([]);
            setShowItemDropdown(false);
            setSearchingItems(false);
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            try {
                setSearchingItems(true);
                setItemSelectionError("");

                const response = await searchItems({
                    SearchText: text,
                    SearchType: itemSearchBy,
                    Operation: "ADD",
                    RegMode: "",
                    BranchCode: "",
                    OfferApplicable: false,
                    HasBaseKey: false,
                    ARInvId: "",
                });

                if (cancelled || requestId !== itemRequestId.current) return;

                console.log("Item Search Response:", response.data);
                const result = response.data?.data ?? [];
                const rows = Array.isArray(result)
                    ? result.map((item: any) => ({
                        code: String(item.code ?? item.ItemCode ?? item.itemCode ?? ""),
                        description: String(item.desc ?? item.ItemName ?? item.itemName ?? item.description ?? ""),
                        price: Number(item.price ?? item.Price ?? 0),
                    })).filter((item: any) => item.code)
                    : [];

                setItemSuggestions(rows);
                setShowItemDropdown(true);
            } catch (error) {
                if (cancelled || requestId !== itemRequestId.current) return;
                console.error("Item Search Error:", error);
                setItemSuggestions([]);
                setShowItemDropdown(true);
            } finally {
                if (!cancelled && requestId === itemRequestId.current) {
                    setSearchingItems(false);
                }
            }
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [searchText, itemSearchBy]);

    const handleSelectItem = async (item: any) => {
        const cardCode = customerDetails?.CardCode?.trim();

        if (!cardCode) {
            setItemSelectionError("Select a customer before adding an item.");
            setShowItemDropdown(false);
            return;
        }

        const requestId = ++itemRequestId.current;

        setLoadingSelectedItem(true);
        setItemSelectionError("");

        try {
            const requestData = {
                ProductCode: item.code,
                HeaderPriceDiff: 0,

                DocumentMode: "SalesInvoice",
                ItemSearchMode: "Normal",
                StIT: "",

                CustomerCode: customerDetails?.CardCode ?? "",
                CustomerName: customerDetails?.CardName ?? "",
                Mobile: "",

                Address: customerDetails?.County ?? "",
                Street: customerDetails?.Street ?? "",
                City: customerDetails?.City ?? "",
                ZipCode: customerDetails?.ZipCode ?? "",
                PlaceOfSupply: customerDetails?.PlaceSupply ?? "",
                GSTIN: customerDetails?.GSTinNo ?? "",
                GSTType: customerDetails?.GSTType ?? "",
                PAN: customerDetails?.PANNo ?? "",

                UserId: "1",
                BranchCode: "VAKM",
                DatabaseName: "",
                CurrentUser: "",
                CurrentPassword: "",

                RowIndex: -1,

                // Existing rows must use the API's expected row structure.
                ExistingRows: selectedItems,
            };

            console.log("Item Details Request:", requestData);

            const response = await axios.post(
                `${API_ROUTES.getItemDetails}`,
                requestData
            );

            if (requestId !== itemRequestId.current) return;

            console.log("Item Details Response:", response.data);

            const result = response.data?.data ??
                response.data?.Data ??
                response.data;

            // Check API success.
            if (!result?.success && !result?.Success) {
                throw new Error(
                    result?.message ??
                    result?.Message ??
                    "Unable to retrieve item details."
                );
            }

            // API returns rows inside result.rows.
            const rows = result?.rows ?? result?.Rows ?? [];

            if (!Array.isArray(rows) || rows.length === 0) {
                throw new Error("No item details returned from the API.");
            }

            // API document totals.
            const totals = result?.totals ?? result?.Totals ?? {};

            console.log("API Rows:", rows);
            console.log("API Totals:", totals);

            // Map API row properties into frontend properties.
            const newRows = rows.map((detail: any) => {
                const unitPrice = Number(
                    detail.Price ?? detail.price ?? 0
                );

                const quantity = Number(
                    detail.Quantity ?? detail.quantity ?? 1
                );

                return {
                    ...detail,

                    // Product details
                    code: String(
                        detail.Product ??
                        detail.ItemCode ??
                        detail.code ??
                        item.code
                    ),

                    description: String(
                        detail.Description ??
                        detail.ItemName ??
                        detail.description ??
                        item.description ??
                        ""
                    ),

                    // Pricing
                    price: Number.isFinite(unitPrice) ? unitPrice : 0,

                    quantity: Number.isFinite(quantity) && quantity > 0
                        ? quantity
                        : 1,

                    mrp: Number(detail.MRP ?? 0),

                    // Tax
                    TaxCode: detail.TaxCode ?? "",
                    tax: Number(detail.Tax ?? 0),

                    // Other item details
                    warehouse: detail.Warehouse ?? "",
                    delWarehouse: detail.DelWarehouse ?? "",
                    costingCode: detail.CostingCode ?? "",
                    discount: Number(detail.Discount ?? 0),

                    // Keep the original API fields too.
                    PricePolID: detail.PricePolID ?? 0,
                    PricePolLine: detail.PricePolLine ?? 0,
                    PromoID: detail.PromoID ?? 0,
                    PromoLID: detail.PromoLID ?? 0,
                    PromoDisAmt: Number(detail.PromoDisAmt ?? 0),
                    PPolDiscAmt: Number(detail.PPolDiscAmt ?? 0),
                    FreeText: detail.FreeText ?? "",
                    Ruler: detail.Ruler ?? "",
                    SerialNo: detail.SerialNo ?? "",
                };
            });

            // Add new rows or increase quantity if the product already exists.
            let updatedRows: any[] = [];

            setSelectedItems((previous: any[]) => {
                updatedRows = [...previous];

                newRows.forEach((newRow: any) => {
                    const existingIndex = updatedRows.findIndex(
                        (row: any) =>
                            row.code === newRow.code &&
                            row.Ruler === newRow.Ruler
                    );

                    if (existingIndex >= 0) {
                        updatedRows[existingIndex] = {
                            ...updatedRows[existingIndex],
                            quantity:
                                Number(updatedRows[existingIndex].quantity || 0) +
                                Number(newRow.quantity || 1),
                        };
                    } else {
                        updatedRows.push(newRow);
                    }
                });

                return updatedRows;
            });

            // Store document-level totals separately.
            setDocumentTotals({
                totalBeforeDiscount: Number(
                    totals.totalBeforeDiscount ?? totals.TotalBeforeDiscount ?? 0
                ),
                discountPercent: Number(
                    totals.discountPercent ?? totals.DiscountPercent ?? 0
                ),
                discountValue: Number(
                    totals.discountValue ?? totals.DiscountValue ?? 0
                ),
                tax: Number(
                    totals.tax ?? totals.Tax ?? 0
                ),
                rounding: Number(
                    totals.rounding ?? totals.Rounding ?? 0
                ),
                documentTotal: Number(
                    totals.documentTotal ?? totals.DocumentTotal ?? 0
                ),
                balanceDue: Number(
                    totals.balanceDue ?? totals.BalanceDue ?? 0
                ),
            });

            // Clear search.
            setItemSearchText("");
            setSearchText("");
            setItemSuggestions([]);
            setShowItemDropdown(false);

        } catch (error: any) {
            console.error("Item Details API Error:", error);

            setItemSelectionError(
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.message ??
                "Unable to load item details."
            );
        } finally {
            if (requestId === itemRequestId.current) {
                setLoadingSelectedItem(false);
            }
        }
    };

    useEffect(() => {
        const id = userId?.trim();
        if (!id) {
            setDropdownError("Logged-in user ID is missing. GST Type and Place of Supply cannot be loaded.");
            return;
        }
        let cancelled = false;
        setLoadingDropdowns(true);
        setDropdownError("");

        const loadDropdowns = async () => {
            try {
                const [gstResponse, placeResponse, salesEmpResponse, taxCodeResponse, warehouseRows, insTypeResponse, invoiceListResponse, financeTypeResponse, creditTypeResponse, approvalListResponse, bankResponse] = await Promise.all([
                    axios.get(`${API_ROUTES.getGSTType}/${encodeURIComponent(id)}`),
                    axios.get(`${API_ROUTES.getPlaceOfSupply}/${encodeURIComponent(id)}`),
                    axios.post(API_ROUTES.getSalesEmployee, { userId: id, soAdd: "", copyFlag: "", regMode: "Invoice", }),
                    axios.get(`${API_ROUTES.getTaxCode}/${encodeURIComponent(id)}`),
                    axios.get(API_ROUTES.getDeliveryWarehouses, {
                        params: {
                            documentType: "SalesInvoice",
                            userId: id
                        }
                    }),
                    axios.get(`${API_ROUTES.getInsType}`),
                    axios.post(`${API_ROUTES.SalesInvoice.GetInvoiceList}`, {
                        RowId: "0",
                        UserId: id
                    }),
                    axios.get(`${API_ROUTES.getFinanceList}`),
                    axios.get(`${API_ROUTES.getCreditType}`),
                    axios.get(`${API_ROUTES.getApprovalList}?userId=${encodeURIComponent(id)}`),
                    axios.get(`${API_ROUTES.getBankNames}/${encodeURIComponent(id)}`)
                ]);

                if (cancelled) return;

                const unwrapRows = (responseData: unknown): Array<{ Code: string; Name: string }> => {
                    let value: any = responseData;

                    for (let i = 0; i < 3; i++) {
                        if (Array.isArray(value)) break;

                        if (value && typeof value === "object") {
                            value = value.data ?? value.Data ?? value.result ??
                                value.Result ?? value.items ?? value.Items ?? value;
                        } else break;
                    }

                    if (!Array.isArray(value)) return [];

                    return value.map((item: any) => ({
                        Code: String(item.Code ?? item.code ?? item.value ?? item.Value ?? "").trim(),
                        Name: String(item.Name ?? item.name ?? item.description ?? item.Description ?? "").trim(),
                    })).filter(item => item.Code && item.Name);
                };

                setGstTypes(unwrapRows(gstResponse.data));
                setPlaceOfSupplyOptions(unwrapRows(placeResponse.data));
                console.log("sales employee", salesEmpResponse.data);
                // Sales Employee
                setSalesEmployees(
                    (salesEmpResponse.data?.data ?? []).map(
                        (employee: { SlpName: string }) => employee.SlpName
                    )
                );
                const insuranceTypes = Array.isArray(insTypeResponse.data)
                    ? insTypeResponse.data
                    : Array.isArray(insTypeResponse.data?.data)
                        ? insTypeResponse.data.data
                        : [];

                setInsType(
                    insuranceTypes
                        .map((type: any) => String(type).trim())
                        .filter((type: string) => type !== "")
                );
                console.log(approvalListResponse.data, "approval list");

                let approvalRows: any = approvalListResponse.data;
                for (let depth = 0; depth < 4; depth += 1) {
                    if (Array.isArray(approvalRows)) break;
                    if (!approvalRows || typeof approvalRows !== "object") break;

                    approvalRows =
                        approvalRows.data ??
                        approvalRows.Data ??
                        approvalRows.result ??
                        approvalRows.Result ??
                        approvalRows.items ??
                        approvalRows.Items ??
                        approvalRows.rows ??
                        approvalRows.Rows ??
                        approvalRows;
                }

                setApprovalList(
                    Array.isArray(approvalRows)
                        ? approvalRows
                            .map((approval: any) => ({
                                descr: String(
                                    approval.descr ??
                                    approval.Descr ??
                                    approval.DESCR ??
                                    approval.description ??
                                    approval.Description ??
                                    approval.name ??
                                    approval.Name ??
                                    ""
                                ).trim(),
                            }))
                            .filter((approval: { descr: string }) => approval.descr !== "")
                        : []
                );
                setInvoiceList(Array.isArray(invoiceListResponse.data) ? invoiceListResponse.data : []);
                //setInsType((insTypeResponse.data?.data ?? []).map((insType: { Type: string }) => insType.Type));
                setTaxCode(Array.isArray(taxCodeResponse.data) ? taxCodeResponse.data : []);
                setFinanceType(
                    Array.isArray(financeTypeResponse.data)
                        ? financeTypeResponse.data
                        : Array.isArray(financeTypeResponse.data?.data)
                            ? financeTypeResponse.data.data
                            : []
                );
                setDeliveryWarehouses(
                    Array.isArray(warehouseRows.data) ? warehouseRows.data : []
                );
                const creditType = Array.isArray(creditTypeResponse.data)
                    ? creditTypeResponse.data
                    : Array.isArray(creditTypeResponse.data?.data)
                        ? creditTypeResponse.data.data
                        : [];

                setCreditType(
                    creditType
                        .map((type: any) => String(type).trim())
                        .filter((type: string) => type !== "")
                )
                // debugger;
                //  const bankOption = Array.isArray(bankResponse.data)
                //     ? bankResponse.data
                //     : Array.isArray(bankResponse.data?.data)
                //         ? bankResponse.data.data
                //         : [];
                // console.log(bankOption,"bank option");
                // setBankOption(
                //     bankOption
                //         .map((type: any) => String(type).trim())
                //         .filter((type: string) => type !== "")
                // )
                setBankOption(bankResponse.data);

            } catch (error) {
                if (cancelled) return;

                console.error("Dropdown API error:", error);

                setDropdownError(
                    axios.isAxiosError(error)
                        ? (error.response?.data?.message || error.message)
                        : "Unable to load dropdown details."
                );
            } finally {
                if (!cancelled) setLoadingDropdowns(false);
            }
        };

        void loadDropdowns();
        return () => { cancelled = true; };
    }, [userId]);

    useEffect(() => {
        setSelectedGSTType(
            customerDetails
                ? getOptionCode(customerDetails.GSTType, gstTypes)
                : "",
        );
        setSelectedPlaceOfSupply(
            customerDetails
                ? getOptionCode(customerDetails.PlaceSupply, placeOfSupplyOptions)
                : "",
        );
    }, [customerDetails, gstTypes, placeOfSupplyOptions]);

    const canSave = useMemo(
        () =>
            Boolean(
                customerCode &&
                customerDetails?.CardCode &&
                invoiceDate &&
                selectedItems.length > 0 &&
                Number(amount) > 0 &&
                !saving
            ),
        [customerCode, customerDetails, invoiceDate, selectedItems.length, amount, saving]
    );
    useEffect(() => {
        if (gstTypes.length > 0 && !selectedGSTType) {
            setSelectedGSTType(gstTypes[0].Code);
        }
    }, [gstTypes, selectedGSTType]);
    useEffect(() => {
        const searchText = customerCode.trim();

        if (
            searchText.length < 2 ||
            selectedCustomerCodeRef.current.toLowerCase() === searchText.toLowerCase() ||
            customerDetails?.CardCode?.toLowerCase() === searchText.toLowerCase()
        ) {
            setSuggestions([]);
            setShowDropdown(false);
            setSearching(false);
            return;
        }

        let cancelled = false;
        const requestId = ++searchRequestId.current;

        const timer = window.setTimeout(async () => {
            setSearching(true);
            setCustomerError("");

            try {
                const response = await getCustomerCodes(searchText, "SalesInvoice");

                if (cancelled || requestId !== searchRequestId.current) return;

                let responseRows: any = response;
                for (let i = 0; i < 3; i++) {
                    if (Array.isArray(responseRows)) break;
                    responseRows = responseRows?.data ?? responseRows?.Data ?? responseRows?.result ?? responseRows?.Result ?? responseRows?.items ?? responseRows?.Items;
                }
                const rows: CustomerCodeOption[] = (Array.isArray(responseRows) ? responseRows : [])
                    .map((row: any) => ({
                        custId: String(row.custId ?? row.CustId ?? row.cardCode ?? row.CardCode ?? row.customerCode ?? row.CustomerCode ?? "").trim(),
                    }))
                    .filter((row) => row.custId.length > 0);

                setSuggestions(rows);
                setShowDropdown(true);
                setActiveIndex(-1);

                if (rows.length === 0) {
                    setCustomerError("No matching customers found.");
                }
            } catch (error) {
                if (cancelled || requestId !== searchRequestId.current) return;

                setSuggestions([]);
                setShowDropdown(true);
                setCustomerError(
                    error instanceof Error
                        ? error.message
                        : "Unable to search customers."
                );
            } finally {
                if (!cancelled && requestId === searchRequestId.current) {
                    setSearching(false);
                }
            }
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [customerCode, customerDetails?.CardCode]);

    const handleCustomerSearch = (value: string) => {
        searchRequestId.current += 1;

        selectedCustomerCodeRef.current = "";
        setCustomerCode(value);
        setCustomerDetails(null);
        setSelectedGSTType("");
        setSelectedPlaceOfSupply("");
        setCustomerError("");
        setSuggestions([]);
        setActiveIndex(-1);
        setShowDropdown(value.trim().length >= 2);
    };

    const handleSelectCustomer = async (customer: CustomerCodeOption) => {
        searchRequestId.current += 1;
        const requestId = searchRequestId.current;

        const selectedCode = customer.custId;
        selectedCustomerCodeRef.current = selectedCode;

        setSuggestions([]);
        setShowDropdown(false);
        setSearching(false);
        setActiveIndex(-1);
        setCustomerError("");
        setCustomerCode(selectedCode);
        setLoadingDetails(true);
        setCustomerDetails(null);
        setCustomerMobile("");

        try {
            const details = await getCustomerDetails(selectedCode);

            if (requestId !== searchRequestId.current) return;

            const normalizedDetails = normalizeCustomerDetails(details);
            const rawCustomer = details as any;
            setCustomerMobile(String(
                rawCustomer?.Mobile ?? rawCustomer?.mobile ??
                rawCustomer?.Cellular ?? rawCustomer?.cellular ?? ""
            ));

            setCustomerDetails(normalizedDetails);
            await loadCustomerBalance(selectedCode);
            setCustomerError("");
        } catch (error) {
            if (requestId !== searchRequestId.current) return;

            setCustomerDetails(null);
            setCustomerError(
                error instanceof Error
                    ? error.message
                    : "Unable to retrieve customer details."
            );
        } finally {
            if (requestId === searchRequestId.current) {
                setLoadingDetails(false);
            }
        }
    };

    const loadCustomerBalance = async (custCode: string) => {
        try {
            const response = await axios.post(`${API_ROUTES.apiBaseUrl}/api/Common/GetCustomerBalance`, { custCode });
            setCustomerBalance(response.data.balance);
        }
        catch (error: any) {

        }
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Escape") {
            setShowDropdown(false);
            return;
        }

        if (!showDropdown || suggestions.length === 0) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((previous) =>
                previous < suggestions.length - 1 ? previous + 1 : 0
            );
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((previous) =>
                previous > 0 ? previous - 1 : suggestions.length - 1
            );
        } else if (event.key === "Enter") {
            event.preventDefault();

            if (activeIndex >= 0) {
                void handleSelectCustomer(suggestions[activeIndex]);
            } else if (suggestions.length === 1) {
                void handleSelectCustomer(suggestions[0]);
            }
        }
    };

    const handleClear = () => {
        searchRequestId.current += 1;

        selectedCustomerCodeRef.current = "";
        setCustomerCode("");
        setCustomerDetails(null);
        setSelectedGSTType("");
        setSelectedPlaceOfSupply("");
        setSuggestions([]);
        setShowDropdown(false);
        setActiveIndex(-1);
        setCustomerError("");
        setLoadingDetails(false);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (saving) return;

        if (!customerDetails?.CardCode || !customerCode.trim()) {
            setCustomerError("Please select a customer before saving.");
            return;
        }

        if (selectedItems.length === 0) {
            setItemSelectionError("Please add at least one item before saving.");
            return;
        }

        const documentTotal = Number(amount) > 0
            ? Number(amount)
            : invoiceSummary.grandTotal;

        if (!Number.isFinite(documentTotal) || documentTotal <= 0) {
            showPopup("The invoice total must be greater than zero.", "error");
            return;
        }

        // Allow multiple payment modes, but do not save until the complete
        // invoice amount has been covered by the combined payments.
        const totalPaid = addedPayments.reduce(
            (sum, payment) => sum + (Number(payment.amount) || 0),
            0
        );
        if (Math.abs(documentTotal - totalPaid) > 0.01) {
            const balance = Math.max(0, documentTotal - totalPaid);
            showPopup(
                balance > 0
                    ? `Full payment is required before saving. Paid: ₹${totalPaid.toFixed(2)}. Balance: ₹${balance.toFixed(2)}. You can split the payment across multiple methods.`
                    : `The total payment (₹${totalPaid.toFixed(2)}) does not match the invoice total (₹${documentTotal.toFixed(2)}). Please correct the payment entries.`,
                "error"
            );
            setShowPaymentModal(true);
            return;
        }

        setSaving(true);

        try {
            // Ask the serial-allocation API which invoice lines are serial-managed.
            // If any such line has not received a complete confirmed allocation,
            // stop saving and open the serial allocation popup.
            const serialHeaderRequest = {
                APMode: "SalesInvoice",
                DocType: "SalesInvoice",
                DocMod: "SalesInvoice",
                UserId: String(userId ?? ""),
                Validation: false,
                CardCode: String(customerDetails?.CardCode ?? customerCode ?? ""),
                TinNo: String(customerDetails?.GSTinNo ?? ""),
                Rows: selectedItems.map((item: any) => ({
                    ...item,
                    PricePolID: String(item.PricePolID ?? "0"),
                    PromoID: String(item.PromoID ?? "0"),
                    BaseEntry: String(item.BaseEntry ?? "0"),
                    BaseLine: String(item.BaseLine ?? "-1"),
                    LineId: String(item.LineId ?? ""),
                    Quantity: Number(item.Quantity ?? item.quantity ?? 0),
                    Type: String(item.Type ?? ""),
                    TaxCode: String(item.TaxCode ?? ""),
                    Product: String(item.Product ?? item.ItemCode ?? item.code ?? ""),
                    DelWarehouse: String(item.DelWarehouse ?? item.delWarehouse ?? item.Warehouse ?? item.warehouse ?? ""),
                    Select: String(item.Select ?? ""),
                })),
                SelectedSerials: [],
            };

            const serialHeaderResponse = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialHeaders`,
                serialHeaderRequest
            );
            const serialHeaderResult = unwrapSerialResponse(serialHeaderResponse.data);
            if (serialHeaderResult?.success === false || serialHeaderResult?.Success === false) {
                throw new Error(
                    serialHeaderResult?.message ??
                    serialHeaderResult?.Message ??
                    "Unable to validate serial-managed invoice items."
                );
            }

            const requiredSerialHeaders = getSerialResponseRows(serialHeaderResponse.data);
            const serialAllocationMissing = requiredSerialHeaders.some((header: any) => {
                const headerCode = String(header.ItemCode ?? header.itemCode ?? "").trim().toLowerCase();
                const headerQty = Number(header.Quantity ?? header.quantity ?? 0) || 0;
                const matchedItem = selectedItems.find((item: any) =>
                    String(item.ItemCode ?? item.Product ?? item.code ?? "").trim().toLowerCase() === headerCode
                );
                const allocatedSerials = Array.isArray(matchedItem?.SelectedSerials)
                    ? matchedItem.SelectedSerials
                    : [];
                const allocatedQty = allocatedSerials.reduce(
                    (sum: number, serial: any) => sum + (Number(serial.Quantity ?? serial.quantity ?? 0) || 0),
                    0
                );
                return !matchedItem || allocatedSerials.length === 0 ||
                    Math.abs(headerQty - allocatedQty) > 0.000001;
            });

            if (serialAllocationMissing) {
                showPopup(
                    "Serial selection is mandatory for serial-managed products. Please select the required serial numbers before saving.",
                    "error"
                );
                void handleOpenSerialAllocation();
                return;
            }

            const itemDetails = selectedItems.map(
                (item: InvoiceItemRow, index: number) => {
                    // These are the serial details returned by ConfirmSerialAllocation.
                    // Keep the complete details on each invoice line for SOAdd.
                    const returnedSerialDetails = Array.isArray(item.SelectedSerials)
                        ? item.SelectedSerials
                        : [];

                    const serialDetails = returnedSerialDetails.map((serial: any) => ({
                        ItemCode: serial.ItemCode ?? serial.itemCode ?? item.ItemCode ?? item.Product ?? item.code ?? "",
                        LineNo: serial.LineNo ?? serial.lineNo ?? item.LineId ?? item.LineNum ?? index,
                        DistNumber: serial.DistNumber ?? serial.distNumber ?? serial.SerialNo ?? serial.serialNo ?? "",
                        SerialNo: serial.SerialNo ?? serial.serialNo ?? serial.DistNumber ?? serial.distNumber ?? "",
                        Quantity: Number(serial.Quantity ?? serial.quantity ?? 0),
                        Select: serial.Select ?? serial.select ?? true,
                        WhsCode: serial.WhsCode ?? serial.whsCode ?? serial.Warehouse ?? serial.warehouse ?? "",
                        AgingDays: Number(serial.AgingDays ?? serial.agingDays ?? serial.AgeDays ?? 0),
                        SysNumber: serial.SysNumber ?? serial.sysNumber ?? null,
                        BinEntry: serial.BinEntry ?? serial.binEntry ?? null,
                        InDate: serial.InDate ?? serial.inDate ?? null,
                    }));

                    return {
                        ...item,
                        LineId: item.LineId ?? item.LineNum ?? index,
                        Product: item.Product ?? item.ItemCode ?? item.code ?? "",
                        ItemCode: item.ItemCode ?? item.Product ?? item.code ?? "",
                        Description: item.Description ?? item.ItemName ?? item.description ?? "",
                        Quantity: Number(item.Quantity ?? item.quantity ?? 0),
                        Price: Number(item.Price ?? item.price ?? item.UnitPrice ?? 0),
                        Tax: Number(item.Tax ?? item.tax ?? item.TaxAmount ?? 0),
                        Discount: Number(item.Discount ?? item.discount ?? item.DiscountAmt ?? 0),
                        TaxCode: item.TaxCode ?? "",
                        Warehouse: item.Warehouse ?? item.warehouse ?? "",
                        DelWarehouse: item.DelWarehouse ?? item.delWarehouse ?? "",
                        SerialNo: serialDetails.length > 0
                            ? serialDetails.map((serial: any) => serial.DistNumber).join(", ")
                            : (item.SerialNo ?? ""),
                        SelectedSerials: serialDetails,
                        InsType: item.InsType
                    };
                }
            );

            const allSelectedSerials = itemDetails.flatMap(
                (item: any) => item.SelectedSerials ?? []
            );

            const paymentDetails = addedPayments.map((payment) => ({
                ...payment.paymentDetails,
                Amount: Number(payment.amount) || 0,
            }));
            const currentDate = new Date().toISOString().split("T")[0];
            const selectedGSTTypeName = gstTypes.find(
                (item) => String(item.Code) === String(selectedGSTType)
            )?.Name || "";
            const requestData = {
                UserId: userId,
                Branch: "VAKM",
                RegMode: "SalesInvoice",
                Action: "ADD",
                TransType: transType,
                DocMod: "SalesInvoice",

                // Customer details
                CardCode: customerDetails.CardCode || customerCode,
                CardName: customerDetails.CardName || "",
                Mobile: customerDetails.County,
                TinNo: customerDetails.GSTinNo || "",
                GSTType: selectedGSTTypeName
                    ? `gsttrantyp_${selectedGSTTypeName}`
                    : "",
                PlaceOfSupply: selectedPlaceOfSupply,

                // Sales employee and finance
                SalesEmployee: selectedSalesEmployee,
                FinanceType: selectedFinanceType,
                FinanceNo: financeNo,

                ARInvoiceId: String(
                    selectedDocument?.DocEntry ??
                    selectedDocument?.docEntry ??
                    selectedDocument?.InvoiceId ??
                    selectedDocument?.invoiceId ??
                    ""
                ),

                // Dates
                // PostingDate: invoiceDate || null,
                // DueDate: deliveryDate || invoiceDate || null,


                PostingDate: currentDate,
                DueDate: currentDate,

                // General document details
                Remarks: [
                    notes.trim(),
                    documentNumber ? `Document Number: ${documentNumber}` : "",
                    deliveryAddress ? `Delivery Address: ${deliveryAddress}` : "",
                    deliveryPinCode ? `Delivery PinCode: ${deliveryPinCode}` : "",
                    refBy ? `Ref By: ${refBy}` : "",
                    selectedCreditType ? `Type Of Credit: ${selectedCreditType}` : "",
                    selectedApproval ? `Approved By: ${selectedApproval}` : "",
                    appliedAmount ? `Applied Amount: ${appliedAmount}` : "",
                    `Export: ${isExport ? "Yes" : "No"}`,
                    `Delivery: ${isDelivery ? "Yes" : "No"}`,
                ].filter(Boolean).join(" | "),

                Currency: "",
                ExchangeRate: "1",

                // Amount details
                DocTotal: documentTotal,
                AdvanceAmount: Number(totalFinanceDP) || 0,
                DiscountAmount:
                    Number(discountAmount) ||
                    (Number(discountPercent) > 0
                        ? invoiceSummary.effectiveDiscount
                        : 0),
                DiscountPercentage: Number(discountPercent) || 0,
                TaxAmount: Number(invoiceSummary.totalTax) || 0,
                Rounding:
                    Number(
                        roundingAmount !== ""
                            ? roundingAmount
                            : invoiceSummary.effectiveRounding
                    ) || 0,

                TransportationCode: String(selectedFinanceType ?? ""),
                Indicator: transType,
                Exchange: exchange,

                OfferApplicable: false,
                IsPriceDeviate: false,

                // Item and payment details
                ItemDetails: itemDetails,
                // Document-level copy is included for APIs that consume serials
                // separately from the nested ItemDetails rows.
                SelectedSerials: allSelectedSerials,
                PaymentDetails: paymentDetails,
                StockTransfer: [],

                DocEntry: selectedDocument?.DocEntry ??
                    selectedDocument?.docEntry ??
                    null,

                InvoiceByRef: refBy,
                IsExport: isExport,

                // Populate these from the corresponding customer fields
                PAN: customerDetails.PANNo ?? "",
                Street: customerDetails.Street ?? "",
                Block: customerDetails.Block ?? "",
                City: customerDetails.City ?? "",
                ZipCode: customerDetails.ZipCode ?? "",
                County: customerMobile,
                CustomerMobile: customerMobile,

                DeliveryAddress: deliveryAddress,
                DeliveryPin: deliveryPinCode,
                IsDelivery: isDelivery,

                Approval: selectedApproval,
                ApprovedBy: selectedApproval,
                TypeOfCredit: selectedCreditType,
                TypeOfReturn: "",

                ExchangeItem: "",
                ExchangeAmount: String(Number(exchangeAmount) || 0),

                TotalFinDP: String(Number(totalFinanceDP) || 0),

                PAppBy: "",
                AppRemarks: "",
                PAppCode: "",

                // Backend constructs this DataTable from the above properties.
                HeaderDetails: [],
                DocumentLevelOfferDetails: [],

                IsConfirmed: false,
                PrinterName: "",
            };

            const response = await axios.post(
                `${API_ROUTES.apiBaseUrl}/api/Common/SOAdd`,
                requestData,
                {
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            const result =
                response.data?.data ??
                response.data?.Data ??
                response.data;

            const succeeded =
                result?.success ??
                result?.Success ??
                response.data?.success ??
                response.data?.Success;

            if (succeeded === false) {
                throw new Error(
                    result?.message ??
                    result?.Message ??
                    response.data?.message ??
                    response.data?.Message ??
                    "Sales invoice could not be saved."
                );
            }

            showPopup(
                result?.message ??
                result?.Message ??
                response.data?.message ??
                response.data?.Message ??
                "Sales invoice saved successfully."
            );

            onCancel();

        } catch (error: any) {
            console.error("SOAdd API Save Error:", error);

            const message =
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.response?.data?.title ??
                error?.message ??
                "An error occurred while saving the sales invoice.";

            showPopup(message, "error");

        } finally {
            setSaving(false);
        }
    };

    // const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    //     event.preventDefault();

    //     if (saving) return;

    //     if (!customerDetails?.CardCode || !customerCode.trim()) {
    //         setCustomerError("Please select a customer before saving.");
    //         return;
    //     }

    //     if (selectedItems.length === 0) {
    //         setItemSelectionError("Please add at least one item before saving.");
    //         return;
    //     }

    //     const documentTotal = Number(amount) > 0
    //         ? Number(amount)
    //         : invoiceSummary.grandTotal;

    //     if (!Number.isFinite(documentTotal) || documentTotal <= 0) {
    //         setPaymentError("The invoice total must be greater than zero.");
    //         return;
    //     }

    //     setSaving(true);

    //     try {
    //         const itemDetails = selectedItems.map((item: InvoiceItemRow, index: number) => ({
    //             ...item,
    //             LineId: item.LineId ?? item.LineNum ?? index,
    //             Product: item.Product ?? item.ItemCode ?? item.code ?? "",
    //             ItemCode: item.ItemCode ?? item.Product ?? item.code ?? "",
    //             Description: item.Description ?? item.ItemName ?? item.description ?? "",
    //             Quantity: Number(item.Quantity ?? item.quantity ?? 0),
    //             Price: Number(item.Price ?? item.price ?? item.UnitPrice ?? 0),
    //             Tax: Number(item.Tax ?? item.tax ?? item.TaxAmount ?? 0),
    //             Discount: Number(item.Discount ?? item.discount ?? item.DiscountAmt ?? 0),
    //             TaxCode: item.TaxCode ?? "",
    //             Warehouse: item.Warehouse ?? item.warehouse ?? "",
    //             DelWarehouse: item.DelWarehouse ?? item.delWarehouse ?? "",
    //             SerialNo: item.SerialNo ?? "",
    //         }));

    //         const paymentDetails = addedPayments.map((payment) => ({
    //             ...payment.paymentDetails,
    //             Amount: Number(payment.amount) || 0,
    //         }));

    //         const requestData = {
    //             UserId: userId,
    //             // The item-details request in this page currently uses VAKM as BranchCode.
    //             Branch: "VAKM",
    //             RegMode: "SalesInvoice",
    //             Action: "ADD",
    //             TransType: transType,
    //             DocMod: "SalesInvoice",

    //             CardCode: customerDetails.CardCode || customerCode,
    //             CardName: customerDetails.CardName || "",
    //             TinNo: customerDetails.GSTinNo || "",
    //             GSTType: selectedGSTType,
    //             PlaceOfSupply: selectedPlaceOfSupply,
    //             SalesEmployee: selectedSalesEmployee,
    //             FinanceType: selectedFinanceType,
    //             FinanceNo: financeNo,
    //             ARInvoiceId: String(
    //                 selectedDocument?.DocEntry ?? selectedDocument?.docEntry ??
    //                 selectedDocument?.InvoiceId ?? selectedDocument?.invoiceId ?? ""
    //             ),

    //             PostingDate: invoiceDate || null,
    //             DueDate: deliveryDate || invoiceDate || null,

    //             Remarks: [
    //                 notes.trim(),
    //                 documentNumber ? `Document Number: ${documentNumber}` : "",
    //                 deliveryAddress ? `Delivery Address: ${deliveryAddress}` : "",
    //                 deliveryPinCode ? `Delivery PinCode: ${deliveryPinCode}` : "",
    //                 refBy ? `Ref By: ${refBy}` : "",
    //                 selectedCreditType ? `Type Of Credit: ${selectedCreditType}` : "",
    //                 selectedApproval ? `Approved By: ${selectedApproval}` : "",
    //                 appliedAmount ? `Applied Amount: ${appliedAmount}` : "",
    //                 `Export: ${isExport ? "Yes" : "No"}`,
    //                 `Delivery: ${isDelivery ? "Yes" : "No"}`,
    //             ].filter(Boolean).join(" | "),
    //             Currency: "",
    //             ExchangeRate: "1",

    //             DocTotal: documentTotal,
    //             AdvanceAmount: Number(totalFinanceDP) || 0,
    //             DiscountAmount: Number(discountAmount) ||
    //                 (Number(discountPercent) > 0 ? invoiceSummary.effectiveDiscount : 0),
    //             DiscountPercentage: Number(discountPercent) || 0,
    //             TaxAmount: Number(invoiceSummary.totalTax) || 0,
    //             Rounding: Number(roundingAmount !== "" ? roundingAmount : invoiceSummary.effectiveRounding) || 0,

    //             TransportationCode: "",
    //             Indicator: transType,
    //             Exchange: exchange,

    //             OfferApplicable: false,
    //             IsPriceDeviate: false,

    //             ItemDetails: itemDetails,
    //             PaymentDetails: paymentDetails,
    //             StockTransfer: [],
    //             HeaderDetails: [{
    //                 DocumentNumber: documentNumber,
    //                 DeliveryDate: deliveryDate,
    //                 ExchangeAmount: Number(exchangeAmount) || 0,
    //                 FinanceTypeName: getFinanceOptionName(selectedFinanceType, financeType),
    //                 CreditType: selectedCreditType,
    //                 Approval: selectedApproval,
    //                 AppliedAmount: Number(appliedAmount) || 0,
    //                 DeliveryAddress: deliveryAddress,
    //                 DeliveryPinCode: deliveryPinCode,
    //                 CustomerMobile: customerMobile,
    //                 TotalFinanceDP: Number(totalFinanceDP) || 0,
    //                 TCSAmount: Number(tcsAmount) || 0,
    //                 IsExport: isExport,
    //                 IsDelivery: isDelivery,
    //                 RefBy: refBy,
    //                 CopyFromType: copyFromType,
    //             }],
    //             IsConfirmed: false,
    //             PrinterName: "",
    //         };

    //         const response = await axios.post(
    //             `${API_ROUTES.apiBaseUrl}/api/Common/SOAdd`,
    //             requestData,
    //             { headers: { "Content-Type": "application/json" } }
    //         );

    //         const result = response.data?.data ?? response.data?.Data ?? response.data;
    //         const succeeded = result?.success ?? result?.Success ?? response.data?.success ?? response.data?.Success;

    //         if (succeeded === false) {
    //             throw new Error(
    //                 result?.message ?? result?.Message ??
    //                 response.data?.message ?? response.data?.Message ??
    //                 "Sales invoice could not be saved."
    //             );
    //         }

    //         window.alert(
    //             result?.message ?? result?.Message ??
    //             response.data?.message ?? response.data?.Message ??
    //             "Sales invoice saved successfully."
    //         );
    //         onCancel();
    //     } catch (error: any) {
    //         console.error("SOAdd API Save Error:", error);
    //         const message =
    //             error?.response?.data?.message ??
    //             error?.response?.data?.Message ??
    //             error?.response?.data?.title ??
    //             error?.message ??
    //             "An error occurred while saving the sales invoice.";
    //         window.alert(message);
    //     } finally {
    //         setSaving(false);
    //     }
    // };

    return (
        <div className="si-page">
            <form className="si-form" onSubmit={handleSubmit}>
                {/* CUSTOMER DETAILS - SEPARATE PANEL */}
                <section className="si-main-panel si-customer-panel si-customer-ribbon">

                    <div className="si-customer-grid">
                        <div className="si-field">
                            <label htmlFor="si-customer-code">
                                Customer Code <span className="si-required">*</span>
                            </label>

                            <div className="si-search-wrapper">
                                <div className="si-input-wrapper">
                                    <svg
                                        className="si-search-icon"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        width="18"
                                        height="18"
                                        aria-hidden="true"
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m16 16 4 4" />
                                    </svg>

                                    <input
                                        id="si-customer-code"
                                        type="text"
                                        value={customerCode}
                                        onChange={(event) =>
                                            handleCustomerSearch(event.target.value)
                                        }
                                        onFocus={() => {
                                            const trimmed = customerCode.trim().toLowerCase();
                                            const isAlreadySelected =
                                                trimmed.length > 0 &&
                                                (selectedCustomerCodeRef.current.toLowerCase() === trimmed ||
                                                    customerDetails?.CardCode?.toLowerCase() === trimmed);

                                            if (!isAlreadySelected && trimmed.length >= 2) {
                                                setShowDropdown(true);
                                            }
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Enter customer code..."
                                        autoComplete="off"
                                        required
                                    />

                                    {customerCode && (
                                        <button
                                            type="button"
                                            className="si-clear-btn"
                                            onClick={handleClear}
                                            title="Clear customer"
                                            aria-label="Clear customer"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {showDropdown && (
                                    <div className="si-dropdown">
                                        {searching ? (
                                            <div className="si-no-results">
                                                <strong>Searching customers...</strong>
                                            </div>
                                        ) : suggestions.length > 0 ? (
                                            <>
                                                <div className="si-dropdown-heading">
                                                    Matching Customers
                                                    <span>{suggestions.length}</span>
                                                </div>

                                                {suggestions.map((customer, index) => (
                                                    <button
                                                        type="button"
                                                        key={customer.custId}
                                                        className={`si-dropdown-item ${activeIndex === index
                                                            ? "si-dropdown-active"
                                                            : ""
                                                            }`}
                                                        onPointerDown={(event) => {
                                                            event.preventDefault();
                                                            void handleSelectCustomer(customer);
                                                        }}
                                                    >
                                                        <div className="si-customer-avatar">
                                                            {customer.custId
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </div>

                                                        <div className="si-dropdown-details">
                                                            <strong>{customer.custId}</strong>
                                                            <span>Customer code</span>
                                                        </div>

                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            width="17"
                                                            height="17"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="m9 18 6-6-6-6" />
                                                        </svg>
                                                    </button>
                                                ))}
                                            </>
                                        ) : (
                                            <div className="si-no-results">
                                                <div className="si-no-results-icon">⌕</div>
                                                <strong>
                                                    {customerError || "No customers found"}
                                                </strong>
                                                <span>
                                                    Search using a valid SAP customer code.
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-name">Customer Name</label>
                            <input
                                id="si-customer-name"
                                value={customerDetails?.CardName ?? ""}
                                readOnly
                                placeholder={
                                    loadingDetails
                                        ? "Loading customer..."
                                        : "Customer Name..."
                                }
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-mobile">Mobile Number</label>
                            <input
                                id="si-customer-mobile"
                                value={customerDetails?.County ?? ""}
                                readOnly
                                placeholder="Mobile No..."
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-place-of-supply">Place of Supply</label>
                            <select
                                id="si-place-of-supply"
                                value={selectedPlaceOfSupply}
                                onChange={(event) => setSelectedPlaceOfSupply(event.target.value)}
                                disabled={loadingDropdowns || placeOfSupplyOptions.length === 0}
                            >
                                <option value="">
                                    {loadingDropdowns ? "Loading..." : "Select Place of Supply"}
                                </option>
                                {placeOfSupplyOptions.map((option) => (
                                    <option key={option.Code} value={option.Code}>
                                        {option.Name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-gst-type">GST Type</label>
                            <select
                                id="si-gst-type"
                                value={selectedGSTType}
                                onChange={(event) => setSelectedGSTType(event.target.value)}
                                disabled={loadingDropdowns || gstTypes.length === 0}
                            >
                                <option value="">
                                    {loadingDropdowns ? "Loading..." : "Select GST Type"}
                                </option>
                                {gstTypes.map((option) => (
                                    <option key={option.Code} value={option.Code}>
                                        {option.Name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-balance">Customer Balance</label>
                            <input
                                id="si-customer-balance"
                                value={customerDetails ? Number(customerDetails.Balance ?? 0).toFixed(2) : ""}
                                readOnly
                                placeholder="Customer balance"
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-trans-type">Trans. Type</label>
                            <select
                                id="si-trans-type"
                                value={transType}
                                onChange={(event) => setTransType(event.target.value)}
                            >
                                <option value="GA">GST Tax Invoice</option>
                                <option value="BS">Bill Of Supply</option>
                                <option value="GD">GST Debit Memo</option>
                            </select>
                        </div>

                        {/* VIEW DETAILS BUTTON BESIDE CUSTOMER FIELDS */}
                        <div className="si-customer-action-field">
                            {customerDetails && (
                                <button
                                    type="button"
                                    className="si-view-details-btn"
                                    onClick={() => setShowCustomerDetails(true)}
                                >
                                    View Customer Details <kbd className="si-kbd">F1</kbd>
                                    <span aria-hidden="true">↗</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {customerError && !showDropdown && !customerDetails && (
                        <div className="si-field-hint" role="alert">
                            {customerError}
                        </div>
                    )}
                    {dropdownError && (
                        <div className="si-field-hint" role="alert">
                            {dropdownError}
                        </div>
                    )}

                </section>

                {/* INVOICE DETAILS - SEPARATE PANEL */}
                <section className="si-main-panel si-invoice-panel">
                    <ThemePopup
                        open={popup.open}
                        message={popup.message}
                        type={popup.type}
                        onClose={() =>
                            setPopup(prev => ({ ...prev, open: false }))
                        }
                    />

                    <div className="si-item-search-panel">
                        <div className="si-item-search-field">
                            <label htmlFor="si-search-by">Search By</label>
                            <select
                                id="si-search-by"
                                value={itemSearchBy}
                                onChange={(event) => {
                                    itemRequestId.current += 1;
                                    setItemSearchBy(event.target.value);
                                    setItemSearchText("");
                                    setSearchText("");
                                    setItemSuggestions([]);
                                    setShowItemDropdown(false);
                                    setItemSelectionError("");
                                }}
                            >
                                <option value="Barcode">Barcode</option>
                                <option value="Item">Item</option>
                                <option value="DocNum">DocNum</option>
                                <option value="CmbiOff">CmbiOff</option>
                            </select>
                        </div>

                        <div className="si-item-search-field si-item-lookup-field">
                            <label htmlFor="si-item-search">Search Item</label>

                            <div className="si-item-search-wrap">
                                <svg
                                    viewBox="0 0 24 24"
                                    width="17"
                                    height="17"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="m16 16 4 4" />
                                </svg>

                                <input
                                    id="si-item-search"
                                    value={itemSearchText}
                                    onChange={(event) => {
                                        const value = event.target.value;

                                        setItemSearchText(value);
                                        setSearchText(value);
                                        setShowItemDropdown(value.trim().length > 1);
                                    }}
                                    onFocus={() =>
                                        setShowItemDropdown(itemSearchText.trim().length > 1)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === "Escape") {
                                            setShowItemDropdown(false);
                                        }
                                    }}
                                    placeholder={
                                        itemSearchBy === "Barcode"
                                            ? "Scan or enter barcode..."
                                            : itemSearchBy === "DocNum"
                                                ? "Enter document number..."
                                                : "Search by item name or code..."
                                    }
                                    autoComplete="off"
                                />

                                {itemSearchText && (
                                    <button
                                        type="button"
                                        className="si-item-clear"
                                        onClick={() => {
                                            setItemSearchText("");
                                            setSearchText("");
                                            setItemSuggestions([]);
                                            setShowItemDropdown(false);
                                        }}
                                        aria-label="Clear item search"
                                    >
                                        ×
                                    </button>
                                )}

                                {showItemDropdown && (
                                    <div className="si-item-dropdown">
                                        {searchingItems ? (
                                            <div className="si-item-dropdown-message">Searching items...</div>
                                        ) : itemSuggestions.length > 0 ? (
                                            <div className="si-item-results">
                                                {itemSuggestions.map((item: any, index: number) => (
                                                    <button
                                                        type="button"
                                                        className="si-item-result"
                                                        key={item.code || index}
                                                        disabled={loadingSelectedItem}
                                                        onClick={() => void handleSelectItem(item)}
                                                        title={item.description}
                                                    >
                                                        <span>{item.description}</span>
                                                        {loadingSelectedItem ? <small>Loading...</small> : null}
                                                    </button>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="si-item-dropdown-message">No items found</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="si-item-search-field si-sales-employee-field">
                            <label htmlFor="si-sales-employee">Sales Employee</label>
                            <select
                                id="si-sales-employee"
                                value={selectedSalesEmployee}
                                onChange={(e) => setSelectedSalesEmployee(e.target.value)}
                                className="w-full border rounded-md px-3 py-2 text-sm"
                            >
                                <option value="">Select Sales Employee</option>
                                {salesEmployees.map((employee, index) => (
                                    <option key={`${employee}-${index}`} value={employee}>
                                        {employee}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="si-item-search-field si-approved-by-field">
                            <label htmlFor="si-approved-by">Approved By</label>
                            <select
                                id="si-approved-by"
                                value={selectedApproval}
                                onChange={(e) => setSelectedApproval(e.target.value)}
                                className="w-full border rounded-md px-3 py-2 text-sm"
                            >
                                <option value="">Select Approved By</option>
                                {approvalList.map((approval, index) => (
                                    <option key={`${approval.descr}-${index}`} value={approval.descr}>
                                        {approval.descr}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {itemSelectionError && (
                        <div className="si-field-hint" role="alert">{itemSelectionError}</div>
                    )}

                    <div className="si-items-grid-wrap">
                        <div className="si-items-grid-heading">
                            <div>
                                <strong>Invoice Items</strong>
                                <span>{selectedItems.length} items added</span>
                            </div>
                            <span className="si-items-grid-hint">Search and select an item to add it to this invoice</span>
                        </div>
                        <div className="si-items-table-scroll">
                            <table className="si-items-table si-items-dynamic-table">
                                <thead>
                                    <tr>
                                        <th>WARR</th>
                                        <th>LineId</th>
                                        <th>Description</th>
                                        <th>TaxCode</th>
                                        <th>SalesEmployee</th>
                                        <th>MRP</th>
                                        <th>Floor Price</th>
                                        <th>Cumulative</th>
                                        <th>Warehouse</th>
                                        <th>Del. Warehouse</th>
                                        <th>Quantity</th>
                                        <th>Details</th>
                                        <th className="si-item-action-header">Delete</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedItems.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={13}
                                                className="si-items-empty-row"
                                            >
                                                No items added. Search for an item above.
                                            </td>
                                        </tr>
                                    ) : selectedItems.map((item: any, index) => {
                                        const currentTaxCode = String(item.TaxCode ?? item.taxCode ?? "");
                                        const hasTaxInList = taxCode.some((t: any) =>
                                            String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "") === currentTaxCode
                                        );
                                        return (
                                            <tr key={`${item.code || item.ItemCode || "item"}-${index}`}>
                                                <td className="si-grid-center">
                                                    <input
                                                        type="checkbox"
                                                        className="si-grid-checkbox"
                                                        checked={Boolean(item.chkwrty ?? item.Warranty ?? false)}
                                                        onChange={(e) => handleUpdateItemField(index, "chkwrty", e.target.checked)}
                                                        aria-label={`Warranty line ${index + 1}`}
                                                    />
                                                </td>
                                                <td className="si-grid-center">{item.LineId ?? index + 1}</td>
                                                <td className="si-grid-desc" title={String(item.description ?? item.Description ?? "")}>
                                                    {item.description ?? item.Description ?? "—"}
                                                </td>
                                                <td>
                                                    <select
                                                        className="si-grid-select"
                                                        value={currentTaxCode}
                                                        onChange={(e) => handleUpdateItemField(index, "TaxCode", e.target.value)}
                                                        aria-label={`Tax code line ${index + 1}`}
                                                    >
                                                        <option value="">Select</option>
                                                        {/* {currentTaxCode && !hasTaxInList && (
                                                            <option value={currentTaxCode}>{currentTaxCode}</option>
                                                        )} */}
                                                        {taxCode.map((t: any, tIdx: number) => {
                                                            const val = String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "");
                                                            const lbl = String(t.Name ?? t.name ?? t.TaxName ?? val);
                                                            return (
                                                                <option key={`${val}-${tIdx}`} value={val}>
                                                                    {lbl}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </td>
                                                <td>
                                                    <select
                                                        className="si-grid-select"
                                                        value={String(item.SalesEmployee ?? item.salesEmployee ?? selectedSalesEmployee ?? "")}
                                                        onChange={(e) => handleUpdateItemField(index, "SalesEmployee", e.target.value)}
                                                        aria-label={`Sales employee line ${index + 1}`}
                                                    >
                                                        <option value="">Select</option>
                                                        {salesEmployees.map((emp, eIdx) => (
                                                            <option key={`${emp}-${eIdx}`} value={emp}>
                                                                {emp}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td>{item.MRP ?? "—"}</td>
                                                <td>{item.Price ?? item.price ?? "—"}</td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        className="si-grid-input"
                                                        value={item.Cumulative ?? item.cumulative ?? 0}
                                                        onChange={(e) =>
                                                            handleUpdateItemField(
                                                                index,
                                                                "Cumulative",
                                                                e.target.value
                                                            )
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (e.key === "Enter") {
                                                                e.preventDefault();

                                                                const cumulativeValue =
                                                                    Number(e.currentTarget.value) || 0;

                                                                const updatedRows = selectedItems.map(
                                                                    (row, rowIndex) => {
                                                                        if (rowIndex !== index) return row;

                                                                        return {
                                                                            ...row,
                                                                            Cumulative: cumulativeValue,
                                                                            cumulative: cumulativeValue,
                                                                        };
                                                                    }
                                                                );

                                                                setSelectedItems(updatedRows);

                                                                // Call API with the updated Cumulative value.
                                                                void callCalculateTotals(updatedRows);
                                                            }
                                                        }}
                                                        aria-label={`Cumulative line ${index + 1}`}
                                                    />
                                                </td>
                                                <td>{String(item.Warehouse ?? item.warehouse ?? "—")}</td>
                                                <td>
                                                    <select
                                                        className="si-grid-select"
                                                        value={String(item.DelWarehouse ?? item.delWarehouse ?? item.DeliveryWarehouse ?? "")}
                                                        onChange={(e) => handleUpdateItemField(index, "DelWarehouse", e.target.value)}
                                                        aria-label={`Delivery warehouse line ${index + 1}`}
                                                    >
                                                        <option value="">Select</option>
                                                        {deliveryWarehouses.map((wh) => (
                                                            <option key={wh.whsCode} value={wh.whsCode}>
                                                                {wh.whsCode}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td>
                                                    <div className="si-qty-stepper">
                                                        <button
                                                            type="button"
                                                            className="si-qty-btn"
                                                            onClick={() => {
                                                                const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
                                                                handleUpdateItemField(index, "Quantity", Math.max(1, curr - 1));
                                                            }}
                                                            aria-label={`Decrease quantity line ${index + 1}`}
                                                        >
                                                            −
                                                        </button>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            className="si-grid-input si-grid-input-qty"
                                                            value={item.Quantity ?? item.quantity ?? 1}
                                                            onChange={(e) => handleUpdateItemField(index, "Quantity", e.target.value)}
                                                            aria-label={`Quantity line ${index + 1}`}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="si-qty-btn"
                                                            onClick={() => {
                                                                const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
                                                                handleUpdateItemField(index, "Quantity", curr + 1);
                                                            }}
                                                            aria-label={`Increase quantity line ${index + 1}`}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="si-grid-btn"
                                                        onClick={() => setActiveItemIndex(index)}
                                                    >
                                                        View
                                                    </button>
                                                </td>
                                                <td className="si-item-action-cell">
                                                    <button
                                                        type="button"
                                                        className="si-item-delete-btn si-item-delete-icon-btn"
                                                        onClick={() => handleDeleteItem(index)}
                                                        title="Delete item"
                                                        aria-label={`Delete item ${item.code || item.ItemCode || index + 1}`}
                                                    >
                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            width="14"
                                                            height="14"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.9"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="M3 6h18" />
                                                            <path d="M8 6V4h8v2" />
                                                            <path d="m19 6-1 14H6L5 6" />
                                                            <path d="M10 11v5M14 11v5" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* ADDITIONAL DETAILS - OPEN EACH SECTION IN ITS OWN POPUP */}
                    <div className="si-additional-actions">
                        <div className="si-additional-actions-heading">
                            <div>
                                <strong>Additional Details</strong>
                                <span>Open a section only when you need to enter its details.</span>
                            </div>
                        </div>

                        <div className="si-additional-actions-grid">
                            <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("document")}>
                                <span className="si-additional-action-icon">▤</span>
                                <span><strong>Document <kbd className="si-kbd si-kbd-dark">F2</kbd></strong><small>{documentNumber || "DocNum and DocDate"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>

                            <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("exchange")}>
                                <span className="si-additional-action-icon">⇄</span>
                                <span><strong>Exchange <kbd className="si-kbd si-kbd-dark">F3</kbd></strong><small>{exchange === "YES" ? `Yes · ₹${exchangeAmount || "0.00"}` : "No exchange"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>

                            <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("finance")}>
                                <span className="si-additional-action-icon">₹</span>
                                <span><strong>Finance <kbd className="si-kbd si-kbd-dark">F4</kbd></strong><small>{selectedFinanceType ? getFinanceOptionName(selectedFinanceType, financeType) : "Finance and credit details"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>

                            <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("delivery")}>
                                <span className="si-additional-action-icon">⌖</span>
                                <span><strong>Delivery <kbd className="si-kbd si-kbd-dark">F5</kbd></strong><small>{isDelivery ? "Delivery selected" : "Address and delivery options"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>

                            <button type="button" className="si-additional-action-btn" onClick={() => setActiveAdditionalModal("copyFrom")}>
                                <span className="si-additional-action-icon">⧉</span>
                                <span><strong>Copy From <kbd className="si-kbd si-kbd-dark">F6</kbd></strong><small>{copyFromType === "SalesOrder" ? "Sales Order" : "Sales Quotation"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>

                            <button
                                type="button"
                                className="si-additional-action-btn"
                                disabled={selectedItems.length === 0}
                                onClick={() => {
                                    void handleOpenSerialAllocation();
                                }}
                            >
                                <span className="si-additional-action-icon">#</span>
                                <span><strong>Serial</strong><small>{selectedItems.length > 0 ? `${selectedItems.length} items` : "Add items first"}</small></span>
                                <span className="si-additional-action-arrow">↗</span>
                            </button>
                        </div>
                    </div>

                </section>

                {/* INVOICE SUMMARY & PAYMENT PANEL (RIGHT COLUMN) */}
                <section className="si-main-panel si-summary-panel">
                    <div className="si-summary-header">
                        <span className="si-summary-title">Invoice Totals</span>
                        <span className="si-summary-badge">{paymentMethod}</span>
                    </div>

                    <div className="si-totals-grid">
                        <div className="si-total-row">
                            <label>Total Before Discount</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly"
                                value={invoiceSummary.totalBeforeDiscount.toFixed(2)}
                            />
                        </div>


                        <div className="si-total-row si-total-discount-row">
                            <label>Discount</label>

                            <div className="si-discount-inputs">

                                {/* Discount Percentage */}
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="0"
                                    value={discountPercent}
                                    onChange={(e) => {
                                        const value = e.target.value;

                                        setDiscountPercent(value);
                                        setDiscountAmount("");

                                        void callCalculateTotals(
                                            selectedItems,
                                            value,
                                            ""
                                        );
                                    }}
                                />

                                <span>%</span>

                                {/* Discount Amount */}
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                    value={discountAmount}
                                    onChange={(e) => {
                                        const value = e.target.value;

                                        setDiscountAmount(value);
                                        setDiscountPercent("");

                                        void callCalculateTotals(
                                            selectedItems,
                                            "",
                                            value
                                        );
                                    }}
                                />

                            </div>
                        </div>


                        <div className="si-total-row">
                            <label>Rounding</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder={invoiceSummary.effectiveRounding.toFixed(2)}
                                value={roundingAmount}
                                onChange={(e) => setRoundingAmount(e.target.value)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>Tax</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly"
                                value={invoiceSummary.totalTax.toFixed(2)}
                            />
                        </div>

                        <div className="si-total-row si-total-highlight">
                            <label>Total</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly si-total-grand-input"
                                value={(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>Total Finance DP</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={totalFinanceDP}
                                onChange={(e) => setTotalFinanceDP(e.target.value)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>TCS</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={tcsAmount}
                                onChange={(e) => setTcsAmount(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        className="si-payment-trigger-btn"
                        disabled={selectedItems.length === 0}
                        title={selectedItems.length === 0 ? "Add at least one item first (F7)" : "Open Payment Details (F7)"}
                        onClick={() => {
                            setPaymentError("");
                            setShowPaymentModal(true);
                        }}
                    >
                        Payment Details <kbd className="si-kbd">F7</kbd>
                        <span aria-hidden="true">↗</span>
                    </button>
                </section>

                {/* FORM BUTTONS */}
                <div className="si-form-actions">
                    <button
                        type="button"
                        className="si-secondary-btn"
                        onClick={onCancel}
                    >
                        Cancel <kbd className="si-kbd si-kbd-dark">Esc</kbd>
                    </button>

                    <button
                        type="submit"
                        className="si-primary-btn"
                        disabled={!canSave || saving}
                    >
                        {saving ? "Saving..." : "Create Invoice"} <kbd className="si-kbd">F8</kbd>
                    </button>
                </div>
            </form>

            {/* LINE ITEM DETAILS MODAL */}
            {activeItemIndex !== null && selectedItems[activeItemIndex] && (() => {
                const activeItem = selectedItems[activeItemIndex];
                return (
                    <div
                        className="si-modal-backdrop"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setActiveItemIndex(null);
                            }
                        }}
                    >
                        <section
                            className="si-details-modal si-item-details-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="si-item-details-title"
                        >
                            <div className="si-modal-header">
                                <div>
                                    <span className="si-modal-eyebrow">
                                        LINE {activeItem.LineId ?? activeItemIndex + 1} · DETAILS
                                    </span>
                                    <h2 id="si-item-details-title">
                                        {activeItem.description ?? activeItem.Description ?? "Item Details"}
                                    </h2>
                                    <p>
                                        Code: {activeItem.code || activeItem.ItemCode || "—"} · MRP {activeItem.MRP ?? "—"} · Floor {activeItem.Price ?? activeItem.price ?? "—"}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="si-modal-close"
                                    onClick={() => setActiveItemIndex(null)}
                                    aria-label="Close item details"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="si-payment-modal-body">
                                <div className="si-field">
                                    <label htmlFor="si-modal-inv-type">ChooseInvoiceType</label>
                                    <select
                                        id="si-modal-inv-type"
                                        value={String(activeItem.SITypeCmb ?? activeItem.SIType ?? "ChooseInvoiceType")}
                                        onChange={(e) => handleUpdateItemField(activeItemIndex, "SITypeCmb", e.target.value)}
                                    >
                                        <option value="ChooseInvoiceType">ChooseInvoiceType</option>
                                        <option value="SalesInvoice">Sales Invoice</option>
                                        <option value="GSTInvoice">GST Invoice</option>
                                        <option value="Advance">Advance</option>
                                    </select>
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-ins-type">Ins.Type</label>
                                    <select
                                        id="si-modal-ins-type"
                                        value={String(activeItem.InsType ?? "")}
                                        onChange={(e) =>
                                            handleUpdateItemField(activeItemIndex, "InsType", e.target.value)
                                        }
                                    >
                                        <option value="">None</option>

                                        {insType.map((type, index) => (
                                            <option key={index} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="si-field">
                                    <label>Donum</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.DONum ?? activeItem.DONumber ?? "—")} />
                                </div>

                                <div className="si-field">
                                    <label>Type</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.InvDE ?? activeItem.Type ?? "—")} />
                                </div>

                                <div className="si-field">
                                    <label>AgeDays</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.AgeDays ?? 0)} />
                                </div>

                                <div className="si-field">
                                    <label>InStock / BranchStock</label>
                                    <input
                                        readOnly
                                        className="si-readonly-input"
                                        value={`${activeItem.InStock ?? activeItem.Instock ?? "0.00"} / ${activeItem.BranchStock ?? activeItem.Branchstock ?? "0.00"}`}
                                    />
                                </div>

                                <div className="si-field">
                                    <label>
                                        <button
                                            type="button"
                                            className="si-label-trigger"
                                            onClick={() => {
                                                setInvoiceSearchQuery("");
                                                const currentDocNum = String(activeItem.InvoiceNumber ?? "");
                                                const matched = invoiceList.find(
                                                    (inv) => String(inv.docNum) === currentDocNum
                                                ) ?? null;
                                                setSelectedInvoiceRow(matched);
                                                setShowInvoiceListModal(true);
                                            }}
                                        >
                                            InvoiceNumber <span>↗</span>
                                        </button>
                                    </label>
                                    <input
                                        readOnly
                                        className="si-readonly-input si-clickable-input"
                                        value={String(activeItem.InvoiceNumber ?? "")}
                                        placeholder="Click to choose invoice..."
                                        onClick={() => {
                                            setInvoiceSearchQuery("");
                                            const currentDocNum = String(activeItem.InvoiceNumber ?? "");
                                            const matched = invoiceList.find(
                                                (inv) => String(inv.docNum) === currentDocNum
                                            ) ?? null;
                                            setSelectedInvoiceRow(matched);
                                            setShowInvoiceListModal(true);
                                        }}
                                    />
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-free-text">FreeText</label>
                                    <input
                                        id="si-modal-free-text"
                                        type="text"
                                        value={String(activeItem.FreeText ?? "")}
                                        onChange={(e) => handleUpdateItemField(activeItemIndex, "FreeText", e.target.value)}
                                        placeholder="Optional text..."
                                    />
                                </div>
                            </div>

                            <div className="si-modal-footer">
                                <button
                                    type="button"
                                    className="si-modal-done"
                                    onClick={() => setActiveItemIndex(null)}
                                >
                                    Done
                                </button>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {/* INVOICE LIST PICKER MODAL */}
            {showInvoiceListModal && activeItemIndex !== null && (() => {
                const query = invoiceSearchQuery.trim().toLowerCase();
                const filteredInvoices = invoiceList.filter((inv) => {
                    if (!query) return true;
                    return (
                        String(inv.docNum ?? "").toLowerCase().includes(query) ||
                        String(inv.docEntry ?? "").toLowerCase().includes(query) ||
                        String(inv.rowId ?? "").toLowerCase().includes(query)
                    );
                });

                const handleChooseInvoice = () => {
                    if (!selectedInvoiceRow) return;
                    handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(selectedInvoiceRow.docNum ?? ""));
                    setShowInvoiceListModal(false);
                };

                return (
                    <div
                        className="si-modal-backdrop si-modal-backdrop-top"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setShowInvoiceListModal(false);
                            }
                        }}
                    >
                        <section
                            className="si-details-modal si-invoice-list-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="si-invoice-list-title"
                        >
                            <div className="si-modal-header">
                                <div>
                                    <span className="si-modal-eyebrow">INVOICE LIST</span>
                                    <h2 id="si-invoice-list-title">Select Invoice Number</h2>
                                    <p>{filteredInvoices.length} of {invoiceList.length} invoices</p>
                                </div>

                                <button
                                    type="button"
                                    className="si-modal-close"
                                    onClick={() => setShowInvoiceListModal(false)}
                                    aria-label="Close invoice list"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="si-invoice-list-search-wrap">
                                <input
                                    type="text"
                                    className="si-invoice-list-search"
                                    placeholder="Search by DocNum, DocEntry, or RowId..."
                                    value={invoiceSearchQuery}
                                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div className="si-invoice-list-scroll">
                                <table className="si-items-table si-invoice-list-table">
                                    <thead>
                                        <tr>
                                            <th>RowId</th>
                                            <th>DocEntry</th>
                                            <th>DocNum</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredInvoices.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="si-items-empty-row">
                                                    No matching invoices found.
                                                </td>
                                            </tr>
                                        ) : filteredInvoices.map((inv, idx) => {
                                            const isSelected =
                                                selectedInvoiceRow !== null &&
                                                String(selectedInvoiceRow.docEntry) === String(inv.docEntry) &&
                                                String(selectedInvoiceRow.docNum) === String(inv.docNum);
                                            return (
                                                <tr
                                                    key={`${inv.rowId}-${inv.docEntry}-${idx}`}
                                                    className={isSelected ? "si-invoice-row-selected" : ""}
                                                    onClick={() => setSelectedInvoiceRow(inv)}
                                                    onDoubleClick={() => {
                                                        handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(inv.docNum ?? ""));
                                                        setShowInvoiceListModal(false);
                                                    }}
                                                >
                                                    <td>{inv.rowId}</td>
                                                    <td>{inv.docEntry}</td>
                                                    <td><strong>{inv.docNum}</strong></td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="si-modal-footer si-invoice-list-footer">
                                <button
                                    type="button"
                                    className="si-secondary-btn si-modal-cancel"
                                    onClick={() => setShowInvoiceListModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="si-modal-done"
                                    disabled={!selectedInvoiceRow}
                                    onClick={handleChooseInvoice}
                                >
                                    Choose
                                </button>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {/* ADDITIONAL DETAILS MODALS */}
            {activeAdditionalModal && (
                <div
                    className="si-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setActiveAdditionalModal(null);
                    }}
                >
                    <section
                        className="si-details-modal si-additional-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="si-additional-modal-title"
                    >
                        <div className="si-modal-header">
                            <div>
                                <span className="si-modal-eyebrow">INVOICE DETAILS</span>
                                <h2 id="si-additional-modal-title">
                                    {activeAdditionalModal === "document" ? "Document Details"
                                        : activeAdditionalModal === "exchange" ? "Exchange Details"
                                            : activeAdditionalModal === "finance" ? "Finance Details"
                                                : activeAdditionalModal === "delivery" ? "Delivery Details"
                                                    : "Copy From"}
                                </h2>
                                <p>Enter the details and select Done to return to the invoice.</p>
                            </div>
                            <button
                                type="button"
                                className="si-modal-close"
                                onClick={() => setActiveAdditionalModal(null)}
                                aria-label="Close additional details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="si-payment-modal-body si-additional-modal-body">
                            {activeAdditionalModal === "document" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-document-number">DocNum</label>
                                        <input id="si-document-number" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Document number" />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-document-date">DocDate</label>
                                        <input id="si-document-date" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
                                    </div>
                                </>
                            )}

                            {activeAdditionalModal === "exchange" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-exchange">Exchange</label>
                                        <select id="si-exchange" value={exchange} onChange={(e) => setExchange(e.target.value)}>
                                            <option value="NO">NO</option>
                                            <option value="YES">YES</option>
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-exchange-amount">Exchange Amount</label>
                                        <input id="si-exchange-amount" type="number" min="0" step="0.01" value={exchangeAmount} onChange={(e) => setExchangeAmount(e.target.value)} placeholder="0.00" />
                                    </div>
                                </>
                            )}

                            {activeAdditionalModal === "finance" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-finance-type">Finance Type</label>
                                        <select id="si-finance-type" value={selectedFinanceType} onChange={(e) => setSelectedFinanceType(e.target.value)}>
                                            <option value="">Select Finance Type</option>
                                            {financeType.map((item, index) => (
                                                <option key={`${item.code}-${index}`} value={item.code}>{item.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-finance-no">Finance No</label>
                                        <input id="si-finance-no" value={financeNo} onChange={(e) => setFinanceNo(e.target.value)} placeholder="Finance number" />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-credit-type">Type Of Credit</label>
                                        <select id="si-credit-type" value={selectedCreditType} onChange={(e) => setSelectedCreditType(e.target.value)}>
                                            <option value="">Select Credit Type</option>
                                            {creditType.map((item, index) => <option key={`${item}-${index}`} value={item}>{item}</option>)}
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-approved-by">Approved By</label>
                                        <select id="si-approved-by" value={selectedApproval} onChange={(e) => setSelectedApproval(e.target.value)}>
                                            <option value="">Select Approver</option>
                                            {approvalList.map((item, index) => (
                                                <option key={`${item.descr}-${index}`} value={item.descr}>{item.descr}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-applied-amount">Applied Amount</label>
                                        <input id="si-applied-amount" type="number" min="0" step="0.01" value={appliedAmount} onChange={(e) => setAppliedAmount(e.target.value)} placeholder="0.00" />
                                    </div>
                                </>
                            )}

                            {activeAdditionalModal === "delivery" && (
                                <>
                                    <div className="si-field si-additional-modal-full">
                                        <label htmlFor="si-delivery-address">Delivery Address</label>
                                        <textarea id="si-delivery-address" rows={3} value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Enter delivery address" />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-delivery-pincode">Delivery PinCode</label>
                                        <input id="si-delivery-pincode" value={deliveryPinCode} onChange={(e) => setDeliveryPinCode(e.target.value)} placeholder="Pin code" />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-delivery-date">Delivery Date</label>
                                        <input id="si-delivery-date" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-ref-by">Ref By</label>
                                        <input id="si-ref-by" value={refBy} onChange={(e) => setRefBy(e.target.value)} placeholder="Reference by" />
                                    </div>
                                    <div className="si-invoice-checkboxes si-additional-modal-full">
                                        <label><input type="checkbox" checked={isExport} onChange={(e) => setIsExport(e.target.checked)} /> Export</label>
                                        <label><input type="checkbox" checked={isDelivery} onChange={(e) => setIsDelivery(e.target.checked)} /> Delivery</label>
                                    </div>
                                </>
                            )}

                            {activeAdditionalModal === "copyFrom" && (
                                <>
                                    <div className="si-field si-additional-modal-full">
                                        <label htmlFor="si-copy-from-type">Select Document Type</label>
                                        <select
                                            id="si-copy-from-type"
                                            value={copyFromType}
                                            onChange={(e) => handleDocumentModeChange(e.target.value)}
                                        >
                                            <option value="SalesOrder">Sales Order</option>
                                            <option value="SalesQuotation">Sales Quotation</option>
                                        </select>
                                    </div>

                                    <div className="si-document-results si-additional-modal-full">
                                        <div className="si-document-results-heading">
                                            <strong>{copyFromType === "SalesOrder" ? "Sales Orders" : "Sales Quotations"}</strong>
                                            <span>{documentRows.length} record(s)</span>
                                        </div>

                                        {documentLoading && (
                                            <div className="si-document-state">
                                                <span className="si-document-spinner" /> Loading documents...
                                            </div>
                                        )}

                                        {!documentLoading && documentError && (
                                            <div className="si-document-state si-document-error">{documentError}</div>
                                        )}

                                        {!documentLoading && !documentError && documentRows.length === 0 && (
                                            <div className="si-document-state">Choose a document type to load available documents.</div>
                                        )}

                                        {!documentLoading && documentRows.length > 0 && (
                                            <div className="si-document-table-wrap">
                                                <table className="si-document-table">
                                                    <thead>
                                                        <tr>
                                                            {Object.keys(documentRows[0]).map((column) => (
                                                                <th key={column}>{column}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {documentRows.map((row, rowIndex) => (
                                                            <tr
                                                                key={String(row.DocEntry ?? row.docEntry ?? row.DocNum ?? row.docNum ?? rowIndex)}
                                                                className={selectedDocument === row ? "si-document-selected" : ""}
                                                                onClick={() => setSelectedDocument(row)}
                                                                onDoubleClick={() => setSelectedDocument(row)}
                                                            >
                                                                {Object.keys(documentRows[0]).map((column) => (
                                                                    <td key={column} title={String(row[column] ?? "")}>
                                                                        {row[column] === null || row[column] === undefined || row[column] === ""
                                                                            ? "—"
                                                                            : typeof row[column] === "object"
                                                                                ? JSON.stringify(row[column])
                                                                                : String(row[column])}
                                                                    </td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>

                                    {selectedDocument && (
                                        <div className="si-document-selected-info si-additional-modal-full">
                                            Selected document: <strong>{String(selectedDocument.DocNum ?? selectedDocument.docNum ?? selectedDocument.DocEntry ?? selectedDocument.docEntry ?? "Selected")}</strong>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="si-modal-footer">
                            <button type="button" className="si-modal-done" onClick={() => setActiveAdditionalModal(null)}>
                                Done
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* SERIAL NO ALLOCATION MODAL */}
            {showSerialModal && (() => {
                const query = serialFindQuery.trim().toLowerCase();
                const filteredRows = serialHeaderRows
                    .map((item, idx) => ({ item, idx }))
                    .filter(({ item }) => {
                        if (!query) return true;
                        return (
                            String(item.ItemCode ?? item.itemCode ?? item.code ?? "").toLowerCase().includes(query) ||
                            String(item.ItemName ?? item.itemName ?? item.Description ?? item.description ?? "").toLowerCase().includes(query) ||
                            String(item.WhsCode ?? item.whsCode ?? item.Warehouse ?? item.warehouse ?? "").toLowerCase().includes(query)
                        );
                    });

                const activeEntry = serialHeaderRows[serialSelectedIdx];
                const requiredQty = Number(activeEntry?.Quantity ?? activeEntry?.quantity ?? 0) || 0;
                const activeWarehouse = String(
                    activeEntry?.WhsCode ?? activeEntry?.whsCode ??
                    activeEntry?.Warehouse ?? activeEntry?.warehouse ?? ""
                );
                const currentSerials = serialDraftMap[serialSelectedIdx] ?? [];
                const allocatedQty = currentSerials.filter((s) => s.selected).reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
                const balanceQty = Math.max(0, requiredQty - allocatedQty);

                const handleLoadSerial = async () => {
                    const val = serialLoadInput.trim();
                    if (!val || !activeEntry || serialScanLoading) return;

                    try {
                        setSerialScanLoading(true);
                        setSerialError("");

                        // Action 3 is the VB.NET scan-validation procedure call.
                        const response = await axios.post(
                            `${API_ROUTES.apiBaseUrl}/api/SerialBinAllocation/GetSerialDetails`,
                            getSerialActionRequest(activeEntry, "3", val)
                        );

                        const result = unwrapSerialResponse(response.data);
                        if (result?.success === false || result?.Success === false) {
                            throw new Error(
                                result?.message ?? result?.Message ?? "Invalid serial number."
                            );
                        }

                        const resultRows = getSerialResponseRows(response.data);
                        const serialResult = resultRows[0] ?? result;
                        const validatedSerial = String(
                            typeof serialResult === "string"
                                ? serialResult
                                : serialResult?.DistNumber ?? serialResult?.distNumber ??
                                serialResult?.SerialNo ?? serialResult?.serialNo ??
                                (typeof result === "string" ? result : "")
                        ).trim();

                        if (!validatedSerial) {
                            throw new Error("The scan validation API did not return a valid serial number.");
                        }

                        addSerialToDraft({
                            ...serialResult,
                            serialNo: validatedSerial,
                            quantity: Number(serialResult?.Quantity ?? serialResult?.quantity ?? 1) || 1,
                            warehouse: serialResult?.WhsCode ?? serialResult?.whsCode ?? activeWarehouse,
                            agingDays: Number(
                                serialResult?.AgingDays ?? serialResult?.agingDays ??
                                activeEntry.AgeDays ?? activeEntry.AgingDays ?? 0
                            ) || 0,
                            selected: true,
                        });
                    } catch (error: any) {
                        console.error("Serial scan Action 3 API Error:", error);
                        setSerialError(
                            error?.response?.data?.message ??
                            error?.response?.data?.Message ??
                            error?.message ??
                            "Unable to validate the scanned serial number."
                        );
                    } finally {
                        setSerialScanLoading(false);
                    }
                };

                const handleSelectSerialSuggestion = (serial: any) => {
                    addSerialToDraft(serial);
                };

                const readSerialValue = (value: any, ...keys: string[]) => {
                    for (const key of keys) {
                        const found = value?.[key];
                        if (found !== undefined && found !== null && found !== "") return found;
                    }
                    return "";
                };

                const normalizeReturnedSerial = (serial: any) => ({
                    ItemCode: String(readSerialValue(serial, "ItemCode", "itemCode") ?? ""),
                    LineNo: readSerialValue(serial, "LineNo", "lineNo", "LineNum", "lineNum"),
                    DistNumber: String(readSerialValue(serial, "DistNumber", "distNumber", "SerialNo", "serialNo") ?? ""),
                    SerialNo: String(readSerialValue(serial, "SerialNo", "serialNo", "DistNumber", "distNumber") ?? ""),
                    Quantity: Number(readSerialValue(serial, "Quantity", "quantity") || 0),
                    Select: readSerialValue(serial, "Select", "select", "Selected", "selected") ?? true,
                    WhsCode: String(readSerialValue(serial, "WhsCode", "whsCode", "Warehouse", "warehouse") ?? ""),
                    AgingDays: Number(readSerialValue(serial, "AgingDays", "agingDays", "AgeDays", "ageDays") || 0),
                    SysNumber: readSerialValue(serial, "SysNumber", "sysNumber") || null,
                    BinEntry: readSerialValue(serial, "BinEntry", "binEntry") || null,
                    InDate: readSerialValue(serial, "InDate", "inDate") || null,
                });

                const applyConfirmedSerialResult = (result: any) => {
                    const returnedRaw = readSerialValue(result, "SelectedSerials", "selectedSerials") ?? [];
                    const returnedSerials = Array.isArray(returnedRaw)
                        ? returnedRaw.map(normalizeReturnedSerial)
                        : [];
                    const updatedRaw = readSerialValue(result, "UpdatedRows", "updatedRows") ?? [];
                    const updatedRows = Array.isArray(updatedRaw) ? updatedRaw : [];

                    setSelectedItems((previous) => previous.map((row, sourceRowIndex) => {
                        const headersForRow = serialHeaderRows.filter(
                            (header) => Number(header.__sourceRowIndex) === sourceRowIndex
                        );
                        if (headersForRow.length === 0) return row;

                        const rowSerials = returnedSerials.filter((serial: any) =>
                            headersForRow.some((header) =>
                                String(header.ItemCode ?? "").trim().toLowerCase() ===
                                String(serial.ItemCode ?? "").trim().toLowerCase() &&
                                String(header.LineNo ?? "") === String(serial.LineNo ?? "")
                            )
                        );

                        const updatedRow: any = {
                            ...row,
                            SerialNo: rowSerials.map((serial: any) => serial.DistNumber).filter(Boolean).join(", "),
                            serials: rowSerials,
                            SelectedSerials: rowSerials,
                        };

                        const rowItemCode = String(
                            row.ItemCode ?? row.Product ?? row.code ?? ""
                        ).trim().toLowerCase();
                        const rowLineNo = String(row.LineNo ?? row.LineNum ?? row.LineId ?? sourceRowIndex);
                        const matchingUpdate = updatedRows.find((update: any) => {
                            const updateItemCode = String(
                                readSerialValue(update, "ItemCode", "itemCode") ?? ""
                            ).trim().toLowerCase();
                            const updateLineNo = String(readSerialValue(
                                update, "LineNo", "lineNo", "LineNum", "lineNum"
                            ) ?? "");
                            return updateItemCode === rowItemCode &&
                                (updateLineNo === "" || updateLineNo === rowLineNo);
                        });

                        if (matchingUpdate) {
                            const updatePrice = Boolean(readSerialValue(matchingUpdate, "UpdatePrice", "updatePrice"));
                            const updateTax = Boolean(readSerialValue(matchingUpdate, "UpdateTax", "updateTax"));
                            const updateCumulative = Boolean(readSerialValue(
                                matchingUpdate, "UpdateCumulative", "updateCumulative"
                            ));

                            if (updatePrice) {
                                const value = readSerialValue(matchingUpdate, "Price", "price");
                                if (value !== "") {
                                    updatedRow.Price = Number(value);
                                    updatedRow.price = Number(value);
                                }
                            }
                            if (updateTax) {
                                const value = readSerialValue(matchingUpdate, "Tax", "tax");
                                if (value !== "") updatedRow.Tax = Number(value);
                            }
                            if (updateCumulative) {
                                const value = readSerialValue(
                                    matchingUpdate, "Cumulative", "cumulative", "CuPrice", "cuPrice"
                                );
                                if (value !== "") updatedRow.Cumulative = Number(value);
                            }

                            ["AgeDays", "PricePolID", "PromoID"].forEach((key) => {
                                const value = readSerialValue(
                                    matchingUpdate, key, key[0].toLowerCase() + key.slice(1)
                                );
                                if (value !== "") updatedRow[key] = value;
                            });
                        }
                        return updatedRow;
                    }));
                };

                const callConfirmSerialAllocation = async (payload: Record<string, any>) => {
                    const apiResponse = await axios.post(
                        `${API_ROUTES.apiBaseUrl}/api/Common/ConfirmSerialAllocation`,
                        payload,
                        { headers: { "Content-Type": "application/json" } }
                    );
                    const result = unwrapSerialResponse(apiResponse.data);

                    if (readSerialValue(result, "Success", "success") === false) {
                        throw new Error(
                            readSerialValue(result, "Message", "message") ||
                            "Serial allocation confirmation failed."
                        );
                    }

                    if (Boolean(readSerialValue(
                        result, "RequiresOldStockConfirmation", "requiresOldStockConfirmation"
                    ))) {
                        setPendingOldStockPayload(payload);
                        setSerialError(String(readSerialValue(
                            result, "OldStockMessage", "oldStockMessage"
                        ) || "This serial belongs to old stock. Do you want to continue?"));
                        return;
                    }

                    applyConfirmedSerialResult(result);
                    setPendingOldStockPayload(null);
                    setSerialError("");
                    setShowSerialModal(false);
                };


                const handleUpdateSerials = async (continueOldStock = false) => {
                    if (serialConfirmLoading) return;

                    try {
                        setSerialConfirmLoading(true);
                        setSerialError("");

                        const selectedSerials: Record<string, any>[] = [];

                        // Step 1: Validate and collect selected serial numbers
                        for (let headerIndex = 0; headerIndex < serialHeaderRows.length; headerIndex += 1) {

                            const header = serialHeaderRows[headerIndex];

                            const required =
                                Number(header.Quantity ?? header.quantity ?? 0) || 0;

                            const selected = (serialDraftMap[headerIndex] ?? []).filter(
                                (serial) => serial.selected
                            );

                            const allocated = selected.reduce(
                                (sum, serial) => sum + (Number(serial.quantity) || 0),
                                0
                            );

                            if (Math.abs(required - allocated) > 0.000001) {

                                setSerialSelectedIdx(headerIndex);

                                setSerialError(
                                    `Please allocate the required quantity for ${header.ItemCode}. Required: ${required.toFixed(2)}, Allocated: ${allocated.toFixed(2)}.`
                                );

                                return;
                            }

                            selected.forEach((serial) => {

                                selectedSerials.push({
                                    ItemCode: String(header.ItemCode ?? ""),

                                    LineNo: Number(
                                        header.LineNo ??
                                        header.__sourceRowIndex ??
                                        headerIndex
                                    ),

                                    DistNumber: String(serial.serialNo ?? ""),
                                    SerialNo: String(serial.serialNo ?? ""),

                                    Quantity: Number(serial.quantity ?? 0),

                                    Select: true,

                                    AgingDays: Number(serial.agingDays) || 0,

                                    WhsCode: String(
                                        serial.warehouse ??
                                        header.WhsCode ??
                                        ""
                                    ),

                                    SysNumber: serial.SysNumber != null
                                        ? String(serial.SysNumber)
                                        : "",

                                    BinEntry: serial.BinEntry != null
                                        ? Number(serial.BinEntry)
                                        : null,

                                    InDate: String(serial.InDate ?? ""),

                                    ScanNo: String(serial.ScanNo ?? ""),

                                    RowNo: Number(serial.RowNo ?? 0),

                                    ManageBy: String(serial.ManageBy ?? "")
                                });
                            });
                        }

                        // Step 2: Ensure at least one serial is selected
                        if (selectedSerials.length === 0) {
                            setSerialError("Please select at least one serial number.");
                            return;
                        }

                        // Step 3: Normalize document rows to match C# model
                        const normalizedRows = selectedItems.map((row: any) => ({

                            LineId: String(row.LineId ?? ""),
                            Select: String(row.Select ?? ""),

                            BaseEntry: String(row.BaseEntry ?? "0"),

                            ItemCode: String(row.ItemCode ?? ""),
                            Product: String(row.Product ?? ""),

                            Quantity: Number(row.Quantity ?? 0),

                            WhsCode: String(row.WhsCode ?? ""),
                            DelWarehouse: String(row.DelWarehouse ?? ""),

                            BaseLine: String(row.BaseLine ?? "-1"),

                            Type: String(row.Type ?? ""),
                            TaxCode: String(row.TaxCode ?? ""),

                            // Important: C# expects string, not number
                            PricePolID: String(row.PricePolID ?? "0"),

                            PromoID: String(row.PromoID ?? "0")
                        }));

                        // Step 4: Calculate total allocated quantity
                        const totalQuantity = selectedSerials.reduce(
                            (sum, serial) => sum + Number(serial.Quantity || 0),
                            0
                        );

                        // Step 5: Build request payload
                        let payload: any;

                        if (continueOldStock && pendingOldStockPayload) {

                            payload = {
                                ...pendingOldStockPayload,

                                ContinueOldStock: true,

                                SelectedSerials: selectedSerials,

                                Rows: normalizedRows
                            };

                        } else {

                            payload = {
                                DocType: "SalesInvoice",

                                DocMod: "SalesInvoice",

                                UserId: String(userId ?? ""),

                                Validation: false,

                                RequiredQuantity: totalQuantity,

                                TotalQuantity: totalQuantity,

                                PlaceSupply: String(selectedPlaceOfSupply ?? ""),

                                CardCode: String(
                                    customerDetails?.CardCode ??
                                    customerCode ??
                                    ""
                                ),

                                TinNo: String(customerDetails?.GSTinNo ?? ""),

                                ContinueOldStock: false,

                                SelectedSerials: selectedSerials,

                                Rows: normalizedRows
                            };
                        }

                        // Step 6: Call API
                        console.log(
                            "Confirm Serial Allocation Payload:",
                            JSON.stringify(payload, null, 2)
                        );

                        await callConfirmSerialAllocation(payload);

                    } catch (error: any) {

                        console.error(
                            "Serial allocation confirmation error:",
                            error
                        );

                        setSerialError(
                            error?.response?.data?.message ??
                            error?.response?.data?.Message ??
                            error?.response?.data?.title ??
                            error?.message ??
                            "Failed to confirm serial allocation."
                        );

                    } finally {

                        setSerialConfirmLoading(false);
                    }
                };

                const handleContinueOldStock = async () => {
                    if (!pendingOldStockPayload || serialConfirmLoading) return;
                    await handleUpdateSerials(true);
                };

                // const handleUpdateSerials = () => {
                //     // Match the VB.NET BtnAdd validation: each serial-managed
                //     // document line must have its complete required quantity allocated.
                //     for (let headerIndex = 0; headerIndex < serialHeaderRows.length; headerIndex += 1) {
                //         const header = serialHeaderRows[headerIndex];
                //         const required = Number(header.Quantity ?? header.quantity ?? 0) || 0;
                //         const allocated = (serialDraftMap[headerIndex] ?? [])
                //             .filter((serial) => serial.selected)
                //             .reduce((sum, serial) => sum + (Number(serial.quantity) || 0), 0);

                //         if (allocated > required + 0.000001) {
                //             setSerialSelectedIdx(headerIndex);
                //             setSerialError(
                //                 `Allocated quantity (${allocated.toFixed(2)}) exceeds required quantity (${required.toFixed(2)}) for ${header.ItemCode ?? "the selected item"}.`
                //             );
                //             return;
                //         }

                //         if (Math.abs(required - allocated) > 0.000001) {
                //             setSerialSelectedIdx(headerIndex);
                //             setSerialError(
                //                 `Please allocate the required quantity for ${header.ItemCode ?? "the selected item"}. Required: ${required.toFixed(2)}, Allocated: ${allocated.toFixed(2)}.`
                //             );
                //             return;
                //         }
                //     }

                //     setSelectedItems((previous) =>
                //         previous.map((row, sourceIndex) => {
                //             const headerIndexes = serialHeaderRows
                //                 .map((header, index) => ({ header, index }))
                //                 .filter(({ header }) => Number(header.__sourceRowIndex) === sourceIndex);

                //             if (headerIndexes.length === 0) return row;

                //             const selectedSerials = headerIndexes.flatMap(({ index }) =>
                //                 (serialDraftMap[index] ?? []).filter((serial) => serial.selected)
                //             );

                //             return {
                //                 ...row,
                //                 SerialNo: selectedSerials.map((serial) => serial.serialNo).join(", "),
                //                 serials: selectedSerials,
                //                 SelectedSerials: selectedSerials.map((serial) => ({
                //                     DistNumber: serial.serialNo,
                //                     SerialNo: serial.serialNo,
                //                     Quantity: serial.quantity,
                //                     WhsCode: serial.warehouse,
                //                     AgingDays: serial.agingDays,
                //                     SysNumber: serial.SysNumber ?? null,
                //                     BinEntry: serial.BinEntry ?? null,
                //                     InDate: serial.InDate ?? null,
                //                 })),
                //             };
                //         })
                //     );
                //     setShowSerialModal(false);
                // };

                return (
                    <div
                        className="si-modal-backdrop"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) setShowSerialModal(false);
                        }}
                    >
                        <section
                            className="si-details-modal si-serial-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="si-serial-title"
                        >
                            <div className="si-modal-header">
                                <div>
                                    <span className="si-modal-eyebrow">INVENTORY SERIALS</span>
                                    <h2 id="si-serial-title">Serial No Allocation</h2>
                                    <p>Select an item from the grid and allocate serial numbers.</p>
                                </div>
                                <button
                                    type="button"
                                    className="si-modal-close"
                                    onClick={() => setShowSerialModal(false)}
                                    aria-label="Close serial allocation"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="si-serial-body">
                                <div className="si-serial-find-row">
                                    <label htmlFor="si-serial-find">Find</label>
                                    <input
                                        id="si-serial-find"
                                        type="text"
                                        value={serialFindQuery}
                                        onChange={(e) => setSerialFindQuery(e.target.value)}
                                        placeholder="Search by Item Code, Item Name, or Warehouse..."
                                    />
                                </div>

                                {serialError && (
                                    <div className="si-error-message" role="alert">
                                        {serialError}
                                    </div>
                                )}
                                {pendingOldStockPayload && (
                                    <div className="si-serial-old-stock-actions">
                                        <button
                                            type="button"
                                            className="si-modal-done"
                                            onClick={handleContinueOldStock}
                                            disabled={serialConfirmLoading}
                                        >
                                            {serialConfirmLoading ? "PLEASE WAIT..." : "CONTINUE"}
                                        </button>
                                    </div>
                                )}

                                {serialHeaderLoading && (
                                    <div className="si-no-results">Loading serial allocation header details...</div>
                                )}

                                <div className="si-serial-table-wrap">
                                    <table className="si-items-table si-invoice-list-table">
                                        <thead>
                                            <tr>
                                                <th>Item Code</th>
                                                <th>Item Name</th>
                                                <th>Warehouse</th>
                                                <th>Quantity</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredRows.length === 0 ? (
                                                <tr>
                                                    <td colSpan={4} className="si-items-empty-row">No matching items.</td>
                                                </tr>
                                            ) : filteredRows.map(({ item, idx }) => (
                                                <tr
                                                    key={`${item.ItemCode ?? item.code ?? "item"}-${idx}`}
                                                    className={serialSelectedIdx === idx ? "si-invoice-row-selected" : ""}
                                                    onClick={() => {
                                                        setSerialSelectedIdx(idx);
                                                        setSerialLoadInput("");
                                                        setSerialSearchSuggestions([]);
                                                        setSerialError("");
                                                        void loadSerialDetailsForHeader(item, idx);
                                                    }}
                                                >
                                                    <td>{item.ItemCode ?? item.itemCode ?? item.code ?? "—"}</td>
                                                    <td>{item.ItemName ?? item.itemName ?? item.Description ?? item.description ?? "—"}</td>
                                                    <td>{item.WhsCode ?? item.whsCode ?? item.Warehouse ?? item.warehouse ?? "—"}</td>
                                                    <td>{Number(item.Quantity ?? item.quantity ?? 0).toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="si-serial-load-bar">
                                    <div className="si-serial-load-group" style={{ position: "relative" }}>
                                        <button
                                            type="button"
                                            className="si-grid-btn"
                                            onClick={() => void handleLoadSerial()}
                                            disabled={serialScanLoading || serialDetailLoading || !activeEntry}
                                        >
                                            {serialScanLoading ? "Validating..." : "Load"}
                                        </button>
                                        <input
                                            type="text"
                                            value={serialLoadInput}
                                            onChange={(e) => setSerialLoadInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    handleLoadSerial();
                                                }
                                            }}
                                            placeholder="Search or scan serial no..."
                                        />
                                        {(serialSearchLoading || serialSearchSuggestions.length > 0) && (
                                            <div
                                                className="si-serial-search-suggestions"
                                                style={{
                                                    position: "absolute",
                                                    zIndex: 30,
                                                    top: "100%",
                                                    left: 0,
                                                    right: 0,
                                                    maxHeight: 190,
                                                    overflowY: "auto",
                                                    background: "#fff",
                                                    border: "1px solid #d9e0ea",
                                                    borderRadius: 8,
                                                    boxShadow: "0 8px 22px rgba(15,23,42,.12)",
                                                }}
                                            >
                                                {serialSearchLoading && (
                                                    <div style={{ padding: "9px 12px", fontSize: 12 }}>
                                                        Searching serial numbers...
                                                    </div>
                                                )}
                                                {serialSearchSuggestions.map((serial: any, suggestionIndex: number) => (
                                                    <button
                                                        key={`${serial.serialNo}-${suggestionIndex}`}
                                                        type="button"
                                                        onClick={() => handleSelectSerialSuggestion(serial)}
                                                        style={{
                                                            display: "block",
                                                            width: "100%",
                                                            border: 0,
                                                            borderBottom: "1px solid #edf0f5",
                                                            background: "#fff",
                                                            textAlign: "left",
                                                            padding: "9px 12px",
                                                            cursor: "pointer",
                                                        }}
                                                    >
                                                        <strong>{serial.serialNo}</strong>
                                                        <span style={{ marginLeft: 10, color: "#64748b", fontSize: 12 }}>
                                                            {serial.warehouse}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="si-serial-req-box">
                                        <span>Required Quantity</span>
                                        <input type="text" readOnly value={requiredQty.toFixed(2)} />
                                    </div>
                                </div>

                                <div className="si-serial-table-wrap">
                                    <table className="si-items-table si-invoice-list-table">
                                        <thead>
                                            <tr>
                                                <th>Select</th>
                                                <th>Serial No</th>
                                                <th>Quantity</th>
                                                <th>Warehouse</th>
                                                <th>Aging Days</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {serialDetailLoading ? (
                                                <tr>
                                                    <td colSpan={5} className="si-items-empty-row">
                                                        Loading serial details...
                                                    </td>
                                                </tr>
                                            ) : currentSerials.length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} className="si-items-empty-row">
                                                        No serial details returned for this item.
                                                    </td>
                                                </tr>
                                            ) : currentSerials.map((s, sIdx) => (
                                                <tr key={`${s.serialNo}-${sIdx}`}>
                                                    <td>
                                                        <input
                                                            type="checkbox"
                                                            className="si-grid-checkbox"
                                                            checked={s.selected}
                                                            onChange={(e) =>
                                                                setSerialDraftMap((prev) => ({
                                                                    ...prev,
                                                                    [serialSelectedIdx]: (prev[serialSelectedIdx] ?? []).map((row, i) =>
                                                                        i === sIdx ? { ...row, selected: e.target.checked } : row
                                                                    ),
                                                                }))
                                                            }
                                                        />
                                                    </td>
                                                    <td><strong>{s.serialNo}</strong></td>
                                                    <td>{s.quantity.toFixed(2)}</td>
                                                    <td>{s.warehouse}</td>
                                                    <td>{s.agingDays}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="si-serial-summary-row">
                                    <div>
                                        <span>Allocated</span>
                                        <input type="text" readOnly value={allocatedQty.toFixed(2)} />
                                    </div>
                                    <div>
                                        <span>Balance</span>
                                        <input type="text" readOnly value={balanceQty.toFixed(2)} />
                                    </div>
                                </div>
                            </div>

                            <div className="si-modal-footer si-invoice-list-footer">
                                <button
                                    type="button"
                                    className="si-secondary-btn si-modal-cancel"
                                    onClick={() => setShowSerialModal(false)}
                                >
                                    CANCEL
                                </button>
                                <button
                                    type="button"
                                    className="si-modal-done"
                                    onClick={() => handleUpdateSerials(false)}
                                    disabled={serialConfirmLoading || serialHeaderLoading || serialDetailLoading}
                                >
                                    {serialConfirmLoading ? "VALIDATING..." : "UPDATE"}
                                </button>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {/* PAYMENT MODAL */}
            {showPaymentModal && (
                <div
                    className="si-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowPaymentModal(false);
                        }
                    }}
                >
                    <section
                        className="si-details-modal si-payment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="si-payment-title"
                    >
                        <div className="si-modal-header">
                            <div>
                                <span className="si-modal-eyebrow">
                                    INVOICE PAYMENT
                                </span>
                                <h2 id="si-payment-title">Payment &amp; Billing Details</h2>
                                <p>
                                    {customerDetails?.CardName || customerCode || "Select a customer"} · Grand Total ₹{(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="si-modal-close"
                                onClick={() => setShowPaymentModal(false)}
                                aria-label="Close payment details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="si-payment-modal-body">
                            <div className="si-field">
                                <label htmlFor="si-payment-method">
                                    Payment Mode
                                </label>
                                <select
                                    id="si-payment-method"
                                    value={paymentMethod}
                                    onChange={(event) =>
                                        setPaymentMethod(event.target.value)
                                    }
                                >
                                    <option value="Cash">Cash (F1)</option>
                                    <option value="Cheque">Cheque (F2)</option>
                                    <option value="Card">Card (F3)</option>
                                    <option value="Bank Transfer">Bank Transfer (F4)</option>
                                    <option value="UPI">UPI (F5)</option>
                                </select>
                            </div>

                            <div className="si-field">
                                <label htmlFor="si-payment-entry-amount">
                                    Amount (₹) <span className="si-required">*</span>
                                </label>
                                <input
                                    id="si-payment-entry-amount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={paymentEntryAmount}
                                    onChange={(event) => setPaymentEntryAmount(event.target.value)}
                                    placeholder={(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
                                />
                            </div>

                            {paymentMethod === "Cash" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-cash-given">Cash Given (₹)</label>
                                        <input
                                            id="si-cash-given"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={cashGiven}
                                            onChange={(e) => setCashGiven(e.target.value)}
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-cash-change">Change to Give (₹)</label>
                                        <input
                                            id="si-cash-change"
                                            type="text"
                                            disabled
                                            className="si-readonly-input"
                                            value={(() => {
                                                const given = Number(cashGiven) || 0;
                                                const due = Number(paymentEntryAmount) || (Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal) || 0;
                                                return given > due ? (given - due).toFixed(2) : "0.00";
                                            })()}
                                        />
                                    </div>
                                </>
                            )}

                            {paymentMethod === "Cheque" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-cheque-date">Cheque Date</label>
                                        <input
                                            id="si-cheque-date"
                                            type="date"
                                            value={chequeDate}
                                            onChange={(e) => setChequeDate(e.target.value)}
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-cheque-no">Cheque No</label>
                                        <input
                                            id="si-cheque-no"
                                            type="text"
                                            value={chequeNo}
                                            onChange={(e) => setChequeNo(e.target.value)}
                                            placeholder="Cheque number"
                                        />
                                    </div>
                                    <div className="si-field si-payment-notes-full">
                                        <label htmlFor="si-cheque-bank">Bank Name</label>
                                        <select
                                            id="si-cheque-bank"
                                            value={chequeBankName}
                                            onChange={(e) => setChequeBankName(e.target.value)}
                                        >
                                            <option value="">Select Bank</option>
                                            {bankOption.map((bank: any, index: number) => {
                                                const val = String(bank.Code ?? bank.code ?? bank.BankCode ?? bank.bankCode ?? bank.Name ?? bank.name ?? bank ?? "");
                                                const lbl = String(bank.Name ?? bank.name ?? bank.BankName ?? bank.bankName ?? val);
                                                return (
                                                    <option key={`${val}-${index}`} value={val}>
                                                        {lbl}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    </div>
                                </>
                            )}

                            {paymentMethod === "Card" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-card-expiry">Expiry Date</label>
                                        <input
                                            id="si-card-expiry"
                                            type="text"
                                            value={cardExpiryDate}
                                            onChange={(e) => setCardExpiryDate(e.target.value)}
                                            placeholder="MM/YY"
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-card-no">Card No</label>
                                        <input
                                            id="si-card-no"
                                            type="text"
                                            value={cardNo}
                                            onChange={(e) => setCardNo(e.target.value)}
                                            placeholder="Last 4 digits or card no"
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-card-name">Card Name</label>
                                        <select
                                            id="si-card-name"
                                            value={cardName}
                                            onChange={(e) => setCardName(e.target.value)}
                                        >
                                            <option value="">Select Card</option>
                                            <option value="Visa">Visa</option>
                                            <option value="Mastercard">Mastercard</option>
                                            <option value="RuPay">RuPay</option>
                                            <option value="Amex">Amex</option>
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-voucher-no">Voucher No</label>
                                        <input
                                            id="si-voucher-no"
                                            type="text"
                                            value={voucherNo}
                                            onChange={(e) => setVoucherNo(e.target.value)}
                                            placeholder="Voucher number"
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-card-machine">Machine</label>
                                        <select
                                            id="si-card-machine"
                                            value={cardMachine}
                                            onChange={(e) => setCardMachine(e.target.value)}
                                        >
                                            <option value="">Select Machine</option>
                                            <option value="Pine Labs">Pine Labs</option>
                                            <option value="Paytm POS">Paytm POS</option>
                                            <option value="HDFC POS">HDFC POS</option>
                                            <option value="ICICI POS">ICICI POS</option>
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-pymt-type">PymtType</label>
                                        <select
                                            id="si-pymt-type"
                                            value={pymtType}
                                            onChange={(e) => setPymtType(e.target.value)}
                                        >
                                            <option value="">Select Type</option>
                                            <option value="Credit">Credit</option>
                                            <option value="Debit">Debit</option>
                                            <option value="EMI">EMI</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            {paymentMethod === "Bank Transfer" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-transfer-date">Transfer Date</label>
                                        <input
                                            id="si-transfer-date"
                                            type="date"
                                            value={transferDate}
                                            onChange={(e) => setTransferDate(e.target.value)}
                                        />
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-gl-account">GL Account</label>
                                        <input
                                            id="si-gl-account"
                                            type="text"
                                            value={glAccount}
                                            onChange={(e) => setGlAccount(e.target.value)}
                                            placeholder="GL Account"
                                        />
                                    </div>
                                    <div className="si-field si-payment-notes-full">
                                        <label htmlFor="si-transfer-ref">Reference</label>
                                        <input
                                            id="si-transfer-ref"
                                            type="text"
                                            value={transferReference}
                                            onChange={(e) => setTransferReference(e.target.value)}
                                            placeholder="UTR / Reference number"
                                        />
                                    </div>
                                </>
                            )}

                            {paymentMethod === "UPI" && (
                                <>
                                    <div className="si-field">
                                        <label htmlFor="si-upi-bank">Bank Name</label>
                                        <select
                                            id="si-upi-bank"
                                            value={upiBankName}
                                            onChange={(e) => setUpiBankName(e.target.value)}
                                        >
                                            <option value="">Select Bank</option>
                                            <option value="HDFC Bank">HDFC Bank</option>
                                            <option value="ICICI Bank">ICICI Bank</option>
                                            <option value="State Bank of India">State Bank of India</option>
                                            <option value="Axis Bank">Axis Bank</option>
                                            <option value="Federal Bank">Federal Bank</option>
                                        </select>
                                    </div>
                                    <div className="si-field">
                                        <label htmlFor="si-upi-trans-id">Trans Id</label>
                                        <input
                                            id="si-upi-trans-id"
                                            type="text"
                                            value={upiTransId}
                                            onChange={(e) => setUpiTransId(e.target.value)}
                                            placeholder="UPI Transaction ID"
                                        />
                                    </div>
                                    <div className="si-field si-payment-notes-full">
                                        <label htmlFor="si-upi-machine">Machine</label>
                                        <select
                                            id="si-upi-machine"
                                            value={upiMachine}
                                            onChange={(e) => setUpiMachine(e.target.value)}
                                        >
                                            <option value="">Select Machine</option>
                                            <option value="Pine Labs">Pine Labs</option>
                                            <option value="Paytm QR">Paytm QR</option>
                                            <option value="PhonePe QR">PhonePe QR</option>
                                            <option value="GPay QR">GPay QR</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            {paymentError && (
                                <div className="si-payment-notes-full si-field-hint" role="alert" style={{ color: "#b42318", fontWeight: 600 }}>
                                    {paymentError}
                                </div>
                            )}

                            <div className="si-payment-notes-full">
                                <button
                                    id="si-add-payment-btn"
                                    type="button"
                                    className="si-payment-trigger-btn"
                                    onClick={() => {
                                        const grandTotal = (Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal) || 0;
                                        const paidSoFar = addedPayments.reduce((s, p) => s + p.amount, 0);
                                        const remaining = Math.max(0, grandTotal - paidSoFar);
                                        const payAmt = Number(paymentEntryAmount) || remaining;

                                        if (!Number.isFinite(payAmt) || payAmt <= 0) {
                                            setPaymentError("Enter a payment amount greater than 0.");
                                            return;
                                        }
                                        if (payAmt > remaining + 0.01) {
                                            setPaymentError(`Payment amount cannot exceed remaining balance (₹${remaining.toFixed(2)}).`);
                                            return;
                                        }
                                        if (paymentMethod === "Cash" && cashGiven !== "" && Number(cashGiven) < payAmt) {
                                            setPaymentError("Cash given cannot be less than the payment amount.");
                                            return;
                                        }

                                        setPaymentError("");

                                        let summary = "";
                                        if (paymentMethod === "Cash") {
                                            const given = Number(cashGiven) || payAmt;
                                            const chg = Math.max(0, given - payAmt);
                                            summary = `Given: ₹${given.toFixed(2)} · Change: ₹${chg.toFixed(2)}`;
                                        } else if (paymentMethod === "Cheque") {
                                            summary = [chequeBankName, chequeNo && `No: ${chequeNo}`, chequeDate].filter(Boolean).join(" · ");
                                        } else if (paymentMethod === "Card") {
                                            summary = [cardName, cardNo && `****${cardNo.slice(-4)}`, pymtType, cardMachine, voucherNo && `Vch: ${voucherNo}`].filter(Boolean).join(" · ");
                                        } else if (paymentMethod === "Bank Transfer") {
                                            summary = [glAccount && `GL: ${glAccount}`, transferReference && `Ref: ${transferReference}`, transferDate].filter(Boolean).join(" · ");
                                        } else if (paymentMethod === "UPI") {
                                            summary = [upiBankName, upiTransId && `Txn: ${upiTransId}`, upiMachine].filter(Boolean).join(" · ");
                                        }


                                        const newPayment = {
                                            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                            mode: paymentMethod,
                                            amount: payAmt,
                                            summary: summary || paymentMethod,
                                            paymentDetails: {
                                                Type: paymentMethod,
                                                Amount: payAmt,
                                                Date: currentDate,
                                                PayType: paymentMethod
                                            }
                                        };

                                        setAddedPayments(prev => {
                                            const updatedPayments = [
                                                ...prev,
                                                newPayment
                                            ];

                                            void callCalculateTotals(
                                                selectedItems,
                                                discountPercent,
                                                discountAmount,
                                                updatedPayments
                                            );

                                            return updatedPayments;
                                        });

                                        setPaymentEntryAmount("");

                                        setPaymentEntryAmount("");
                                    }}
                                >
                                    + Add Payment <kbd className="si-kbd">Enter</kbd>
                                </button>
                            </div>

                            {addedPayments.length > 0 && (
                                <div className="si-payment-notes-full si-added-payments-list">
                                    <div className="si-added-payments-heading">
                                        <span>Added Payments ({addedPayments.length})</span>
                                        <strong>Total: ₹{addedPayments.reduce((s, p) => s + p.amount, 0).toFixed(2)}</strong>
                                    </div>
                                    {addedPayments.map((p) => (
                                        <div key={p.id} className="si-added-payment-row">
                                            <div className="si-added-payment-info">
                                                <strong>{p.mode}</strong>
                                                <span>{p.summary}</span>
                                            </div>
                                            <div className="si-added-payment-right">
                                                <strong>₹{p.amount.toFixed(2)}</strong>
                                                <button
                                                    type="button"
                                                    className="si-added-payment-remove"
                                                    onClick={() => setAddedPayments((prev) => prev.filter((item) => item.id !== p.id))}
                                                    aria-label={`Remove ${p.mode} payment`}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="si-modal-footer">
                            <button
                                type="button"
                                className="si-modal-done"
                                onClick={() => setShowPaymentModal(false)}
                            >
                                Done
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* CUSTOMER DETAILS MODAL */}
            {showCustomerDetails && customerDetails && (
                <div
                    className="si-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowCustomerDetails(false);
                        }
                    }}
                >
                    <section
                        className="si-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="si-details-title"
                    >
                        <div className="si-modal-header">
                            <div>
                                <span className="si-modal-eyebrow">
                                    CUSTOMER INFORMATION
                                </span>
                                <h2 id="si-details-title">Customer Details</h2>
                                <p>
                                    {customerDetails.CardName || customerCode} ·{" "}
                                    {customerCode}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="si-modal-close"
                                onClick={() => setShowCustomerDetails(false)}
                                aria-label="Close customer details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="si-details-grid">
                            {[
                                ["Customer Code", customerDetails.CardCode],
                                ["Customer Name", customerDetails.CardName],
                                ["Mobile Number", customerDetails.County],
                                ["Street", customerDetails.Street],
                                ["Block", customerDetails.Block],
                                ["Postal Code", customerDetails.ZipCode],
                                ["PAN Number", customerDetails.PANNo],
                                ["GSTIN", customerDetails.GSTinNo],
                                ["GST Type", getOptionName(selectedGSTType, gstTypes) || customerDetails.GSTType],
                                ["Place of Supply", getOptionName(selectedPlaceOfSupply, placeOfSupplyOptions) || customerDetails.PlaceSupply],
                                ["City", customerDetails.City],
                                ["State", customerDetails.State],
                                ["Country", customerDetails.Country],
                                [
                                    "Outstanding Balance",
                                    Number(customerDetails.Balance ?? 0).toFixed(2),
                                ],
                            ].map(([label, value]) => (
                                <div className="si-detail-item" key={label}>
                                    <span>{label}</span>
                                    <strong>{value || "Not available"}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="si-modal-footer">
                            <button
                                type="button"
                                className="si-modal-done"
                                onClick={() => setShowCustomerDetails(false)}
                            >
                                Close
                            </button>
                        </div>
                    </section>
                </div>
            )}

            <style jsx>{`
                .si-page {
                    --si-bg: var(--background, #f7f8f6);
                    --si-card: var(--surface, #ffffff);
                    --si-text: var(--foreground, #252c29);
                    --si-muted: var(--muted-dark, var(--muted, #66716b));
                    --si-border: var(--line-strong, var(--line, #e4e9e5));
                    --si-input: var(--line-strong, #e4e9e5);
                    --si-primary: var(--green, #286348);
                    --si-primary-foreground: #ffffff;
                    --si-primary-dark: var(--green-dark, #204f3a);
                    --si-primary-soft: var(--green-soft, #eaf4ee);
                    --si-muted-surface: color-mix(in srgb, var(--si-bg) 75%, var(--si-card));
                    --si-popover: var(--surface, #ffffff);
                    --si-popover-text: var(--foreground, #252c29);
                    --si-ring: var(--green, #286348);

                    width: 100%;
                    margin: 0;
                    min-height: 100%;
                    padding: 4px;
                    background: var(--si-bg);
                    color: var(--si-text);
                    box-sizing: border-box;
                    font-family: inherit;
                }

                .si-page,
                .si-page * {
                    box-sizing: border-box;
                }

                .si-form {
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                }

                /* SEPARATE CUSTOMER AND INVOICE PANELS */
                .si-main-panel {
                    width: 100%;
                    padding: 22px 24px;
                    border: 1px solid var(--si-border);
                    border-radius: 13px;
                    background: var(--si-card);
                    color: var(--si-text);
                    box-shadow: 0 2px 9px color-mix(in srgb, var(--si-text) 5%, transparent);
                }

                .si-customer-panel,
                .si-invoice-panel {
                    margin-bottom: 0;
                }

                .si-customer-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 20px;
                    align-items: end;
                }

                .si-invoice-grid {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    align-items: start;
                }

                .si-item-search-panel {
                    display: grid;
                    grid-template-columns: minmax(145px, .8fr) minmax(280px, 2.2fr) minmax(210px, 1.1fr);
                    gap: 14px;
                    align-items: end;
                    margin: 0 0 18px;
                    padding: 15px;
                    border: 1px solid var(--si-border);
                    border-radius: 9px;
                    background: var(--si-muted-surface);
                }

                .si-item-search-field { display: flex; flex-direction: column; min-width: 0; position: relative; }
                .si-item-search-field label { margin-bottom: 7px; color: var(--si-text); font-size: 11px; font-weight: 650; }
                .si-item-search-field input, .si-item-search-field select {
                    width: 100%; height: 39px; padding: 0 11px; border: 1px solid var(--si-input);
                    border-radius: 6px; outline: none; background: var(--si-card); color: var(--si-text);
                    font: inherit; font-size: 12px;
                }
                .si-item-search-field input:focus, .si-item-search-field select:focus { border-color: var(--si-ring); box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-ring) 14%, transparent); }
                .si-item-search-wrap { position: relative; }
                .si-item-search-wrap > svg { position: absolute; left: 11px; top: 11px; color: var(--si-muted); pointer-events: none; }
                .si-item-search-wrap input { padding-left: 36px; padding-right: 34px; }
                .si-item-clear { position: absolute; top: 6px; right: 8px; border: 0; background: transparent; color: var(--si-muted); font-size: 21px; cursor: pointer; }
                .si-item-dropdown { position: absolute; z-index: 60; top: calc(100% + 4px); left: 0; right: 0; max-height: 220px; overflow-y: auto; border: 1px solid var(--si-border); border-radius: 6px; background: var(--si-popover); box-shadow: 0 8px 18px rgba(0,0,0,.12); }
                .si-item-results { display: flex; flex-direction: column; }
                .si-item-result { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 34px; padding: 7px 11px; border: 0; border-bottom: 1px solid var(--si-border); background: transparent; color: var(--si-text); text-align: left; font: inherit; font-size: 12px; cursor: pointer; }
                .si-item-result:last-child { border-bottom: 0; }
                .si-item-result:hover:not(:disabled) { background: var(--si-muted-surface); }
                .si-item-result:disabled { opacity: .6; cursor: wait; }
                .si-item-result span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                .si-item-result small { flex: 0 0 auto; margin-left: 8px; color: var(--si-muted); font-size: 10px; }
                .si-item-dropdown-message { padding: 11px 12px; color: var(--si-muted); font-size: 11px; }
                .si-items-grid-wrap { margin: 0 0 22px; border: 1px solid var(--si-border); border-radius: 9px; overflow: hidden; }
                .si-items-grid-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; background: var(--si-muted-surface); border-bottom: 1px solid var(--si-border); }
                .si-items-grid-heading > div { display: flex; align-items: center; gap: 10px; }
                .si-items-grid-heading strong { color: var(--si-text); font-size: 12px; }
                .si-items-grid-heading span { color: var(--si-muted); font-size: 10px; }
                .si-items-grid-hint { color: var(--si-muted); font-size: 10px; }
                .si-items-table-scroll { width: 100%; overflow-x: auto; }
                .si-items-table { width: 100%; border-collapse: collapse; min-width: 570px; }
                .si-items-table th { padding: 10px 13px; background: var(--si-card); color: var(--si-muted); font-size: 10px; font-weight: 700; text-align: left; white-space: nowrap; }
                .si-items-table td { padding: 12px 13px; border-top: 1px solid var(--si-border); color: var(--si-text); font-size: 11px; }
                .si-items-table .si-items-empty-row { padding: 24px 12px; color: var(--si-muted); text-align: center; }

                .si-items-dynamic-table { min-width: max-content; }
                .si-items-dynamic-table th,
                .si-items-dynamic-table td { white-space: nowrap; }
                .si-item-action-header,
                .si-item-action-cell { position: sticky; right: 0; z-index: 2; background: var(--si-card); }
                .si-item-action-header { z-index: 3; }
                .si-item-delete-btn {
                    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                    min-height: 29px; padding: 4px 8px; border: 1px solid #e7b8b8;
                    border-radius: 5px; background: #fff7f7; color: #b42318;
                    font: inherit; font-size: 10px; font-weight: 650; cursor: pointer;
                }
                .si-item-delete-btn:hover { background: #feecec; border-color: #d98d8d; }


                .si-field {
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    min-width: 0;
                }

                .si-field label {
                    margin-bottom: 9px;
                    color: var(--si-text);
                    font-size: 12px;
                    font-weight: 650;
                    line-height: 1.4;
                }

                .si-required {
                    margin-left: 4px;
                    color: var(--destructive, #d45b63);
                }

                .si-field input,
                .si-field select {
                    display: block;
                    width: 100%;
                    height: 44px;
                    padding: 0 13px;
                    border: 1px solid var(--si-input);
                    border-radius: 7px;
                    outline: none;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 13px;
                    transition: border-color .18s ease, box-shadow .18s ease;
                }

                .si-field input::placeholder {
                    color: var(--si-muted);
                    opacity: 1;
                }

                .si-field select option {
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-field input:hover,
                .si-field select:hover {
                    border-color: var(--si-primary);
                }

                .si-field input:focus,
                .si-field select:focus {
                    border-color: var(--si-ring);
                    box-shadow: 0 0 0 3px color-mix(in srgb, var(--si-ring) 17%, transparent);
                }

                .si-field input:focus-visible,
                .si-field select:focus-visible,
                .si-form-actions button:focus-visible,
                .si-dropdown-item:focus-visible,
                .si-clear-btn:focus-visible {
                    outline: 2px solid var(--si-ring);
                    outline-offset: 2px;
                }

                .si-field .si-readonly-input {
                    border-color: var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-text);
                    cursor: default;
                }

                .si-field .si-readonly-input:focus {
                    border-color: var(--si-border);
                    box-shadow: none;
                }

                .si-search-wrapper {
                    position: relative;
                    width: 100%;
                }

                .si-input-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                }

                .si-input-wrapper input {
                    padding-right: 36px;
                    padding-left: 39px;
                }

                .si-search-icon {
                    position: absolute;
                    z-index: 1;
                    left: 12px;
                    color: var(--si-muted);
                    pointer-events: none;
                }

                .si-clear-btn {
                    position: absolute;
                    top: 50%;
                    right: 9px;
                    padding: 3px;
                    transform: translateY(-50%);
                    border: 0;
                    background: transparent;
                    color: var(--si-muted);
                    font-size: 21px;
                    line-height: 1;
                    cursor: pointer;
                }

                .si-clear-btn:hover {
                    color: var(--si-primary);
                }

                /* BUTTON ALIGNED BESIDE CUSTOMER FIELDS */
                .si-customer-action-field {
                    display: flex;
                    align-items: flex-end;
                    justify-content: flex-start;
                    min-height: 44px;
                }

                .si-view-details-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    min-height: 44px;
                    padding: 0 15px;
                    border: 1px solid var(--si-border);
                    border-radius: 7px;
                    background: var(--si-card);
                    color: var(--si-primary-dark);
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 600;
                    white-space: nowrap;
                    cursor: pointer;
                    transition: background-color .18s ease, border-color .18s ease;
                }

                .si-view-details-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                }

                .si-field-hint {
                    margin-top: 8px;
                    color: var(--si-muted);
                    font-size: 11px;
                    line-height: 1.45;
                }

                /* CUSTOMER DROPDOWN */
                .si-dropdown {
                    position: absolute;
                    z-index: 50;
                    top: calc(100% + 7px);
                    right: 0;
                    left: 0;
                    max-height: 280px;
                    overflow-y: auto;
                    overflow-x: hidden;
                    border: 1px solid var(--si-border);
                    border-radius: 9px;
                    background: var(--si-popover);
                    color: var(--si-popover-text);
                    box-shadow: 0 9px 26px color-mix(in srgb, var(--si-text) 15%, transparent);
                }

                .si-dropdown-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 11px 14px;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-muted);
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: .6px;
                    text-transform: uppercase;
                }

                .si-dropdown-heading span {
                    padding: 3px 8px;
                    border-radius: 10px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-dropdown-item {
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    width: 100%;
                    padding: 12px 14px;
                    border: 0;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-popover);
                    color: var(--si-popover-text);
                    text-align: left;
                    cursor: pointer;
                    font-family: inherit;
                    transition: background-color .15s ease;
                }

                .si-dropdown-item:last-child {
                    border-bottom: 0;
                }

                .si-dropdown-item:hover,
                .si-dropdown-active {
                    background: var(--si-primary-soft);
                }

                .si-customer-avatar {
                    display: flex;
                    flex: 0 0 34px;
                    align-items: center;
                    justify-content: center;
                    width: 34px;
                    height: 34px;
                    border-radius: 8px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary);
                    font-size: 13px;
                    font-weight: 700;
                }

                .si-dropdown-details {
                    display: flex;
                    flex: 1;
                    flex-direction: column;
                    gap: 4px;
                    min-width: 0;
                }

                .si-dropdown-details strong {
                    color: var(--si-popover-text);
                    font-size: 12px;
                    font-weight: 700;
                }

                .si-dropdown-details span {
                    color: var(--si-muted);
                    font-size: 11px;
                }

                .si-dropdown-item > svg {
                    flex-shrink: 0;
                    color: var(--si-muted);
                }

                .si-no-results {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 7px;
                    padding: 24px 12px;
                    text-align: center;
                    background: var(--si-popover);
                }

                .si-no-results-icon {
                    color: var(--si-muted);
                    font-size: 25px;
                }

                .si-no-results strong {
                    color: var(--si-popover-text);
                    font-size: 12px;
                }

                .si-no-results span {
                    color: var(--si-muted);
                    font-size: 11px;
                }

                /* DIVIDER AND INVOICE HEADING */
                .si-panel-divider {
                    width: 100%;
                    height: 1px;
                    margin: 27px 0 23px;
                    background: var(--si-border);
                }

                .si-section-heading {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    padding-bottom: 19px;
                    margin-bottom: 21px;
                    border-bottom: 1px solid var(--si-border);
                }

                .si-section-icon {
                    display: flex;
                    flex: 0 0 42px;
                    align-items: center;
                    justify-content: center;
                    width: 42px;
                    height: 42px;
                    border-radius: 9px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary);
                }

                .si-section-heading h2 {
                    margin: 0;
                    color: var(--si-text);
                    font-size: 16px;
                    font-weight: 700;
                    line-height: 1.35;
                }

                .si-section-heading p {
                    margin: 5px 0 0;
                    color: var(--si-muted);
                    font-size: 12px;
                    line-height: 1.45;
                }

                .si-notes-field {
                    grid-column: 1 / 2;
                }

                /* FORM ACTIONS */
                .si-form-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                    padding: 2px 0 8px;
                }

                .si-form-actions button {
                    min-width: 120px;
                    height: 41px;
                    padding: 0 18px;
                    border-radius: 7px;
                    font-family: inherit;
                    font-size: 13px;
                    font-weight: 650;
                    cursor: pointer;
                    transition: background-color .18s ease, border-color .18s ease, color .18s ease;
                }

                .si-secondary-btn {
                    border: 1px solid var(--si-border);
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-secondary-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-muted-surface);
                }

                .si-primary-btn {
                    border: 1px solid var(--si-primary);
                    background: var(--si-primary);
                    color: var(--si-primary-foreground);
                    box-shadow: 0 2px 5px color-mix(in srgb, var(--si-primary) 20%, transparent);
                }

                .si-primary-btn:hover:not(:disabled) {
                    border-color: var(--si-primary-dark);
                    background: var(--si-primary-dark);
                }

                .si-primary-btn:disabled {
                    border-color: var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-muted);
                    cursor: not-allowed;
                    box-shadow: none;
                }

                /* CUSTOMER DETAILS MODAL */
                .si-modal-backdrop {
                    position: fixed;
                    inset: 0;
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    background: rgba(15, 23, 18, .52);
                }

                .si-additional-actions {
                    width: 100%;
                    margin: 4px 0 0;
                    padding: 13px 14px;
                    border: 1px solid var(--si-border);
                    border-radius: 9px;
                    background: var(--si-muted-surface);
                }

                .si-additional-actions-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 11px;
                }

                .si-additional-actions-heading > div {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                }

                .si-additional-actions-heading strong {
                    color: var(--si-text);
                    font-size: 12px;
                    font-weight: 750;
                }

                .si-additional-actions-heading span {
                    color: var(--si-muted);
                    font-size: 10px;
                }

                .si-additional-actions-grid {
                    display: grid;
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                    gap: 9px;
                }

                .si-additional-action-btn {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    min-width: 0;
                    min-height: 56px;
                    padding: 9px 10px;
                    border: 1px solid var(--si-border);
                    border-radius: 7px;
                    background: var(--si-card);
                    color: var(--si-text);
                    text-align: left;
                    font: inherit;
                    cursor: pointer;
                    transition: border-color .15s ease, background .15s ease, transform .15s ease;
                }

                .si-additional-action-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                    transform: translateY(-1px);
                }

                .si-additional-action-icon {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex: 0 0 30px;
                    width: 30px;
                    height: 30px;
                    border-radius: 7px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                    font-size: 16px;
                    font-weight: 750;
                }

                .si-additional-action-btn > span:nth-child(2) {
                    display: flex;
                    flex: 1;
                    flex-direction: column;
                    gap: 3px;
                    min-width: 0;
                }

                .si-additional-action-btn strong {
                    overflow: hidden;
                    color: var(--si-text);
                    font-size: 11px;
                    font-weight: 700;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .si-additional-action-btn small {
                    overflow: hidden;
                    color: var(--si-muted);
                    font-size: 9px;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .si-additional-action-arrow {
                    color: var(--si-muted);
                    font-size: 12px;
                }

                .si-additional-modal {
                    width: min(calc(100% - 28px), 500px);
                    max-width: 500px !important;
                }

                .si-additional-modal-body {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    max-height: min(58vh, 430px);
                    overflow-y: auto;
                }

                .si-additional-modal-full {
                    grid-column: 1 / -1;
                }

                .si-additional-modal-body textarea {
                    width: 100%;
                    min-height: 74px;
                    padding: 8px 9px;
                    border: 1px solid var(--si-input);
                    border-radius: 6px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font: inherit;
                    font-size: 11px;
                    resize: vertical;
                }

                .si-additional-copy-actions {
                    display: flex;
                    gap: 8px;
                }

                .si-additional-copy-actions button {
                    min-height: 32px;
                    padding: 0 13px;
                    border: 1px solid var(--si-border);
                    border-radius: 6px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font: inherit;
                    font-size: 11px;
                    font-weight: 650;
                    cursor: pointer;
                }

                .si-additional-copy-actions button:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                @media (max-width: 900px) {
                    .si-additional-actions-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                }

                @media (max-width: 560px) {
                    .si-additional-actions-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-additional-modal-body {
                        grid-template-columns: minmax(0, 1fr);
                    }

                    .si-additional-modal-full {
                        grid-column: auto;
                    }
                }

                .si-details-modal {
                    width: min(100%, 620px);
                    max-height: min(680px, calc(100vh - 40px));
                    overflow-y: auto;
                    border: 1px solid #e1e6e2;
                    border-radius: 14px;
                    background: #ffffff;
                    color: #202820;
                    box-shadow: 0 22px 70px rgba(0, 0, 0, .24);
                }

                .si-modal-header {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 16px;
                    padding: 22px 24px 18px;
                    border-bottom: 1px solid #e7ebe8;
                }

                .si-modal-eyebrow {
                    color: #68756c;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: .8px;
                }

                .si-modal-header h2 {
                    margin: 6px 0 4px;
                    color: #202820;
                    font-size: 19px;
                    font-weight: 700;
                }

                .si-modal-header p {
                    margin: 0;
                    color: #68756c;
                    font-size: 12px;
                }

                .si-modal-close {
                    width: 32px;
                    height: 32px;
                    border: 0;
                    border-radius: 7px;
                    background: #f1f4f2;
                    color: #364139;
                    font-size: 23px;
                    line-height: 1;
                    cursor: pointer;
                }

                .si-details-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 0 18px;
                    padding: 10px 24px 18px;
                }

                .si-detail-item {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 0;
                    padding: 13px 0;
                    border-bottom: 1px solid #edf0ee;
                }

                .si-detail-item span {
                    color: #737d76;
                    font-size: 11px;
                }

                .si-detail-item strong {
                    overflow-wrap: anywhere;
                    color: #202820;
                    font-size: 13px;
                    font-weight: 600;
                }

                .si-modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    padding: 14px 24px 20px;
                }

                .si-modal-done {
                    min-width: 90px;
                    height: 37px;
                    border: 1px solid var(--si-primary);
                    border-radius: 7px;
                    background: var(--si-primary);
                    color: #fff;
                    font-size: 12px;
                    font-weight: 650;
                    cursor: pointer;
                }

                @media (max-width: 1050px) {
                    .si-item-search-panel { grid-template-columns: 1fr 2fr; }
                    .si-sales-employee-field,
                    .si-approved-by-field { grid-column: 1 / -1; }
                    .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-customer-action-field {
                        justify-content: flex-start;
                    }
                }

                @media (max-width: 900px) {
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 600px) {
                    .si-page {
                        padding: 18px 14px 24px;
                    }

                    .si-main-panel {
                        padding: 17px;
                    }

                    .si-item-search-panel { grid-template-columns: 1fr; }
                    .si-sales-employee-field,
                    .si-approved-by-field { grid-column: auto; }
                    .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
                    .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: 1fr;
                        gap: 18px;
                    }

                    .si-customer-action-field {
                        justify-content: stretch;
                    }

                    .si-view-details-btn {
                        width: 100%;
                    }

                    .si-section-heading {
                        padding-bottom: 16px;
                        margin-bottom: 18px;
                    }

                    .si-form-actions {
                        flex-direction: column-reverse;
                    }

                    .si-form-actions button {
                        width: 100%;
                    }

                    .si-notes-field {
                        grid-column: auto;
                    }

                    .si-details-grid {
                        grid-template-columns: 1fr;
                        padding-left: 18px;
                        padding-right: 18px;
                    }

                    .si-modal-header {
                        padding-left: 18px;
                        padding-right: 18px;
                    }

                    .si-modal-footer {
                        padding-left: 18px;
                        padding-right: 18px;
                    }
                }

                /* SINGLE-VIEWPORT INVOICE LAYOUT */
                .si-page {
                    height: 100dvh;
                    min-height: 0;
                    max-height: 100dvh;
                    padding: 12px 24px 10px;
                    overflow: hidden;
                }

                .si-form {
                    height: 100%;
                    min-height: 0;
                    gap: 8px;
                    overflow: hidden;
                }

                .si-main-panel {
                    padding: 11px 15px;
                    border-radius: 9px;
                }

                .si-customer-panel {
                    flex: 0 0 auto;
                }

                .si-customer-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 8px 12px;
                    align-items: end;
                }

                .si-section-heading {
                    gap: 9px;
                    padding-bottom: 8px;
                    margin-bottom: 9px;
                }

                .si-section-icon {
                    flex-basis: 30px;
                    width: 30px;
                    height: 30px;
                    border-radius: 7px;
                }

                .si-section-icon svg {
                    width: 17px;
                    height: 17px;
                }

                .si-section-heading h2 {
                    font-size: 13px;
                }

                .si-section-heading p {
                    margin-top: 2px;
                    font-size: 10px;
                }

                .si-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                    line-height: 1.2;
                }

                .si-field input,
                .si-field select {
                    height: 31px;
                    padding: 0 9px;
                    border-radius: 5px;
                    font-size: 11px;
                }

                .si-input-wrapper input {
                    padding-left: 32px;
                    padding-right: 29px;
                }

                .si-search-icon {
                    left: 9px;
                    width: 15px;
                    height: 15px;
                }

                .si-clear-btn {
                    right: 6px;
                    font-size: 18px;
                }

                .si-customer-action-field {
                    min-height: 31px;
                }

                .si-view-details-btn {
                    min-height: 31px;
                    padding: 0 10px;
                    gap: 5px;
                    border-radius: 5px;
                    font-size: 10px;
                }

                .si-field-hint {
                    margin-top: 4px;
                    font-size: 10px;
                }

                .si-invoice-panel {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 0;
                    overflow: hidden;
                }

                .si-invoice-panel > .si-section-heading,
                .si-invoice-panel > .si-item-search-panel,
                .si-invoice-panel > .si-field-hint,
                .si-invoice-panel > .si-invoice-grid {
                    flex: 0 0 auto;
                }

                .si-item-search-panel {
                    grid-template-columns: minmax(130px, .7fr) minmax(220px, 2fr) minmax(170px, 1fr);
                    gap: 10px;
                    margin: 0 0 8px;
                    padding: 8px 10px;
                    border-radius: 7px;
                }

                .si-item-search-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                }

                .si-item-search-field input,
                .si-item-search-field select {
                    height: 31px;
                    padding: 0 9px;
                    font-size: 11px;
                }

                .si-item-search-wrap > svg {
                    top: 8px;
                    left: 9px;
                    width: 15px;
                    height: 15px;
                }

                .si-item-search-wrap input {
                    padding-left: 30px;
                    padding-right: 29px;
                }

                .si-item-clear {
                    top: 2px;
                    font-size: 19px;
                }

                .si-items-grid-wrap {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 90px;
                    margin: 0 0 8px;
                    overflow: hidden;
                }

                .si-items-grid-heading {
                    flex: 0 0 auto;
                    padding: 7px 10px;
                }

                .si-items-table-scroll {
                    flex: 1 1 auto;
                    min-height: 0;
                    max-height: none;
                    overflow: auto;
                    overscroll-behavior: contain;
                }

                .si-items-table {
                    border-collapse: separate;
                    border-spacing: 0;
                }

                .si-items-table thead th {
                    position: sticky;
                    top: 0;
                    z-index: 4;
                    padding: 7px 10px;
                    background: var(--si-card);
                }

                .si-items-table td {
                    padding: 7px 10px;
                    font-size: 10px;
                }

                .si-items-table .si-items-empty-row {
                    padding: 16px 10px;
                }

                .si-item-delete-btn {
                    min-height: 24px;
                    padding: 3px 7px;
                    font-size: 9px;
                }

                .si-invoice-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 8px 12px;
                    align-items: end;
                }

                .si-invoice-grid .si-field input,
                .si-invoice-grid .si-field select {
                    height: 31px;
                }

                .si-notes-field {
                    grid-column: auto;
                }

                .si-additional-details {
                    flex: 0 0 auto;
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                    padding: 8px 10px;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: var(--si-muted-surface);
                    max-height: 245px;
                    overflow-y: auto;
                    scrollbar-width: thin;
                }

                .si-additional-section-title {
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: .04em;
                    text-transform: uppercase;
                    color: var(--si-primary-dark);
                    padding-bottom: 3px;
                    border-bottom: 1px solid var(--si-border);
                }

                .si-additional-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 7px 9px;
                    align-items: end;
                }

                .si-additional-grid .si-field label {
                    display: block;
                    margin-bottom: 3px;
                    font-size: 10px;
                    font-weight: 650;
                    color: var(--si-muted);
                }

                .si-additional-grid .si-field input,
                .si-additional-grid .si-field select,
                .si-additional-grid .si-field textarea,
                .si-copy-type-field select {
                    width: 100%;
                    min-width: 0;
                    min-height: 29px;
                    height: 29px;
                    padding: 0 7px;
                    border: 1px solid var(--si-input);
                    border-radius: 5px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font: inherit;
                    font-size: 10.5px;
                }

                .si-additional-grid .si-field textarea {
                    height: 43px;
                    padding: 5px 7px;
                    resize: vertical;
                }

                .si-delivery-address-field { grid-column: span 2; }

                .si-invoice-checkboxes {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    min-height: 29px;
                    flex-wrap: wrap;
                }

                .si-invoice-checkboxes label {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    color: var(--si-text);
                    font-size: 10.5px;
                    font-weight: 650;
                }

                .si-invoice-checkboxes input { accent-color: var(--si-primary); }

                .si-copy-search-row {
                    display: flex;
                    align-items: end;
                    gap: 7px;
                }

                .si-copy-type-field { flex: 1; min-width: 150px; }
                .si-copy-type-field label {
                    display: block;
                    margin-bottom: 3px;
                    font-size: 10px;
                    font-weight: 650;
                    color: var(--si-muted);
                }

                .si-copy-btn, .si-search-btn {
                    height: 29px;
                    padding: 0 13px;
                    border: 0;
                    border-radius: 6px;
                    background: var(--si-primary);
                    color: white;
                    font-size: 10.5px;
                    font-weight: 750;
                    cursor: pointer;
                    white-space: nowrap;
                }

                .si-form-actions {
                    flex: 0 0 auto;
                    gap: 8px;
                    padding: 0;
                }

                .si-form-actions button {
                    min-width: 105px;
                    height: 33px;
                    padding: 0 13px;
                    font-size: 11px;
                }

                @media (max-width: 1050px) {
                    .si-customer-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }

                    .si-item-search-panel {
                        grid-template-columns: minmax(110px, .8fr) minmax(180px, 2fr) minmax(145px, 1fr);
                    }
                }

                @media (max-width: 700px) {
                    .si-page {
                        height: 100dvh;
                        padding: 8px;
                    }

                    .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-item-search-panel {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-item-lookup-field {
                        grid-column: 1 / -1;
                    }

                    .si-form-actions button {
                        min-width: 0;
                    }
                }

                @media (max-height: 720px) and (min-width: 701px) {
                    .si-page {
                        padding-top: 7px;
                        padding-bottom: 6px;
                    }

                    .si-main-panel {
                        padding-top: 8px;
                        padding-bottom: 8px;
                    }

                    .si-section-heading {
                        padding-bottom: 5px;
                        margin-bottom: 6px;
                    }

                    .si-item-search-panel {
                        padding-top: 6px;
                        padding-bottom: 6px;
                        margin-bottom: 6px;
                    }

                    .si-items-grid-heading {
                        padding-top: 5px;
                        padding-bottom: 5px;
                    }
                }


                /* COMPACT CUSTOMER RIBBON — keeps customer data on one slim row */
                .si-customer-ribbon {
                    flex: 0 0 auto;
                    padding: 8px 10px !important;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
                    border-left: 3px solid var(--si-primary) !important;
                    border-radius: 7px !important;
                    background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card)) !important;
                    box-shadow: none !important;
                }

                .si-customer-ribbon .si-customer-grid {
                    display: grid;
                    grid-template-columns:
                        minmax(115px, 1fr)
                        minmax(135px, 1.15fr)
                        minmax(105px, .85fr)
                        minmax(135px, 1.1fr)
                        minmax(115px, .95fr)
                        minmax(95px, .75fr)
                        minmax(115px, .9fr)
                        max-content;
                    gap: 6px 8px;
                    align-items: end;
                }

                .si-customer-ribbon .si-field label {
                    margin: 0 0 3px !important;
                    color: var(--si-muted) !important;
                    font-size: 8px !important;
                    font-weight: 750 !important;
                    letter-spacing: .055em;
                    line-height: 1.1 !important;
                    text-transform: uppercase;
                }

                .si-customer-ribbon .si-field input,
                .si-customer-ribbon .si-field select {
                    height: 27px !important;
                    min-height: 27px;
                    padding: 0 7px !important;
                    border-radius: 4px !important;
                    font-size: 10px !important;
                    line-height: 25px;
                }

                .si-customer-ribbon .si-input-wrapper input {
                    padding-left: 27px !important;
                    padding-right: 24px !important;
                }

                .si-customer-ribbon .si-search-icon {
                    left: 7px;
                    width: 13px;
                    height: 13px;
                }

                .si-customer-ribbon .si-clear-btn {
                    right: 4px;
                    font-size: 16px;
                }

                .si-customer-ribbon .si-readonly-input {
                    background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card)) !important;
                    border-color: color-mix(in srgb, var(--si-primary) 15%, var(--si-border)) !important;
                    font-weight: 550;
                }

                .si-customer-ribbon .si-customer-action-field {
                    min-height: 27px;
                    align-items: end;
                }

                .si-customer-ribbon .si-view-details-btn {
                    min-height: 27px !important;
                    height: 27px;
                    padding: 0 8px !important;
                    border-radius: 4px !important;
                    background: var(--si-primary-soft) !important;
                    border-color: color-mix(in srgb, var(--si-primary) 25%, var(--si-border)) !important;
                    font-size: 9px !important;
                    font-weight: 700;
                }

                .si-customer-ribbon .si-field-hint {
                    margin-top: 4px;
                    font-size: 9px;
                }

                @media (max-width: 1250px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(4, minmax(0, 1fr));
                    }
                }

                @media (max-width: 760px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 6px;
                    }

                    .si-customer-ribbon .si-customer-action-field {
                        grid-column: 1 / -1;
                    }
                }

                @media (max-width: 420px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: 1fr;
                    }
                }


                /* =========================================================
                   SALES INVOICE — DESKTOP WORKSPACE REDESIGN
                   Keep the full workflow in one viewport; only item rows scroll.
                ========================================================= */
                .si-page {
                    width: 100% !important;
                    max-width: 100%;
                    height: calc(100dvh - 104px);
                    min-height: 0;
                    margin: 0 !important;
                    padding: 14px 18px 12px !important;
                    overflow: hidden;
                    background:
                        radial-gradient(ellipse at 4% 0%, color-mix(in srgb, var(--si-primary) 7%, transparent), transparent 38%),
                        var(--si-bg);
                }

                .si-form {
                    height: 100%;
                    min-height: 0;
                    gap: 10px;
                    overflow: hidden;
                }

                .si-main-panel {
                    padding: 13px 16px;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 13%, var(--si-border));
                    border-radius: 11px;
                    box-shadow: 0 3px 12px rgba(25, 45, 35, .045);
                }

                .si-customer-ribbon {
                    padding: 13px 15px !important;
                    border-left: 4px solid var(--si-primary) !important;
                    background: var(--si-card) !important;
                }

                .si-customer-ribbon .si-customer-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 11px 13px;
                }

                .si-customer-ribbon .si-field label,
                .si-field label {
                    margin-bottom: 5px !important;
                    color: var(--si-muted) !important;
                    font-size: 11px !important;
                    font-weight: 700 !important;
                    letter-spacing: .015em;
                    line-height: 1.25 !important;
                }

                .si-customer-ribbon .si-field input,
                .si-customer-ribbon .si-field select,
                .si-field input,
                .si-field select {
                    height: 38px !important;
                    min-height: 38px;
                    padding: 0 11px !important;
                    border-radius: 6px !important;
                    font-size: 13px !important;
                    line-height: normal;
                }

                .si-customer-ribbon .si-input-wrapper input {
                    padding-left: 35px !important;
                    padding-right: 30px !important;
                }

                .si-customer-ribbon .si-search-icon {
                    left: 10px;
                    width: 17px;
                    height: 17px;
                }

                .si-customer-ribbon .si-readonly-input {
                    background: color-mix(in srgb, var(--si-primary) 4%, var(--si-card)) !important;
                    border-color: var(--si-border) !important;
                    font-weight: 600;
                }

                .si-customer-ribbon .si-customer-action-field {
                    min-height: 38px;
                    align-items: end;
                }

                .si-customer-ribbon .si-view-details-btn {
                    height: 38px;
                    min-height: 38px !important;
                    padding: 0 13px !important;
                    border-radius: 6px !important;
                    font-size: 12px !important;
                }

                .si-invoice-panel {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 0;
                    overflow: hidden;
                    padding: 12px 14px 10px;
                }

                .si-item-search-panel {
                    flex: 0 0 auto;
                    grid-template-columns: minmax(150px, .72fr) minmax(300px, 2.4fr) minmax(210px, 1fr);
                    gap: 12px;
                    margin: 0 0 9px;
                    padding: 10px 12px;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: color-mix(in srgb, var(--si-primary) 4%, var(--si-muted-surface));
                }

                .si-item-search-field label {
                    margin-bottom: 5px;
                    color: var(--si-muted);
                    font-size: 11px;
                    font-weight: 700;
                }

                .si-item-search-field input,
                .si-item-search-field select {
                    height: 39px;
                    padding: 0 11px;
                    border-radius: 6px;
                    font-size: 13px;
                }

                .si-item-search-wrap > svg {
                    top: 11px;
                    left: 11px;
                    width: 17px;
                    height: 17px;
                }

                .si-item-search-wrap input {
                    padding-left: 37px;
                    padding-right: 34px;
                }

                .si-item-result {
                    min-height: 40px;
                    padding: 9px 12px;
                    font-size: 13px;
                }

                .si-item-result small,
                .si-item-dropdown-message {
                    font-size: 11px;
                }

                .si-items-grid-wrap {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 100px;
                    margin: 0 0 9px;
                    overflow: hidden;
                    border-radius: 8px;
                }

                .si-items-grid-heading {
                    flex: 0 0 auto;
                    min-height: 42px;
                    padding: 8px 12px;
                }

                .si-items-grid-heading strong {
                    font-size: 14px;
                }

                .si-items-grid-heading span,
                .si-items-grid-hint {
                    font-size: 11px;
                }

                .si-items-table-scroll {
                    flex: 1 1 auto;
                    min-height: 0;
                    overflow: auto;
                    overscroll-behavior: contain;
                }

                .si-items-table {
                    width: 100%;
                    border-collapse: separate;
                    border-spacing: 0;
                }

                .si-items-table thead th {
                    position: sticky;
                    top: 0;
                    z-index: 4;
                    padding: 10px 12px;
                    background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card));
                    color: var(--si-muted);
                    font-size: 11px;
                    letter-spacing: .035em;
                    text-transform: uppercase;
                }

                .si-items-table td {
                    padding: 10px 12px;
                    border-top: 1px solid var(--si-border);
                    font-size: 13px;
                    line-height: 1.35;
                }

                .si-items-table tbody tr:hover td {
                    background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card));
                }

                .si-items-table .si-items-empty-row {
                    padding: 30px 14px;
                    font-size: 13px;
                }

                .si-item-delete-btn {
                    min-height: 30px;
                    padding: 4px 10px;
                    border-radius: 5px;
                    font-size: 11px;
                }

                .si-invoice-grid {
                    flex: 0 0 auto;
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 9px 12px;
                    align-items: end;
                    margin-top: 0;
                    padding: 10px 12px;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: var(--si-muted-surface);
                }

                .si-invoice-grid .si-field input,
                .si-invoice-grid .si-field select {
                    height: 37px !important;
                }

                .si-invoice-grid .si-notes-field {
                    grid-column: span 1;
                }

                .si-form-actions {
                    flex: 0 0 auto;
                    display: flex;
                    justify-content: flex-end;
                    align-items: center;
                    gap: 10px;
                    min-height: 48px;
                    padding: 0 2px;
                }

                .si-form-actions button {
                    min-width: 125px;
                    height: 40px;
                    padding: 0 18px;
                    border-radius: 7px;
                    font-size: 13px;
                    font-weight: 700;
                }

                .si-primary-btn {
                    box-shadow: 0 3px 8px color-mix(in srgb, var(--si-primary) 20%, transparent);
                }

                .si-field-hint {
                    flex: 0 0 auto;
                    margin: 0 0 7px;
                    font-size: 12px;
                }

                .si-dropdown {
                    max-height: 260px;
                }

                .si-dropdown-item {
                    min-height: 44px;
                }

                .si-dropdown-details strong {
                    font-size: 13px;
                }

                .si-dropdown-details span {
                    font-size: 11px;
                }

                @media (max-height: 820px) and (min-width: 761px) {
                    .si-page {
                        height: calc(100dvh - 90px);
                        padding-top: 8px !important;
                        padding-bottom: 7px !important;
                    }

                    .si-form { gap: 7px; }
                    .si-main-panel { padding-top: 9px; padding-bottom: 9px; }
                    .si-customer-ribbon { padding: 9px 12px !important; }
                    .si-customer-ribbon .si-customer-grid { gap: 7px 10px; }
                    .si-customer-ribbon .si-field input,
                    .si-customer-ribbon .si-field select,
                    .si-field input,
                    .si-field select { height: 35px !important; min-height: 35px; }
                    .si-customer-ribbon .si-customer-action-field,
                    .si-customer-ribbon .si-view-details-btn { min-height: 35px !important; height: 35px; }
                    .si-item-search-panel { padding-top: 7px; padding-bottom: 7px; margin-bottom: 6px; }
                    .si-item-search-field input,
                    .si-item-search-field select { height: 35px; }
                    .si-items-grid-heading { min-height: 36px; padding-top: 6px; padding-bottom: 6px; }
                    .si-items-table thead th { padding-top: 7px; padding-bottom: 7px; }
                    .si-items-table td { padding-top: 7px; padding-bottom: 7px; }
                    .si-invoice-grid { padding: 7px 10px; gap: 6px 10px; }
                    .si-invoice-grid .si-field input,
                    .si-invoice-grid .si-field select { height: 34px !important; }
                    .si-form-actions { min-height: 40px; }
                    .si-form-actions button { height: 35px; }
                }

                @media (max-width: 1100px) and (min-width: 761px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                    .si-item-search-panel {
                        grid-template-columns: minmax(125px, .8fr) minmax(220px, 2fr) minmax(160px, 1fr);
                    }
                }

                @media (max-width: 760px) {
                    .si-page {
                        width: 100% !important;
                        height: auto;
                        min-height: 100dvh;
                        padding: 12px !important;
                        overflow: visible;
                    }
                    .si-form { height: auto; overflow: visible; }
                    .si-customer-ribbon .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    .si-item-search-panel {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    .si-item-lookup-field { grid-column: 1 / -1; }
                    .si-additional-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                    .si-delivery-address-field { grid-column: 1 / -1; }
                    .si-invoice-panel { min-height: 420px; }
                    .si-items-grid-wrap { min-height: 220px; }
                    .si-items-table-scroll { max-height: 42vh; }
                    .si-form-actions {
                        position: sticky;
                        bottom: 0;
                        z-index: 10;
                        padding: 9px 0;
                        background: var(--si-bg);
                    }
                }

                @media (max-width: 430px) {
                    .si-customer-ribbon .si-customer-grid,
                    .si-invoice-grid,
                    .si-item-search-panel {
                        grid-template-columns: 1fr;
                    }
                    .si-item-lookup-field { grid-column: auto; }
                    .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
                    .si-form-actions button { flex: 1; min-width: 0; }
                }

                /* Full redesign: 2-column POS workspace, single-viewport, app-theme matched */
                @media (min-width: 761px) {
                    .si-page {
                        width: 100% !important;
                        max-width: none !important;
                        height: calc(100dvh - 50px) !important;
                        min-height: 0 !important;
                        max-height: calc(100dvh - 50px) !important;
                        margin: 0 !important;
                        padding: 4px !important;
                        overflow: hidden !important;
                        font-size: 11px !important;
                        background: var(--si-bg) !important;
                    }

                    .si-form {
                        height: 100% !important;
                        min-height: 0 !important;
                        display: grid !important;
                        grid-template-columns: minmax(0, 1fr) 350px !important;
                        grid-template-rows: auto 1fr auto !important;
                        gap: 6px !important;
                        overflow: hidden !important;
                    }

                    .si-main-panel {
                        padding: 8px 10px !important;
                        border-radius: 9px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-card) !important;
                        box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
                    }

                    /* Left workspace: Item search + full-width items table + invoice payment strip */
                    .si-invoice-panel {
                        grid-column: 1 !important;
                        grid-row: 1 / -1 !important;
                        min-height: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        gap: 7px !important;
                        padding: 6px 8px !important;
                        overflow-y: auto !important;
                        overflow-x: hidden !important;
                    }

                    .si-item-search-panel {
                        flex: 0 0 auto !important;
                        margin: 0 !important;
                        padding: 8px 10px !important;
                        gap: 8px !important;
                        border-radius: 8px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-muted-surface) !important;
                    }

                    .si-item-search-field label {
                        margin-bottom: 3px !important;
                        font-size: 10px !important;
                        font-weight: 700 !important;
                        color: var(--si-muted) !important;
                    }

                    .si-item-search-field input,
                    .si-item-search-field select {
                        height: 30px !important;
                        padding: 0 8px !important;
                        font-size: 11px !important;
                        border-radius: 6px !important;
                    }

                    .si-item-search-wrap > svg {
                        top: 7px !important;
                        left: 9px !important;
                        width: 15px !important;
                        height: 15px !important;
                    }

                    .si-item-search-wrap input {
                        padding-left: 30px !important;
                        padding-right: 28px !important;
                    }

                    .si-items-grid-wrap {
                        flex: 1 1 180px !important;
                        min-height: 120px !important;
                        margin: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        overflow: hidden !important;
                        border: 1px solid var(--si-border) !important;
                        border-radius: 8px !important;
                        background: var(--si-card) !important;
                    }

                    .si-items-grid-heading {
                        flex: 0 0 auto !important;
                        min-height: 34px !important;
                        padding: 6px 10px !important;
                        background: var(--si-primary-dark) !important;
                        border-bottom: 1px solid var(--si-primary-dark) !important;
                        color: #ffffff !important;
                    }

                    .si-items-grid-heading strong {
                        font-size: 11px !important;
                        color: #ffffff !important;
                    }

                    .si-items-grid-heading span,
                    .si-items-grid-hint {
                        font-size: 10px !important;
                        color: rgba(255, 255, 255, 0.85) !important;
                    }

                    .si-items-table-scroll {
                        flex: 1 1 0 !important;
                        min-height: 0 !important;
                        max-height: none !important;
                        overflow: auto !important;
                        scrollbar-width: thin;
                        scrollbar-color: var(--si-border) transparent;
                    }

                    .si-items-table thead th {
                        position: sticky !important;
                        top: 0 !important;
                        z-index: 4 !important;
                        padding: 7px 10px !important;
                        font-size: 10px !important;
                        font-weight: 700 !important;
                        letter-spacing: 0.04em !important;
                        text-transform: uppercase !important;
                        background: var(--si-primary-dark) !important;
                        color: #ffffff !important;
                        border-bottom: 1px solid var(--si-primary-dark) !important;
                    }

                    .si-items-table td {
                        padding: 6px 10px !important;
                        font-size: 11px !important;
                        font-variant-numeric: tabular-nums;
                        border-top: 1px solid var(--si-border) !important;
                    }

                    .si-items-table tbody tr:hover td {
                        background: color-mix(in srgb, var(--si-primary-soft) 50%, var(--si-card)) !important;
                    }

                    .si-invoice-grid {
                        flex: 0 0 auto !important;
                        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                        gap: 6px 8px !important;
                        padding: 8px 10px !important;
                        border-radius: 8px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-muted-surface) !important;
                    }

                    /* Right sidebar: Compact customer panel on top + Invoice Totals + action footer */
                    .si-customer-panel {
                        grid-column: 2 !important;
                        grid-row: 1 !important;
                        align-self: start !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                        padding: 7px 11px !important;
                        border-top: 3px solid var(--si-primary) !important;
                        font-size: 11px !important;
                    }

                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 8px 10px !important;
                        align-items: end !important;
                    }

                    /* Make Customer Code, Customer Name, Trans Type, and Details button span full width of sidebar */
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(1),
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(2),
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(7),
                    .si-customer-ribbon .si-customer-action-field {
                        grid-column: 1 / -1 !important;
                    }

                    .si-customer-ribbon .si-field label {
                        margin-bottom: 2px !important;
                        font-size: 9.5px !important;
                        line-height: 1.15 !important;
                    }

                    .si-customer-ribbon .si-field input,
                    .si-customer-ribbon .si-field select {
                        height: 29px !important;
                        min-height: 29px !important;
                        padding: 0 8px !important;
                        font-size: 11px !important;
                        border-radius: 5px !important;
                    }

                    .si-customer-ribbon .si-input-wrapper input {
                        padding-left: 24px !important;
                        padding-right: 22px !important;
                    }

                    .si-customer-ribbon .si-dropdown-details strong {
                        font-size: 11px !important;
                    }

                    .si-customer-ribbon .si-dropdown-details span,
                    .si-customer-ribbon .si-field-hint {
                        font-size: 10px !important;
                    }

                    .si-customer-action-field {
                        min-height: 26px !important;
                        margin-top: 1px !important;
                    }

                    .si-customer-ribbon .si-view-details-btn,
                    .si-view-details-btn {
                        width: 100% !important;
                        min-height: 26px !important;
                        height: 26px !important;
                        padding: 0 10px !important;
                        font-size: 10.5px !important;
                        font-weight: 600 !important;
                        border-radius: 5px !important;
                        border: 1px solid var(--si-primary-dark) !important;
                        background: var(--si-primary-dark) !important;
                        color: #ffffff !important;
                    }

                    .si-customer-ribbon .si-view-details-btn:hover,
                    .si-view-details-btn:hover {
                        border-color: #1a4b31 !important;
                        background: #1a4b31 !important;
                        color: #ffffff !important;
                    }

                    .si-field label {
                        margin-bottom: 3px !important;
                        font-size: 10px !important;
                        font-weight: 650 !important;
                        color: var(--si-muted) !important;
                    }

                    .si-field input,
                    .si-field select {
                        height: 30px !important;
                        min-height: 30px !important;
                        padding: 0 8px !important;
                        font-size: 11px !important;
                        border-radius: 6px !important;
                        border-color: var(--si-input) !important;
                        background: var(--si-card) !important;
                        color: var(--si-text) !important;
                    }

                    .si-field input:focus,
                    .si-field select:focus {
                        border-color: var(--si-primary) !important;
                        box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent) !important;
                    }

                    .si-input-wrapper input {
                        padding-left: 28px !important;
                        padding-right: 26px !important;
                    }

                    .si-search-icon {
                        left: 8px !important;
                        width: 14px !important;
                        height: 14px !important;
                    }

                    .si-summary-panel {
                        grid-column: 2 !important;
                        grid-row: 2 !important;
                        align-self: stretch !important;
                        min-height: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: flex-start !important;
                        gap: 5px !important;
                        padding: 6px 11px !important;
                        border-top: 2px solid color-mix(in srgb, var(--si-primary) 55%, var(--si-border)) !important;
                        overflow: visible !important;
                    }

                    .si-summary-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 1px;
                       
                    }

                    .si-summary-title {
                        font-size: 10px;
                        font-weight: 700;
                        letter-spacing: 0.04em;
                        text-transform: uppercase;
                        color: var(--si-muted);
                    }

                    .si-summary-badge {
                        padding: 2px 8px;
                        border-radius: 999px;
                        background: var(--si-primary-soft);
                        color: var(--si-primary-dark);
                        font-size: 9.5px;
                        font-weight: 700;
                    }

                    .si-totals-grid {
                        display: flex;
                        flex-direction: column;
                        gap: 3px;
                    }

                    .si-total-row {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) 142px;
                        align-items: center;
                        gap: 8px;
                    }

                    .si-total-row label {
                        margin: 0;
                        font-size: 10.5px;
                        font-weight: 600;
                        color: var(--si-muted);
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }

                    .si-total-row input {
                        width: 100%;
                        height: 25px;
                        padding: 0 8px;
                        border: 1px solid var(--si-input);
                        border-radius: 5px;
                        background: var(--si-card);
                        color: var(--si-text);
                        font-family: inherit;
                        font-size: 11px;
                        font-variant-numeric: tabular-nums;
                        text-align: right;
                        outline: none;
                    }

                    .si-total-row input:focus {
                        border-color: var(--si-primary);
                        box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
                    }

                    .si-total-readonly {
                        background: var(--si-muted-surface) !important;
                        border-color: var(--si-border) !important;
                        font-weight: 650;
                    }

                    .si-total-highlight label {
                        color: var(--si-text);
                        font-weight: 700;
                    }

                    .si-total-grand-input {
                        background: var(--si-primary-soft) !important;
                        border-color: color-mix(in srgb, var(--si-primary) 30%, var(--si-border)) !important;
                        color: var(--si-primary-dark) !important;
                        font-weight: 750 !important;
                        font-size: 11.5px !important;
                    }

                    .si-discount-inputs {
                        display: grid;
                        grid-template-columns: 44px auto minmax(0, 1fr);
                        align-items: center;
                        gap: 4px;
                    }

                    .si-discount-inputs span {
                        font-size: 10px;
                        font-weight: 700;
                        color: var(--si-muted);
                    }

                    .si-payment-trigger-btn {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        width: 100%;
                        min-height: 36px;
                        padding: 8px 14px;
                        border: 1px solid var(--si-primary-dark);
                        border-radius: 6px;
                        background: var(--si-primary-dark);
                        color: #ffffff;
                        font-family: inherit;
                        font-size: 11px;
                        font-weight: 650;
                        cursor: pointer;
                        transition: background-color 0.15s ease, border-color 0.15s ease;
                    }

                    .si-payment-trigger-btn:hover {
                        border-color: #1a4b31;
                        background: #1a4b31;
                        color: #ffffff;
                    }

                    .si-payment-trigger-btn:hover {
                        border-color: var(--si-primary);
                         background: #2b764e;
                    }

                    .si-form-actions {
                        grid-column: 2 !important;
                        grid-row: 3 !important;
                        display: flex !important;
                        gap: 8px !important;
                        min-height: 0 !important;
                        padding: 9px 10px !important;
                        border-radius: 10px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-card) !important;
                        box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
                    }

                    .si-form-actions button {
                        flex: 1 !important;
                        min-width: 0 !important;
                        height: 32px !important;
                        padding: 0 10px !important;
                        font-size: 11px !important;
                        font-weight: 650 !important;
                        border-radius: 6px !important;
                    }

                    .si-primary-btn {
                        border-color: var(--si-primary-dark) !important;
                        background: var(--si-primary-dark) !important;
                        color: var(--si-primary-foreground) !important;
                        box-shadow: 0 2px 6px color-mix(in srgb, var(--si-primary) 24%, transparent) !important;
                    }

                    .si-primary-btn:hover:not(:disabled) {
                        border-color: #1a4b31 !important;
                        background: #1a4b31 !important;
                        color: #ffffff !important;
                    }

                    .si-secondary-btn {
                        border-color: var(--si-border) !important;
                        background: var(--si-card) !important;
                        color: var(--si-text) !important;
                    }

                    .si-secondary-btn:hover {
                        background: var(--si-primary-soft) !important;
                        border-color: var(--si-primary) !important;
                        color: var(--si-primary-dark) !important;
                    }
                }

                .si-details-modal {
                    max-width: 520px !important;
                    border-color: color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
                    border-radius: 10px !important;
                    background: var(--si-card) !important;
                    color: var(--si-text) !important;
                }

                .si-modal-header {
                    padding: 12px 16px !important;
                    border-bottom-color: var(--si-border) !important;
                    background: var(--si-primary-soft) !important;
                }

                .si-modal-eyebrow {
                    font-size: 9px !important;
                    color: var(--si-primary-dark) !important;
                }
                .si-modal-header h2 {
                    font-size: 13px !important;
                    color: var(--si-text) !important;
                }
                .si-modal-header p,
                .si-detail-item span {
                    font-size: 10px !important;
                    color: var(--si-muted) !important;
                }
                .si-modal-close {
                    width: 26px !important;
                    height: 26px !important;
                    font-size: 15px !important;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 18%, var(--si-border)) !important;
                    background: var(--si-card) !important;
                    color: var(--si-primary-dark) !important;
                }
                .si-modal-close:hover {
                    background: var(--si-primary-soft) !important;
                }
                .si-details-grid {
                    padding: 10px 16px !important;
                    gap: 4px 14px !important;
                }
                .si-detail-item {
                    padding: 7px 0 !important;
                    border-bottom-color: var(--si-border) !important;
                }
                .si-detail-item strong {
                    font-size: 11px !important;
                    color: var(--si-text) !important;
                }
                .si-modal-footer {
                    padding: 10px 16px !important;
                }
                .si-modal-done {
                    height: 30px !important;
                    padding: 0 14px !important;
                    font-size: 11px !important;
                    border-color: var(--si-primary) !important;
                    background: var(--si-primary) !important;
                    color: var(--si-primary-foreground) !important;
                }

                .si-payment-modal {
                    max-width: 440px !important;
                }

                .si-payment-modal-body {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 10px 12px;
                    padding: 14px 16px;
                }

                .si-payment-modal-body .si-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                    font-weight: 650;
                    color: var(--si-muted);
                }

                .si-payment-modal-body .si-field input,
                .si-payment-modal-body .si-field select {
                    height: 32px;
                    padding: 0 9px;
                    font-size: 11px;
                    border-radius: 6px;
                    border: 1px solid var(--si-input);
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-payment-notes-full {
                    grid-column: 1 / -1;
                }

                .si-kbd {
                    display: inline-flex;
                    align-items: center;
                    padding: 1px 5px;
                    border-radius: 4px;
                    background: rgba(255, 255, 255, 0.18);
                    border: 1px solid rgba(255, 255, 255, 0.28);
                    font-family: inherit;
                    font-size: 9px;
                    font-weight: 600;
                    line-height: 1.3;
                    letter-spacing: 0.02em;
                }

                .si-kbd-dark {
                    background: var(--si-muted-surface);
                    border-color: var(--si-border);
                    color: var(--si-muted);
                }

                .si-payment-trigger-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                /* Compact, clean item search dropdown */
                .si-item-dropdown {
                    max-height: 200px !important;
                    border: 1px solid var(--si-border) !important;
                    border-radius: 7px !important;
                    background: var(--si-popover) !important;
                    box-shadow: 0 8px 20px rgb(25 43 31 / 12%) !important;
                    scrollbar-width: thin;
                }

                .si-item-result {
                    min-height: 28px !important;
                    padding: 4px 10px !important;
                    font-size: 10.5px !important;
                    line-height: 1.3 !important;
                    border-bottom: 1px solid color-mix(in srgb, var(--si-border) 60%, transparent) !important;
                    transition: background-color 0.12s ease, color 0.12s ease;
                }

                .si-item-result:hover:not(:disabled) {
                    background: var(--si-primary-soft) !important;
                    color: var(--si-primary-dark) !important;
                }

                .si-item-result small,
                .si-item-dropdown-message {
                    font-size: 10px !important;
                    padding: 8px 10px !important;
                }

                /* Unified custom select dropdown styling */
                .si-page select {
                    appearance: none !important;
                    -webkit-appearance: none !important;
                    accent-color: var(--si-primary) !important;
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2366716b' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
                    background-repeat: no-repeat !important;
                    background-position: right 7px center !important;
                    background-size: 11px 11px !important;
                    padding-right: 22px !important;
                    cursor: pointer;
                }

                .si-page select option {
                    background: var(--si-card);
                    color: var(--si-text);
                    font-size: 11px;
                }

                .si-page select option:checked,
                .si-page select option:hover {
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-page select:hover:not(:disabled) {
                    border-color: var(--si-primary) !important;
                }

                .si-added-payments-list {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    max-height: 160px;
                    overflow-y: auto;
                    padding: 8px;
                    border: 1px solid var(--si-border);
                    border-radius: 6px;
                    background: var(--si-muted-surface);
                }

                .si-added-payments-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    font-size: 10px;
                    color: var(--si-muted);
                }

                .si-added-payments-heading strong {
                    color: var(--si-primary-dark);
                    font-size: 11px;
                }

                .si-added-payment-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    padding: 6px 8px;
                    border: 1px solid var(--si-border);
                    border-radius: 5px;
                    background: var(--si-card);
                }

                .si-added-payment-info {
                    display: flex;
                    flex-direction: column;
                    gap: 1px;
                    min-width: 0;
                }

                .si-added-payment-info strong {
                    font-size: 11px;
                    color: var(--si-text);
                }

                .si-added-payment-info span {
                    font-size: 10px;
                    color: var(--si-muted);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .si-added-payment-right {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-shrink: 0;
                }

                .si-added-payment-right strong {
                    font-size: 11px;
                    color: var(--si-text);
                    font-variant-numeric: tabular-nums;
                }

                .si-added-payment-remove {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 20px;
                    height: 20px;
                    border: 1px solid #e7b8b8;
                    border-radius: 4px;
                    background: #fff7f7;
                    color: #b42318;
                    font-size: 13px;
                    line-height: 1;
                    cursor: pointer;
                }

                .si-added-payment-remove:hover {
                    background: #feecec;
                }

                .si-serial-modal {
                    max-width: 1180px !important;
                    width: 97vw !important;
                    max-height: 96vh !important;
                    height: auto !important;
                    overflow: visible !important;
                }

                .si-serial-body {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    padding: 12px 16px;
                    max-height: none !important;
                    overflow: visible !important;
                }

                .si-serial-find-row,
                .si-serial-load-bar,
                .si-serial-summary-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                }

                .si-serial-find-row label {
                    font-size: 11px;
                    font-weight: 700;
                    color: var(--si-text);
                }

                .si-serial-find-row input,
                .si-serial-load-group input,
                .si-serial-req-box input,
                .si-serial-summary-row input {
                    height: 26px;
                    padding: 0 8px;
                    border: 1px solid var(--si-input);
                    border-radius: 5px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-size: 11px;
                    outline: none;
                }

                .si-serial-find-row input {
                    flex: 1;
                }

                .si-serial-table-wrap {
                    max-height: none !important;
                    min-height: 180px;
                    height: auto !important;
                    overflow: visible !important;
                    border: 1px solid var(--si-border);
                    border-radius: 6px;
                }

                .si-serial-modal .si-items-table {
                    min-width: 0 !important;
                    width: 100% !important;
                }

                .si-serial-modal .si-items-table th,
                .si-serial-modal .si-items-table td {
                    padding: 8px 10px !important;
                }

                .si-serial-load-group {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    flex: 1;
                }

                .si-serial-load-group input {
                    flex: 1;
                }

                .si-serial-req-box,
                .si-serial-summary-row > div {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 10.5px;
                    font-weight: 600;
                    color: var(--si-muted);
                }

                .si-serial-req-box input,
                .si-serial-summary-row input {
                    width: 80px;
                    text-align: right;
                    background: var(--si-muted-surface);
                }

                .si-serial-summary-row {
                    justify-content: flex-end;
                }

                .si-grid-center {
                    text-align: center;
                }

                .si-grid-checkbox {
                    width: 14px;
                    height: 14px;
                    accent-color: var(--si-primary);
                    cursor: pointer;
                }

                .si-grid-btn {
                    height: 24px;
                    padding: 0 8px;
                    border: 1px solid var(--si-border);
                    border-radius: 4px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 650;
                    cursor: pointer;
                    white-space: nowrap;
                }

                .si-grid-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-grid-select,
                .si-grid-input {
                    height: 22px;
                    padding: 0 4px;
                    border: 1px solid var(--si-input);
                    border-radius: 4px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 10px;
                    outline: none;
                }

                .si-grid-select {
                    width: 72px;
                    min-width: 0;
                    max-width: 76px;
                }

                .si-grid-select-sm {
                    width: 58px;
                    min-width: 0;
                    max-width: 62px;
                }

                .si-grid-input {
                    width: 66px;
                }

                .si-items-table-scroll {
                    width: 100%;
                    overflow-x: auto !important;
                    overflow-y: auto !important;
                }

                .si-items-dynamic-table {
                    width: max-content !important;
                    min-width: 1120px !important;
                    table-layout: auto;
                }

                .si-items-dynamic-table th:nth-child(11),
                .si-items-dynamic-table td:nth-child(11) {
                    min-width: 112px !important;
                    width: 112px !important;
                }

                .si-items-dynamic-table th,
                .si-items-dynamic-table td {
                    padding: 5px 4px !important;
                    text-align: center !important;
                    vertical-align: middle !important;
                    font-size: 10px !important;
                    white-space: nowrap;
                }

                .si-item-details-modal {
                    max-width: 520px !important;
                }

                .si-label-trigger {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 0;
                    border: 0;
                    background: transparent;
                    color: var(--si-primary-dark);
                    font-family: inherit;
                    font-size: inherit;
                    font-weight: 700;
                    cursor: pointer;
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }

                .si-label-trigger:hover {
                    color: var(--si-primary);
                }

                .si-clickable-input {
                    cursor: pointer !important;
                }

                .si-clickable-input:hover {
                    border-color: var(--si-primary) !important;
                }

                .si-modal-backdrop-top {
                    z-index: 1100 !important;
                }

                .si-invoice-list-modal {
                    max-width: 480px !important;
                }

                .si-invoice-list-search-wrap {
                    padding: 10px 16px 8px;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-card);
                }

                .si-invoice-list-search {
                    width: 100%;
                    height: 30px;
                    padding: 0 10px;
                    border: 1px solid var(--si-input);
                    border-radius: 6px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 11px;
                    outline: none;
                }

                .si-invoice-list-search:focus {
                    border-color: var(--si-primary);
                    box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent);
                }

                .si-invoice-list-scroll {
                    max-height: 260px;
                    overflow-y: auto;
                    scrollbar-width: thin;
                }

                .si-invoice-list-table {
                    width: 100%;
                    min-width: 0 !important;
                }

                .si-invoice-list-table th,
                .si-invoice-list-table td {
                    padding: 7px 12px !important;
                    text-align: center !important;
                    font-size: 11px !important;
                }

                .si-invoice-list-table tbody tr {
                    cursor: pointer;
                    transition: background-color 0.12s ease;
                }

                .si-invoice-list-table tbody tr:hover td {
                    background: var(--si-primary-soft) !important;
                }

                .si-invoice-row-selected td {
                    background: color-mix(in srgb, var(--si-primary) 16%, var(--si-card)) !important;
                    color: var(--si-primary-dark) !important;
                }

                .si-invoice-list-footer {
                    gap: 8px;
                }

                .si-modal-cancel {
                    height: 30px !important;
                    padding: 0 14px !important;
                    border-radius: 7px;
                    font-size: 11px !important;
                    font-weight: 650;
                    cursor: pointer;
                }

                .si-modal-done:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .si-items-dynamic-table .si-item-action-header,
                .si-items-dynamic-table .si-item-action-cell {
                    position: sticky !important;
                    right: 0 !important;
                    z-index: 3 !important;
                    background: var(--si-card) !important;
                    box-shadow: -4px 0 8px rgb(25 43 31 / 5%);
                }

                .si-items-dynamic-table .si-item-action-header {
                    z-index: 5 !important;
                    background: var(--si-primary-dark) !important;
                    color: #ffffff !important;
                }

                .si-item-delete-icon-btn {
                    width: 24px !important;
                    min-width: 24px !important;
                    min-height: 24px !important;
                    height: 24px !important;
                    padding: 0 !important;
                }

                .si-grid-input-num {
                    width: 46px;
                    text-align: center;
                    font-variant-numeric: tabular-nums;
                }

                .si-qty-stepper {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    border: 1px solid var(--si-input);
                    border-radius: 4px;
                    background: var(--si-card);
                    overflow: hidden;
                }

                .si-qty-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 22px;
                    height: 22px;
                    border: 0;
                    background: var(--si-muted-surface);
                    color: var(--si-text);
                    font-size: 12px;
                    font-weight: 700;
                    line-height: 1;
                    cursor: pointer;
                    transition: background-color 0.14s ease, color 0.14s ease;
                }

                .si-qty-btn:hover {
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-grid-input-qty {
                    width: 38px !important;
                    height: 22px !important;
                    padding: 0 2px !important;
                    border: 0 !important;
                    border-left: 1px solid var(--si-border) !important;
                    border-right: 1px solid var(--si-border) !important;
                    border-radius: 0 !important;
                    text-align: center;
                    font-variant-numeric: tabular-nums;
                }

                .si-grid-input-qty:focus {
                    box-shadow: none !important;
                }

                .si-grid-desc {
                    max-width: 180px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .si-grid-select:focus,
                .si-grid-input:focus {
                    border-color: var(--si-primary);
                    box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
                }


                /* Copy From document list */
                .si-document-results {
                    min-width: 0;
                    margin-top: 4px;
                }

                .si-document-results-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 8px;
                    color: var(--si-text);
                    font-size: 11px;
                }

                .si-document-results-heading span {
                    color: var(--si-muted);
                    font-size: 10px;
                    font-weight: 500;
                }

                .si-document-state {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 90px;
                    padding: 14px;
                    border: 1px dashed var(--si-border);
                    border-radius: 8px;
                    color: var(--si-muted);
                    background: var(--si-card);
                    font-size: 11px;
                    text-align: center;
                }

                .si-document-error {
                    color: #b42318;
                    border-color: #f2b8b5;
                    background: #fff7f6;
                }

                .si-document-spinner {
                    width: 14px;
                    height: 14px;
                    margin-right: 8px;
                    border: 2px solid var(--si-border);
                    border-top-color: var(--si-primary);
                    border-radius: 50%;
                    animation: si-document-spin .7s linear infinite;
                }

                @keyframes si-document-spin {
                    to { transform: rotate(360deg); }
                }

                .si-document-table-wrap {
                    max-height: 310px;
                    overflow: auto;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: var(--si-card);
                }

                .si-document-table {
                    width: 100%;
                    border-collapse: separate;
                    border-spacing: 0;
                    font-size: 10px;
                }

                .si-document-table th,
                .si-document-table td {
                    max-width: 220px;
                    padding: 8px 10px;
                    border-bottom: 1px solid var(--si-border);
                    color: var(--si-text);
                    text-align: left;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .si-document-table th {
                    position: sticky;
                    top: 0;
                    z-index: 1;
                    background: var(--si-bg);
                    color: var(--si-muted);
                    font-weight: 700;
                }

                .si-document-table tbody tr {
                    cursor: pointer;
                }

                .si-document-table tbody tr:hover,
                .si-document-table tbody tr.si-document-selected {
                    background: var(--si-primary-soft);
                }

                .si-document-selected-info {
                    padding: 8px 10px;
                    border-radius: 7px;
                    background: var(--si-primary-soft);
                    color: var(--si-text);
                    font-size: 10px;
                }
                     @media (min-width: 761px) {
    .si-page {
        height: calc(100dvh - 70px) !important;
        min-height: 0 !important;
        max-height: calc(100dvh - 70px) !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        margin: 0 !important;
    }
}

           
                /* SERIAL POPUP: keep action buttons visible at all times */
                .si-modal-backdrop:has(.si-serial-modal) {
                    align-items: center !important;
                    justify-content: center !important;
                    padding: 10px !important;
                    overflow-y: auto !important;
                }

                .si-serial-modal {
                    display: flex !important;
                    flex-direction: column !important;
                    width: min(1240px, calc(100vw - 20px)) !important;
                    max-width: 1240px !important;
                    height: min(94vh, 900px) !important;
                    max-height: 94vh !important;
                    min-height: 0 !important;
                    margin: auto !important;
                    overflow: hidden !important;
                    position: relative !important;
                    box-sizing: border-box !important;
                }

                .si-serial-modal > .si-modal-header {
                    flex: 0 0 auto !important;
                }

                .si-serial-modal > .si-serial-body {
                    display: flex !important;
                    flex: 1 1 auto !important;
                    flex-direction: column !important;
                    min-height: 0 !important;
                    max-height: none !important;
                    overflow-y: auto !important;
                    overflow-x: hidden !important;
                    padding: 10px 16px !important;
                }

                .si-serial-modal .si-serial-table-wrap {
                    flex: 0 0 auto !important;
                    max-height: none !important;
                    min-height: 120px !important;
                    height: auto !important;
                    overflow: visible !important;
                }

                .si-serial-modal > .si-modal-footer {
                    display: flex !important;
                    flex: 0 0 auto !important;
                    position: relative !important;
                    z-index: 5 !important;
                    justify-content: flex-end !important;
                    align-items: center !important;
                    gap: 10px !important;
                    min-height: 54px !important;
                    padding: 10px 16px !important;
                    margin: 0 !important;
                    border-top: 1px solid var(--si-border) !important;
                    background: var(--si-card) !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                }

                .si-serial-modal > .si-modal-footer button {
                    display: inline-flex !important;
                    flex: 0 0 auto !important;
                    align-items: center !important;
                    justify-content: center !important;
                    min-width: 100px !important;
                    min-height: 34px !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    position: relative !important;
                    z-index: 6 !important;
                }

                .si-serial-modal .si-serial-old-stock-actions {
                    display: flex !important;
                    flex: 0 0 auto !important;
                    justify-content: flex-end !important;
                    gap: 8px !important;
                    visibility: visible !important;
                }

                .si-serial-modal .si-serial-old-stock-actions button {
                    display: inline-flex !important;
                    min-width: 100px !important;
                    min-height: 34px !important;
                }

                @media (max-width: 760px) {
                    .si-modal-backdrop:has(.si-serial-modal) {
                        align-items: flex-start !important;
                        padding: 6px !important;
                    }

                    .si-serial-modal {
                        width: calc(100vw - 12px) !important;
                        height: 96vh !important;
                        max-height: 96vh !important;
                    }

                    .si-serial-modal > .si-serial-body {
                        padding: 8px !important;
                    }

                    .si-serial-modal > .si-modal-footer {
                        padding: 8px !important;
                    }
                }
                    /* Keep Search By, Search Item, Sales Employee and Approved By in one row */
@media (min-width: 1101px) {
    .si-item-search-panel {
        grid-template-columns:
            minmax(100px, 0.7fr)
            minmax(160px, 1.2fr)
            minmax(140px, 1fr)
            minmax(140px, 1fr) !important;
    }

    .si-item-lookup-field,
    .si-sales-employee-field,
    .si-approved-by-field {
        grid-column: auto !important;
        min-width: 0;
    }
}
                     `}

            </style>
        </div>
    );
}