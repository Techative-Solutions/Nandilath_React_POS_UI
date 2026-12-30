// import { API_ROUTES } from "@/constants/api-routes";

// export type GoodsReceiptSupplier = {
//   supplierCode: string;
//   supplierName: string;
// };

// export type GoodsReceiptWarehouse = {
//   whsCode: string;
// };

// export type GoodsReceiptItem = {
//   code: string;
//   desc: string;
// };

// export type GoodsReceiptItemDetails = {
//   Product: string;
//   Description: string;
//   InStock: number;
//   Price: number;
//   Quantity: number;
//   BranchStock: string;
//   WhsCode: string;
//   BaseKey: string;
//   BaseLine: string;
// };

// export type GoodsReceiptGridItem = {
//   LineId: number;
//   BaseEntry: number | null;
//   ItemCode: string;
//   Quantity: number;
//   WhsCode: string;
//   BaseLine: number | null;
// };

// export type GetGoodsReceiptSeriesItem = {
//   RowNo: number;
//   LineNo: string;
//   ItemCode: string;
//   ItemName: string;
//   WhsCode: string;
//   Quantity: string;
//   TotalQuantity: string;
//   ManageMethod: number;
//   BaseLineNo: string;
//   DSDocEntry: string;
//   BinEntry?: string;
// };

// export type GetGoodsReceiptSeriesResponse = {
//   baseEntry: string;
//   branchCode: string;
//   data: GetGoodsReceiptSeriesItem[];
//   message: string;
//   mode: string;
//   status: boolean;
// };

// export type GetGoodsReceiptSeriesDetailItem = {
//   Select: string;
//   SysNumber: number | string;
//   DistNumber: string;
//   BinEntry: number | string;
//   Quantity: number | string;
//   ItemCode: string;
//   WhsCode: string;
//   LineNo: number;
//   ManageBy: string;
//   InDate: string;
// };

// export type GetGoodsReceiptSeriesDetailResponse = {
//   status: boolean;
//   message: string;
//   data: GetGoodsReceiptSeriesDetailItem[];
// };

// export type GoodsReceiptBatchPayload = {
//   BatchNumber: string;
//   Quantity: number;
// };

// export type GoodsReceiptBatchDetailsRequest = {
//   ItemCode: string;
//   PostingDate: string;
//   LineId: string;
//   Quantity: number;
// };

// export type GoodsReceiptSerialNumberPayload = {
//   InternalSerialNumber: string;
//   ManufacturerSerialNumber: string;
//   Quantity: string;
// };

// export type GoodsReceiptLinePayload = {
//   ItemCode: string;
//   Quantity: string;
//   UnitPrice: string;
//   InStock: string;
//   WarehouseCode: string | null;
//   BatchNumbers: GoodsReceiptBatchPayload[];
//   SerialNumbers: GoodsReceiptSerialNumberPayload[];
// };

// export type GoodsReceiptSavePayload = {
//   DocDate: string | null;
//   U_Vendor: string | null;
//   U_VenName: string | null;
//   TaxDate: string;
//   GRNO: string;
//   Refered: string;
//   Comments: string;
//   userId: string | null;
//   userName: string | null;
//   password: string | null;
//   GoodsReceiptLines: GoodsReceiptLinePayload[];
// };

// export type GoodsReceiptSaveResponse = {
//   success: boolean;
//   docEntry: string;
//   docNum: string;
//   message: string;
// };

// export type GoodsReceiptFindPopupItem = {
//   docEntry: string;
//   docNum: string;
//   docDate: string;
//   fromWhs: string;
//   toWhs: string;
//   seriesName: string;
//   supplierCode: string;
//   supplierName: string;
//   grNo: string;
// };

// export type GoodsReceiptFindHeader = {
//   docEntry: string;
//   docNum: string;
//   docDate: string;
//   taxDate: string;
//   cardCode: string;
//   cardName: string;
//   fromWarehouse: string;
//   toWarehouse: string;
//   grNo: string;
//   comments: string;
//   reference: string;
//   seriesName: string;
// };

// export type GoodsReceiptFindItem = {
//   lineId: string;
//   whsCode: string;
//   itemCode: string;
//   description: string;
//   inStock: string;
//   price: string;
//   quantity: string;
//   branchStock: string;
//   baseKey: string;
//   baseLine: string;
//   serialNo: string;
// };

// export type GoodsReceiptFindResponse = {
//   header: GoodsReceiptFindHeader | null;
//   items: GoodsReceiptFindItem[];
//   status: string;
//   message: string;
// };

// function readField(record: Record<string, unknown>, ...keys: string[]): string {
//   for (const key of keys) {
//     const value = record[key];
//     if (value !== null && value !== undefined) {
//       return String(value);
//     }
//   }
//   return "";
// }

// function readNumericField(
//   record: Record<string, unknown>,
//   fallback: number,
//   ...keys: string[]
// ): number {
//   const raw = readField(record, ...keys).trim();
//   if (!raw) {
//     return fallback;
//   }
//   const parsed = Number(raw);
//   return Number.isFinite(parsed) ? parsed : fallback;
// }

// export async function fillGoodsReceiptWarehouse(
//   userId: string
// ): Promise<GoodsReceiptWarehouse[]> {
//   const params = new URLSearchParams({ userId });
//   const response = await fetch(`${API_ROUTES.GoodsReceipt.Whs}?${params}`, {
//     method: "GET",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     cache: "no-store",
//   });

//   if (!response.ok) {
//     throw new Error("Failed to load Goods Receipt warehouses.");
//   }

//   const raw = await response.json();
//   const list = Array.isArray(raw)
//     ? raw
//     : Array.isArray(raw?.data)
//       ? raw.data
//       : [];

//   return (list as Array<Record<string, unknown>>)
//     .map((item) => ({
//       whsCode: readField(
//         item,
//         "whsCode",
//         "WhsCode",
//         "warehouseCode",
//         "WarehouseCode"
//       ).trim(),
//     }))
//     .filter((item) => item.whsCode !== "");
// }

// export async function searchGoodsReceiptSupplierByName(
//   cardCode: string,
//   cardName: string
// ): Promise<GoodsReceiptSupplier[]> {
//   const params = new URLSearchParams({ cardCode, cardName });
//   const response = await fetch(
//     `${API_ROUTES.apiBaseUrl}/api/StockTransfer/SearchStockSupplierByName?${params}`,
//     {
//       method: "GET",
//       headers: {
//         Accept: "application/json",
//         "Content-Type": "application/json",
//         "ngrok-skip-browser-warning": "true",
//       },
//     }
//   );

//   if (!response.ok) {
//     throw new Error("Failed to search suppliers by name.");
//   }

//   return response.json();
// }

// export async function searchGoodsReceiptSupplierByCode(
//   cardCode: string,
//   cardName: string
// ): Promise<GoodsReceiptSupplier[]> {
//   const params = new URLSearchParams({ cardCode, cardName });
//   const response = await fetch(
//     `${API_ROUTES.apiBaseUrl}/api/StockTransfer/SearchStockSupplierByCode?${params}`,
//     {
//       method: "GET",
//       headers: {
//         Accept: "application/json",
//         "Content-Type": "application/json",
//         "ngrok-skip-browser-warning": "true",
//       },
//     }
//   );

//   if (!response.ok) {
//     throw new Error("Failed to search suppliers by code.");
//   }

//   return response.json();
// }

// export async function searchGoodsReceiptItem(
//   searchText: string,
//   searchType: string
// ): Promise<GoodsReceiptItem[]> {
//   const response = await fetch(API_ROUTES.GoodsReceipt.itemSearch, {
//     method: "POST",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     body: JSON.stringify({
//       SearchText: searchText,
//       SearchType: searchType,
//     }),
//   });

//   if (!response.ok) {
//     throw new Error(`Failed to search items. Status: ${response.status}`);
//   }

//   const raw = await response.json();
//   const list = Array.isArray(raw)
//     ? raw
//     : Array.isArray(raw?.data)
//       ? raw.data
//       : [];

//   return (list as Array<Record<string, unknown>>)
//     .map((item) => ({
//       code: readField(item, "code", "Code", "itemCode", "ItemCode"),
//       desc: readField(
//         item,
//         "desc",
//         "Desc",
//         "description",
//         "Description",
//         "itemName",
//         "ItemName"
//       ),
//     }))
//     .filter((item) => item.code !== "" || item.desc !== "");
// }

// export async function fillGoodsReceiptItemDetails(
//   itemCode: string,
//   userId: string,
//   branch: string
// ): Promise<GoodsReceiptItemDetails[]> {
//   const params = new URLSearchParams({
//     ItemCode: itemCode,
//     UserId: userId,
//     Branch: branch,
//   });

//   const response = await fetch(
//     `${API_ROUTES.GoodsReceipt.itemDetails}?${params.toString()}`,
//     {
//       method: "GET",
//       headers: {
//         Accept: "application/json",
//         "Content-Type": "application/json",
//         "ngrok-skip-browser-warning": "true",
//       },
//       cache: "no-store",
//     }
//   );

//   const responseText = await response.text();
//   let parsed: unknown = [];

//   if (responseText.trim()) {
//     try {
//       parsed = JSON.parse(responseText);
//     } catch {
//       parsed = { message: responseText.trim() };
//     }
//   }

//   if (!response.ok) {
//     const errorRecord =
//       parsed && typeof parsed === "object" && !Array.isArray(parsed)
//         ? (parsed as Record<string, unknown>)
//         : {};
//     throw new Error(
//       readField(errorRecord, "Message", "message", "error", "Error") ||
//         `Failed to load item details (HTTP ${response.status}).`
//     );
//   }

//   const rows: Array<Record<string, unknown>> = Array.isArray(parsed)
//     ? parsed
//     : parsed &&
//         typeof parsed === "object" &&
//         Array.isArray((parsed as { data?: unknown }).data)
//       ? ((parsed as { data: Array<Record<string, unknown>> }).data ?? [])
//       : [];

//   return rows.map((row) => ({
//     Product: readField(row, "Product", "product", "ItemCode", "itemCode"),
//     Description: readField(
//       row,
//       "Description",
//       "description",
//       "ItemName",
//       "itemName"
//     ),
//     InStock: readNumericField(row, 0, "Instock", "instock", "InStock", "inStock"),
//     Price: readNumericField(
//       row,
//       0,
//       "Price",
//       "price",
//       "UnitPrice",
//       "unitPrice",
//       "UnitCost",
//       "unitCost"
//     ),
//     Quantity: readNumericField(row, 1, "Quantity", "quantity"),
//     BranchStock:
//       readField(row, "BranchStock", "branchStock", "BrnStk", "brnStk") || "0",
//     WhsCode:
//       readField(row, "WhsCode", "whsCode", "WarehouseCode", "warehouseCode") ||
//       "",
//     BaseKey: readField(row, "BaseKey", "baseKey"),
//     BaseLine: readField(row, "BaseLine", "baseLine"),
//   }));
// }

// export async function getGoodsReceiptSeries(
//   DocNum: string,
//   SupplierCode: string,
//   ToWhs: string,
//   FromWhs: string,
//   UserId: string,
//   BaseEntry: string,
//   Grid: GoodsReceiptGridItem[]
// ): Promise<GetGoodsReceiptSeriesResponse> {
//   const response = await fetch(API_ROUTES.GoodsReceipt.batchDetails, {
//     method: "POST",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     body: JSON.stringify({
//       DocNum,
//       SupplierCode,
//       ToWhs,
//       FromWhs,
//       UserId,
//       BaseEntry,
//       Grid,
//     }),
//   });

//   if (!response.ok) {
//     const errorText = await response.text();
//     throw new Error(errorText || "Failed to load serial details.");
//   }

//   return response.json();
// }

// export async function getGoodsReceiptSeries1(
//   itemCode: string,
//   lineNo: string,
//   whsCode: string,
//   binEntry: string,
//   baseLineNo: string,
//   dsDocEntry: string,
//   sDocType: string
// ): Promise<GetGoodsReceiptSeriesDetailResponse> {
//   const response = await fetch(API_ROUTES.GoodsReceipt.batchDetails1, {
//     method: "POST",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     body: JSON.stringify({
//       ItemCode: itemCode,
//       LineNo: lineNo,
//       WhsCode: whsCode,
//       BinEntry: binEntry,
//       BaseLineNo: baseLineNo,
//       DSDocEntry: dsDocEntry,
//       SDocType: sDocType,
//     }),
//   });

//   if (!response.ok) {
//     const errorText = await response.text();
//     throw new Error(errorText || "Failed to load serial details.");
//   }

//   return response.json();
// }

// export async function getGoodsReceiptBatchDetails(
//   request: GoodsReceiptBatchDetailsRequest
// ): Promise<GoodsReceiptBatchPayload[]> {
//   const response = await fetch(API_ROUTES.GoodsReceipt.batchNumbers, {
//     method: "POST",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     body: JSON.stringify(request),
//   });

//   const responseText = await response.text();

//   if (!response.ok) {
//     let errorMessage = "";
//     if (responseText.trim()) {
//       try {
//         const parsedErr = JSON.parse(responseText) as Record<string, unknown>;
//         errorMessage = readField(parsedErr, "message", "Message", "error", "Error");
//       } catch {
//         errorMessage = responseText.trim();
//       }
//     }
//     throw new Error(
//       errorMessage || `Failed to load batch details (HTTP ${response.status}).`
//     );
//   }

//   if (!responseText.trim()) {
//     return [];
//   }

//   const result = JSON.parse(responseText) as
//     | GoodsReceiptBatchPayload[]
//     | {
//         status?: boolean;
//         success?: boolean;
//         message?: string;
//         data?: Array<Record<string, unknown>>;
//       };

//   if (
//     !Array.isArray(result) &&
//     (result?.status === false || result?.success === false)
//   ) {
//     throw new Error(result.message || "Failed to load batch details.");
//   }

//   const rows = Array.isArray(result) ? result : (result?.data ?? []);

//   return rows
//     .map((row) => {
//       const record = row as Record<string, unknown>;
//       const batchNumber = readField(
//         record,
//         "BatchNumber",
//         "batchNumber",
//         "DistNumber",
//         "distNumber"
//       ).trim();
//       const quantity = Number(record.Quantity ?? record.quantity ?? 0);
//       return {
//         BatchNumber: batchNumber,
//         Quantity: Number.isFinite(quantity) ? quantity : 0,
//       };
//     })
//     .filter((batch) => batch.BatchNumber !== "" && batch.Quantity > 0);
// }

// export async function findGoodsReceiptPopup(
//   docNo: string,
//   userId: string,
//   custCode = "",
//   custName = ""
// ): Promise<GoodsReceiptFindPopupItem[]> {
//   const trimmedDocNo = docNo.trim();
//   const trimmedCustCode = custCode.trim();
//   const trimmedCustName = custName.trim();

//   const params = new URLSearchParams({
//     userid: userId,
//     custCode: trimmedCustCode || "null",
//     custName: trimmedCustName || "null",
//     docno: trimmedDocNo || "null",
//   });

//   const response = await fetch(
//     `${API_ROUTES.GoodsReceipt.findPopup}?${params.toString()}`,
//     {
//       method: "GET",
//       headers: {
//         Accept: "application/json",
//         "ngrok-skip-browser-warning": "true",
//       },
//       cache: "no-store",
//     }
//   );

//   const responseText = await response.text();

//   if (!response.ok) {
//     throw new Error(
//       responseText.trim() ||
//         `Failed to load goods receipt list (HTTP ${response.status}).`
//     );
//   }

//   const raw = responseText.trim() ? JSON.parse(responseText) : [];
//   const list = Array.isArray(raw)
//     ? raw
//     : Array.isArray(raw?.data)
//       ? raw.data
//       : [];

//   return (list as Array<Record<string, unknown>>).map((row) => ({
//     docEntry: readField(row, "docEntry", "DocEntry"),
//     docNum: readField(row, "docNum", "DocNum"),
//     docDate: readField(row, "docDate", "DocDate", "u_DocDt", "U_DocDt"),
//     fromWhs: readField(row, "fromWhs", "FromWhs", "whsCode", "WhsCode"),
//     toWhs: readField(row, "toWhs", "ToWhs"),
//     seriesName: readField(row, "seriesName", "SeriesName"),
//     supplierCode: readField(
//       row,
//       "supplierCode",
//       "SupplierCode",
//       "vendorCode",
//       "VendorCode",
//       "cardCode",
//       "CardCode"
//     ),
//     supplierName: readField(
//       row,
//       "supplierName",
//       "SupplierName",
//       "vendorName",
//       "VendorName",
//       "cardName",
//       "CardName"
//     ),
//     grNo: readField(row, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
//   }));
// }

// export async function getFindGoodsReceiptResponse(
//   docEntry: string
// ): Promise<GoodsReceiptFindResponse> {
//   const params = new URLSearchParams({
//     docEntry: docEntry.trim(),
//   });

//   const response = await fetch(
//     `${API_ROUTES.GoodsReceipt.findResponse}?${params.toString()}`,
//     {
//       method: "GET",
//       headers: {
//         Accept: "application/json",
//         "ngrok-skip-browser-warning": "true",
//       },
//       cache: "no-store",
//     }
//   );

//   const responseText = await response.text();

//   if (!response.ok) {
//     throw new Error(
//       responseText.trim() ||
//         `Failed to fetch goods receipt details (HTTP ${response.status}).`
//     );
//   }

//   const raw = (responseText.trim() ? JSON.parse(responseText) : {}) as Record<
//     string,
//     unknown
//   >;

//   const rawHeader = (raw.header ?? raw.Header ?? null) as Record<
//     string,
//     unknown
//   > | null;
//   const rawItems = (raw.items ?? raw.Items ?? raw.data ?? []) as Array<
//     Record<string, unknown>
//   >;

//   const header: GoodsReceiptFindHeader | null = rawHeader
//     ? {
//         docEntry: readField(rawHeader, "docEntry", "DocEntry"),
//         docNum: readField(rawHeader, "docNum", "DocNum"),
//         docDate: readField(rawHeader, "docDate", "DocDate"),
//         taxDate: readField(
//           rawHeader,
//           "dueDate",
//           "DueDate",
//           "taxDate",
//           "TaxDate"
//         ),
//         cardCode: readField(
//           rawHeader,
//           "vendorCode",
//           "VendorCode",
//           "cardCode",
//           "CardCode",
//           "supplierCode",
//           "SupplierCode"
//         ),
//         cardName: readField(
//           rawHeader,
//           "vendorName",
//           "VendorName",
//           "cardName",
//           "CardName",
//           "supplierName",
//           "SupplierName"
//         ),
//         fromWarehouse: readField(
//           rawHeader,
//           "fromWarehouse",
//           "FromWarehouse",
//           "whsCode",
//           "WhsCode"
//         ),
//         toWarehouse: readField(rawHeader, "toWarehouse", "ToWarehouse"),
//         grNo: readField(rawHeader, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
//         comments: readField(rawHeader, "comments", "Comments", "remarks", "Remarks"),
//         reference: readField(
//           rawHeader,
//           "reference",
//           "Reference",
//           "refNo",
//           "RefNo",
//           "u_RefNo",
//           "U_RefNo"
//         ),
//         seriesName: readField(rawHeader, "seriesName", "SeriesName"),
//       }
//     : null;

//   const items: GoodsReceiptFindItem[] = Array.isArray(rawItems)
//     ? rawItems.map((item) => ({
//         lineId: readField(item, "lineID", "LineID", "lineId", "LineId"),
//         whsCode: readField(
//           item,
//           "whsCode",
//           "WhsCode",
//           "warehouseCode",
//           "WarehouseCode"
//         ),
//         itemCode: readField(item, "product", "Product", "itemCode", "ItemCode"),
//         description: readField(
//           item,
//           "description",
//           "Description",
//           "itemName",
//           "ItemName"
//         ),
//         inStock:
//           readField(item, "instock", "Instock", "inStock", "InStock") || "0",
//         price:
//           readField(
//             item,
//             "price",
//             "Price",
//             "unitPrice",
//             "UnitPrice",
//             "unitCost",
//             "UnitCost"
//           ) || "0",
//         quantity: readField(item, "quantity", "Quantity") || "0",
//         branchStock:
//           readField(
//             item,
//             "branchStock",
//             "BranchStock",
//             "brnStk",
//             "BrnStk"
//           ) || "0",
//         baseKey: readField(item, "baseKey", "BaseKey"),
//         baseLine: readField(item, "baseLine", "BaseLine"),
//         serialNo: readField(
//           item,
//           "serialNo",
//           "SerialNo",
//           "u_SerialNo",
//           "U_SerialNo"
//         ),
//       }))
//     : [];

//   return {
//     header,
//     items,
//     status: readField(raw, "status", "Status"),
//     message: readField(raw, "message", "Message"),
//   };
// }

// export async function saveGoodsReceipt(
//   payload: GoodsReceiptSavePayload
// ): Promise<GoodsReceiptSaveResponse> {
//   const response = await fetch(API_ROUTES.GoodsReceipt.save, {
//     method: "POST",
//     headers: {
//       Accept: "application/json",
//       "Content-Type": "application/json",
//       "ngrok-skip-browser-warning": "true",
//     },
//     body: JSON.stringify(payload),
//   });

//   const responseText = await response.text();
//   let result: Record<string, unknown> = {};

//   if (responseText.trim()) {
//     try {
//       result = JSON.parse(responseText) as Record<string, unknown>;
//     } catch {
//       result = { message: responseText.trim() };
//     }
//   }

//   if (!response.ok) {
//     throw new Error(
//       readField(result, "message", "Message", "error", "Error") ||
//         `Failed to save goods receipt (HTTP ${response.status}).`
//     );
//   }

//   const rawSuccess = result.success ?? result.Success ?? result.status ?? result.Status;
//   const success =
//     typeof rawSuccess === "boolean"
//       ? rawSuccess
//       : String(rawSuccess ?? "").toLowerCase() !== "false";

//   return {
//     success,
//     docEntry: readField(result, "docEntry", "DocEntry"),
//     docNum: readField(result, "docNum", "DocNum"),
//     message:
//       readField(result, "message", "Message") ||
//       (success
//         ? "Goods Receipt saved successfully."
//         : "Failed to save Goods Receipt."),
//   };
// }

// export function formatApiDateForInput(
//   raw: string | undefined | null,
//   fallbackDate: string
// ): string {
//   const value = String(raw ?? "").trim();
//   if (!value) {
//     return fallbackDate;
//   }

//   if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
//     return value.slice(0, 10);
//   }

//   const ddmmyyyy = value.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
//   if (ddmmyyyy) {
//     return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
//   }

//   const parsed = new Date(value);
//   if (!Number.isNaN(parsed.getTime())) {
//     return parsed.toISOString().slice(0, 10);
//   }

//   return fallbackDate;
// }
// import { API_ROUTES } from "@/constants/api-routes";

// export type GoodsReceiptSupplier = {
//   supplierCode: string;
//   supplierName: string;
// };

// export type GoodsReceiptWarehouse = {
//   whsCode: string;
// };

// export type GoodsReceiptItem = {
//   code: string;
//   desc: string;
// };

// export type GoodsReceiptItemDetails = {
//   Product: string;
//   Description: string;
//   InStock: number;
//   Price: number;
//   Quantity: number;
//   BranchStock: string;
//   WhsCode: string;
//   BaseKey: string;
//   BaseLine: string;
// };

// export type GoodsReceiptGridItem = {
//   LineId: number;
//   BaseEntry: number | null;
//   ItemCode: string;
//   Quantity: number;
//   WhsCode: string;
//   BaseLine: number | null;
// };

// export type GetGoodsReceiptSeriesItem = {
//   RowNo: number;
//   LineNo: string;
//   ItemCode: string;
//   ItemName: string;
//   WhsCode: string;
//   Quantity: string;
//   TotalQuantity: string;
//   ManageMethod: number;
//   BaseLineNo: string;
//   DSDocEntry: string;
//   BinEntry?: string;
// };

// export type GetGoodsReceiptSeriesResponse = {
//   baseEntry: string;
//   branchCode: string;
//   data: GetGoodsReceiptSeriesItem[];
//   message: string;
//   mode: string;
//   status: boolean;
// };

// export type GetGoodsReceiptSeriesDetailItem = {
//   Select: string;
//   SysNumber: number | string;
//   DistNumber: string;
//   BinEntry: number | string;
//   Quantity: number | string;
//   ItemCode: string;
//   WhsCode: string;
//   LineNo: number;
//   ManageBy: string;
//   InDate: string;
// };

// export type GetGoodsReceiptSeriesDetailResponse = {
//   status: boolean;
//   message: string;
//   data: GetGoodsReceiptSeriesDetailItem[];
// };

// export type GoodsReceiptBatchPayload = {
//   BatchNumber: string;
//   Quantity: number;
// };

// export type GoodsReceiptBatchDetailsRequest = {
//   ItemCode: string;
//   PostingDate: string;
//   LineId: string;
//   Quantity: number;
// };

// export type GoodsReceiptSerialNumberPayload = {
//   InternalSerialNumber: string;
//   ManufacturerSerialNumber: string;
//   Quantity: string;
// };

// export type GoodsReceiptLinePayload = {
//   ItemCode: string;
//   Quantity: string;
//   UnitPrice: string;
//   InStock: string;
//   WarehouseCode: string | null;
//   BatchNumbers: GoodsReceiptBatchPayload[];
//   SerialNumbers: GoodsReceiptSerialNumberPayload[];
// };

// export type GoodsReceiptSavePayload = {
//   DocDate: string | null;
//   U_Vendor: string | null;
//   U_VenName: string | null;
//   TaxDate: string;
//   GRNO: string;
//   Refered: string;
//   Comments: string;
//   userId: string | null;
//   userName: string | null;
//   password: string | null;
//   GoodsReceiptLines: GoodsReceiptLinePayload[];
// };

// export type GoodsReceiptSaveResponse = {
//   success: boolean;
//   docEntry: string;
//   docNum: string;
//   message: string;
// };

// export type GoodsReceiptFindPopupItem = {
//   docEntry: string;
//   docNum: string;
//   docDate: string;
//   fromWhs: string;
//   toWhs: string;
//   seriesName: string;
//   supplierCode: string;
//   supplierName: string;
//   grNo: string;
// };

// export type GoodsReceiptFindHeader = {
//   docEntry: string;
//   docNum: string;
//   docDate: string;
//   taxDate: string;
//   cardCode: string;
//   cardName: string;
//   fromWarehouse: string;
//   toWarehouse: string;
//   grNo: string;
//   comments: string;
//   reference: string;
//   seriesName: string;
// };

// export type GoodsReceiptFindItem = {
//   lineId: string;
//   whsCode: string;
//   itemCode: string;
//   description: string;
//   inStock: string;
//   price: string;
//   quantity: string;
//   branchStock: string;
//   baseKey: string;
//   baseLine: string;
//   serialNo: string;
// };

// export type GoodsReceiptFindResponse = {
//   header: GoodsReceiptFindHeader | null;
//   items: GoodsReceiptFindItem[];
//   status: string;
//   message: string;
// };

// type ApiRecord = Record<string, unknown>;

// const JSON_HEADERS = {
//   Accept: "application/json",
//   "Content-Type": "application/json",
//   "ngrok-skip-browser-warning": "true",
// };

// function readString(record: ApiRecord, ...keys: string[]): string {
//   for (const key of keys) {
//     const value = record[key];
//     if (value !== null && value !== undefined) {
//       return String(value).trim();
//     }
//   }
//   return "";
// }

// function readNumber(record: ApiRecord, fallback: number, ...keys: string[]): number {
//   const raw = readString(record, ...keys);
//   const parsed = Number(raw);
//   return raw && Number.isFinite(parsed) ? parsed : fallback;
// }

// function asRecord(value: unknown): ApiRecord {
//   return value && typeof value === "object" && !Array.isArray(value)
//     ? (value as ApiRecord)
//     : {};
// }

// function unwrapList(raw: unknown): ApiRecord[] {
//   if (Array.isArray(raw)) return raw as ApiRecord[];
//   const payload = asRecord(raw);
//   const list = payload.Data ?? payload.data;
//   return Array.isArray(list) ? (list as ApiRecord[]) : [];
// }

// /** Reads the body as text first, so HTML or plain-text errors don't crash JSON parsing. */
// async function send(url: string, init: RequestInit = {}) {
//   const response = await fetch(url, {
//     headers: JSON_HEADERS,
//     cache: "no-store",
//     ...init,
//   });
//   const text = (await response.text()).trim();
//   let body: unknown = null;
//   let invalid = false;
//   if (text) {
//     try {
//       body = JSON.parse(text);
//     } catch {
//       body = { message: text };
//       invalid = true;
//     }
//   }
//   return { response, body, invalid };
// }

// function errorMessage(body: unknown, errorLabel: string, status: number): string {
//   return (
//     readString(asRecord(body), "Message", "message", "Error", "error") ||
//     `${errorLabel} (${status}).`
//   );
// }

// async function requestJson(
//   url: string,
//   errorLabel: string,
//   init?: RequestInit
// ): Promise<unknown> {
//   const { response, body, invalid } = await send(url, init);
//   if (!response.ok || invalid) {
//     throw new Error(errorMessage(body, errorLabel, response.status));
//   }
//   return body;
// }

// /** For lookups: 404 means no rows, and Status: false is an error. */
// async function requestList(
//   url: string,
//   errorLabel: string,
//   init?: RequestInit
// ): Promise<ApiRecord[]> {
//   const { response, body, invalid } = await send(url, init);
//   if (response.status === 404) return [];
//   const payload = asRecord(body);
//   if (!response.ok || invalid || payload.Status === false || payload.status === false) {
//     throw new Error(errorMessage(body, errorLabel, response.status));
//   }
//   return unwrapList(body);
// }

// export async function fillGoodsReceiptWarehouse(
//   userId: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptWarehouse[]> {
//   const params = new URLSearchParams({ userId });
//   const list = await requestList(
//     `${API_ROUTES.GoodsReceipt.Whs}?${params}`,
//     "Failed to load Goods Receipt warehouses",
//     { signal }
//   );

//   const codes = list
//     .map((item) =>
//       readString(item, "whsCode", "WhsCode", "warehouseCode", "WarehouseCode")
//     )
//     .filter(Boolean);

//   return [...new Set(codes)].map((whsCode) => ({ whsCode }));
// }

// async function searchSupplier(
//   endpoint: "SearchStockSupplierByName" | "SearchStockSupplierByCode",
//   cardCode: string,
//   cardName: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptSupplier[]> {
//   const code = cardCode.trim();
//   const name = cardName.trim();
//   if (code.length <= 1 && name.length <= 1) return [];

//   const params = new URLSearchParams({ cardCode: code, cardName: name });
//   const list = await requestList(
//     `${API_ROUTES.apiBaseUrl}/api/StockTransfer/${endpoint}?${params}`,
//     "Failed to search suppliers",
//     { signal }
//   );

//   return list
//     .map((item) => ({
//       supplierCode: readString(item, "supplierCode", "SupplierCode", "cardCode", "CardCode"),
//       supplierName: readString(item, "supplierName", "SupplierName", "cardName", "CardName"),
//     }))
//     .filter((item) => item.supplierCode || item.supplierName);
// }

// export function searchGoodsReceiptSupplierByName(
//   cardCode: string,
//   cardName: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptSupplier[]> {
//   return searchSupplier("SearchStockSupplierByName", cardCode, cardName, signal);
// }

// export function searchGoodsReceiptSupplierByCode(
//   cardCode: string,
//   cardName: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptSupplier[]> {
//   return searchSupplier("SearchStockSupplierByCode", cardCode, cardName, signal);
// }

// export async function searchGoodsReceiptItem(
//   searchText: string,
//   searchType: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptItem[]> {
//   const list = await requestList(
//     API_ROUTES.GoodsReceipt.itemSearch,
//     "Failed to search items",
//     {
//       method: "POST",
//       body: JSON.stringify({ SearchText: searchText, SearchType: searchType }),
//       signal,
//     }
//   );

//   return list
//     .map((item) => ({
//       code: readString(item, "code", "Code", "itemCode", "ItemCode"),
//       desc: readString(
//         item,
//         "desc",
//         "Desc",
//         "description",
//         "Description",
//         "itemName",
//         "ItemName"
//       ),
//     }))
//     .filter((item) => item.code || item.desc);
// }

// export async function fillGoodsReceiptItemDetails(
//   itemCode: string,
//   userId: string,
//   branch: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptItemDetails[]> {
//   const params = new URLSearchParams({
//     ItemCode: itemCode.trim(),
//     UserId: userId,
//     Branch: branch,
//   });
//   const list = await requestList(
//     `${API_ROUTES.GoodsReceipt.itemDetails}?${params}`,
//     "Failed to load item details",
//     { signal }
//   );

//   return list.map((row) => ({
//     Product: readString(row, "Product", "product", "ItemCode", "itemCode"),
//     Description: readString(row, "Description", "description", "ItemName", "itemName"),
//     InStock: readNumber(row, 0, "Instock", "instock", "InStock", "inStock"),
//     Price: readNumber(row, 0, "Price", "price", "UnitPrice", "unitPrice", "UnitCost", "unitCost"),
//     Quantity: readNumber(row, 1, "Quantity", "quantity"),
//     BranchStock: readString(row, "BranchStock", "branchStock", "BrnStk", "brnStk") || "0",
//     WhsCode: readString(row, "WhsCode", "whsCode", "WarehouseCode", "warehouseCode"),
//     BaseKey: readString(row, "BaseKey", "baseKey"),
//     BaseLine: readString(row, "BaseLine", "baseLine"),
//   }));
// }

// export async function getGoodsReceiptSeries(
//   DocNum: string,
//   SupplierCode: string,
//   ToWhs: string,
//   FromWhs: string,
//   UserId: string,
//   BaseEntry: string,
//   Grid: GoodsReceiptGridItem[]
// ): Promise<GetGoodsReceiptSeriesResponse> {
//   const body = await requestJson(
//     API_ROUTES.GoodsReceipt.batchDetails,
//     "Failed to load serial details",
//     {
//       method: "POST",
//       body: JSON.stringify({ DocNum, SupplierCode, ToWhs, FromWhs, UserId, BaseEntry, Grid }),
//     }
//   );
//   if (!body) throw new Error("Serial details response was empty.");
//   return body as GetGoodsReceiptSeriesResponse;
// }

// export async function getGoodsReceiptSeries1(
//   itemCode: string,
//   lineNo: string,
//   whsCode: string,
//   binEntry: string,
//   baseLineNo: string,
//   dsDocEntry: string,
//   sDocType: string
// ): Promise<GetGoodsReceiptSeriesDetailResponse> {
//   const body = await requestJson(
//     API_ROUTES.GoodsReceipt.batchDetails1,
//     "Failed to load serial details",
//     {
//       method: "POST",
//       body: JSON.stringify({
//         ItemCode: itemCode,
//         LineNo: lineNo,
//         WhsCode: whsCode,
//         BinEntry: binEntry,
//         BaseLineNo: baseLineNo,
//         DSDocEntry: dsDocEntry,
//         SDocType: sDocType,
//       }),
//     }
//   );
//   if (!body) throw new Error("Serial details response was empty.");
//   return body as GetGoodsReceiptSeriesDetailResponse;
// }

// export async function getGoodsReceiptBatchDetails(
//   request: GoodsReceiptBatchDetailsRequest
// ): Promise<GoodsReceiptBatchPayload[]> {
//   const body = await requestJson(
//     API_ROUTES.GoodsReceipt.batchNumbers,
//     "Failed to load batch details",
//     { method: "POST", body: JSON.stringify(request) }
//   );

//   const payload = asRecord(body);
//   if (payload.status === false || payload.success === false) {
//     throw new Error(readString(payload, "message") || "Failed to load batch details.");
//   }

//   return unwrapList(body)
//     .map((row) => ({
//       BatchNumber: readString(row, "BatchNumber", "batchNumber", "DistNumber", "distNumber"),
//       Quantity: readNumber(row, 0, "Quantity", "quantity"),
//     }))
//     .filter((batch) => batch.BatchNumber && batch.Quantity > 0);
// }

// export async function findGoodsReceiptPopup(
//   docNo: string,
//   userId: string,
//   custCode = "",
//   custName = "",
//   signal?: AbortSignal
// ): Promise<GoodsReceiptFindPopupItem[]> {
//   const params = new URLSearchParams({
//     userid: userId,
//     custCode: custCode.trim() || "null",
//     custName: custName.trim() || "null",
//     docno: docNo.trim() || "null",
//   });
//   const list = await requestList(
//     `${API_ROUTES.GoodsReceipt.findPopup}?${params}`,
//     "Failed to load goods receipt list",
//     { signal }
//   );

//   return list.map((row) => ({
//     docEntry: readString(row, "docEntry", "DocEntry"),
//     docNum: readString(row, "docNum", "DocNum"),
//     docDate: readString(row, "docDate", "DocDate", "u_DocDt", "U_DocDt"),
//     fromWhs: readString(row, "fromWhs", "FromWhs", "whsCode", "WhsCode"),
//     toWhs: readString(row, "toWhs", "ToWhs"),
//     seriesName: readString(row, "seriesName", "SeriesName"),
//     supplierCode: readString(
//       row,
//       "supplierCode",
//       "SupplierCode",
//       "vendorCode",
//       "VendorCode",
//       "cardCode",
//       "CardCode"
//     ),
//     supplierName: readString(
//       row,
//       "supplierName",
//       "SupplierName",
//       "vendorName",
//       "VendorName",
//       "cardName",
//       "CardName"
//     ),
//     grNo: readString(row, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
//   }));
// }

// function mapFindHeader(row: ApiRecord): GoodsReceiptFindHeader {
//   return {
//     docEntry: readString(row, "docEntry", "DocEntry"),
//     docNum: readString(row, "docNum", "DocNum"),
//     docDate: readString(row, "docDate", "DocDate"),
//     taxDate: readString(row, "dueDate", "DueDate", "taxDate", "TaxDate"),
//     cardCode: readString(
//       row,
//       "vendorCode",
//       "VendorCode",
//       "cardCode",
//       "CardCode",
//       "supplierCode",
//       "SupplierCode"
//     ),
//     cardName: readString(
//       row,
//       "vendorName",
//       "VendorName",
//       "cardName",
//       "CardName",
//       "supplierName",
//       "SupplierName"
//     ),
//     fromWarehouse: readString(row, "fromWarehouse", "FromWarehouse", "whsCode", "WhsCode"),
//     toWarehouse: readString(row, "toWarehouse", "ToWarehouse"),
//     grNo: readString(row, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
//     comments: readString(row, "comments", "Comments", "remarks", "Remarks"),
//     reference: readString(row, "reference", "Reference", "refNo", "RefNo", "u_RefNo", "U_RefNo"),
//     seriesName: readString(row, "seriesName", "SeriesName"),
//   };
// }

// function mapFindItem(row: ApiRecord): GoodsReceiptFindItem {
//   return {
//     lineId: readString(row, "lineID", "LineID", "lineId", "LineId"),
//     whsCode: readString(row, "whsCode", "WhsCode", "warehouseCode", "WarehouseCode"),
//     itemCode: readString(row, "product", "Product", "itemCode", "ItemCode"),
//     description: readString(row, "description", "Description", "itemName", "ItemName"),
//     inStock: readString(row, "instock", "Instock", "inStock", "InStock") || "0",
//     price:
//       readString(row, "price", "Price", "unitPrice", "UnitPrice", "unitCost", "UnitCost") || "0",
//     quantity: readString(row, "quantity", "Quantity") || "0",
//     branchStock: readString(row, "branchStock", "BranchStock", "brnStk", "BrnStk") || "0",
//     baseKey: readString(row, "baseKey", "BaseKey"),
//     baseLine: readString(row, "baseLine", "BaseLine"),
//     serialNo: readString(row, "serialNo", "SerialNo", "u_SerialNo", "U_SerialNo"),
//   };
// }

// export async function getFindGoodsReceiptResponse(
//   docEntry: string,
//   signal?: AbortSignal
// ): Promise<GoodsReceiptFindResponse> {
//   const params = new URLSearchParams({ docEntry: docEntry.trim() });
//   const raw = asRecord(
//     await requestJson(
//       `${API_ROUTES.GoodsReceipt.findResponse}?${params}`,
//       "Failed to fetch goods receipt details",
//       { signal }
//     )
//   );

//   const header = raw.header ?? raw.Header;
//   const items = raw.items ?? raw.Items ?? raw.data;

//   return {
//     header: header ? mapFindHeader(asRecord(header)) : null,
//     items: Array.isArray(items) ? (items as ApiRecord[]).map(mapFindItem) : [],
//     status: readString(raw, "status", "Status"),
//     message: readString(raw, "message", "Message"),
//   };
// }

// export async function saveGoodsReceipt(
//   payload: GoodsReceiptSavePayload
// ): Promise<GoodsReceiptSaveResponse> {
//   const { response, body } = await send(API_ROUTES.GoodsReceipt.save, {
//     method: "POST",
//     body: JSON.stringify(payload),
//   });

//   if (!response.ok) {
//     throw new Error(errorMessage(body, "Failed to save goods receipt", response.status));
//   }

//   const result = asRecord(body);
//   const rawSuccess = result.success ?? result.Success ?? result.status ?? result.Status;
//   const success =
//     typeof rawSuccess === "boolean"
//       ? rawSuccess
//       : String(rawSuccess ?? "").toLowerCase() !== "false";

//   return {
//     success,
//     docEntry: readString(result, "docEntry", "DocEntry"),
//     docNum: readString(result, "docNum", "DocNum"),
//     message:
//       readString(result, "message", "Message") ||
//       (success ? "Goods Receipt saved successfully." : "Failed to save Goods Receipt."),
//   };
// }

// export function formatApiDateForInput(
//   raw: string | undefined | null,
//   fallbackDate: string
// ): string {
//   const value = String(raw ?? "").trim();
//   if (!value) {
//     return fallbackDate;
//   }

//   if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
//     return value.slice(0, 10);
//   }

//   const ddmmyyyy = value.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
//   if (ddmmyyyy) {
//     return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
//   }

//   const parsed = new Date(value);
//   if (!Number.isNaN(parsed.getTime())) {
//     return parsed.toISOString().slice(0, 10);
//   }

//   return fallbackDate;
// }
import { API_ROUTES } from "@/constants/api-routes";

export type GoodsReceiptSupplier = {
  supplierCode: string;
  supplierName: string;
};

export type GoodsReceiptWarehouse = {
  whsCode: string;
};

export type GoodsReceiptItem = {
  code: string;
  desc: string;
};

export type GoodsReceiptItemDetails = {
  Product: string;
  Description: string;
  InStock: number;
  Price: number;
  Quantity: number;
  BranchStock: string;
  WhsCode: string;
  BaseKey: string;
  BaseLine: string;
};

export type GoodsReceiptGridItem = {
  LineId: number;
  BaseEntry: number | null;
  ItemCode: string;
  Quantity: number;
  WhsCode: string;
  BaseLine: number | null;
};

export type GetGoodsReceiptSeriesItem = {
  RowNo: number;
  LineNo: string;
  ItemCode: string;
  ItemName: string;
  WhsCode: string;
  Quantity: string;
  TotalQuantity: string;
  ManageMethod: number;
  BaseLineNo: string;
  DSDocEntry: string;
  BinEntry?: string;
};

export type GetGoodsReceiptSeriesResponse = {
  baseEntry: string;
  branchCode: string;
  data: GetGoodsReceiptSeriesItem[];
  message: string;
  mode: string;
  status: boolean;
};

export type GetGoodsReceiptSeriesDetailItem = {
  Select: string;
  SysNumber: number | string;
  DistNumber: string;
  BinEntry: number | string;
  Quantity: number | string;
  ItemCode: string;
  WhsCode: string;
  LineNo: number;
  ManageBy: string;
  InDate: string;
};

export type GetGoodsReceiptSeriesDetailResponse = {
  status: boolean;
  message: string;
  data: GetGoodsReceiptSeriesDetailItem[];
};

export type GoodsReceiptBatchPayload = {
  BatchNumber: string;
  Quantity: number;
};

export type GoodsReceiptBatchDetailsRequest = {
  ItemCode: string;
  PostingDate: string;
  LineId: string;
  Quantity: number;
};

export type GoodsReceiptSerialNumberPayload = {
  InternalSerialNumber: string;
  ManufacturerSerialNumber: string;
  Quantity: string;
};

export type GoodsReceiptLinePayload = {
  ItemCode: string;
  Quantity: string;
  UnitPrice: string;
  InStock: string;
  WarehouseCode: string | null;
  BatchNumbers: GoodsReceiptBatchPayload[];
  SerialNumbers: GoodsReceiptSerialNumberPayload[];
};

export type GoodsReceiptSavePayload = {
  DocDate: string | null;
  U_Vendor: string | null;
  U_VenName: string | null;
  TaxDate: string;
  GRNO: string;
  Refered: string;
  Comments: string;
  userId: string | null;
  userName: string | null;
  password: string | null;
  GoodsReceiptLines: GoodsReceiptLinePayload[];
};

export type GoodsReceiptSaveResponse = {
  success: boolean;
  docEntry: string;
  docNum: string;
  message: string;
};

export type GoodsReceiptFindPopupItem = {
  docEntry: string;
  docNum: string;
  docDate: string;
  fromWhs: string;
  toWhs: string;
  seriesName: string;
  supplierCode: string;
  supplierName: string;
  grNo: string;
};

export type GoodsReceiptFindHeader = {
  docEntry: string;
  docNum: string;
  docDate: string;
  taxDate: string;
  cardCode: string;
  cardName: string;
  fromWarehouse: string;
  toWarehouse: string;
  grNo: string;
  comments: string;
  reference: string;
  seriesName: string;
};

export type GoodsReceiptFindItem = {
  lineId: string;
  whsCode: string;
  itemCode: string;
  description: string;
  inStock: string;
  price: string;
  quantity: string;
  branchStock: string;
  baseKey: string;
  baseLine: string;
  serialNo: string;
};

export type GoodsReceiptFindResponse = {
  header: GoodsReceiptFindHeader | null;
  items: GoodsReceiptFindItem[];
  status: string;
  message: string;
};

type ApiRecord = Record<string, unknown>;

const JSON_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
  "ngrok-skip-browser-warning": "true",
};

function readString(record: ApiRecord, ...keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (value !== null && value !== undefined) {
      return String(value).trim();
    }
  }
  return "";
}

function readNumber(record: ApiRecord, fallback: number, ...keys: string[]): number {
  const raw = readString(record, ...keys);
  const parsed = Number(raw);
  return raw && Number.isFinite(parsed) ? parsed : fallback;
}

function asRecord(value: unknown): ApiRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as ApiRecord)
    : {};
}

function unwrapList(raw: unknown): ApiRecord[] {
  if (Array.isArray(raw)) return raw as ApiRecord[];
  const payload = asRecord(raw);
  const list = payload.Data ?? payload.data;
  return Array.isArray(list) ? (list as ApiRecord[]) : [];
}

/** Reads the body as text first, so HTML or plain-text errors don't crash JSON parsing. */
async function send(url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    headers: JSON_HEADERS,
    cache: "no-store",
    ...init,
  });
  const text = (await response.text()).trim();
  let body: unknown = null;
  let invalid = false;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text };
      invalid = true;
    }
  }
  return { response, body, invalid };
}

function errorMessage(body: unknown, errorLabel: string, status: number): string {
  return (
    readString(asRecord(body), "Message", "message", "Error", "error") ||
    `${errorLabel} (${status}).`
  );
}

async function requestJson(
  url: string,
  errorLabel: string,
  init?: RequestInit
): Promise<unknown> {
  const { response, body, invalid } = await send(url, init);
  if (!response.ok || invalid) {
    throw new Error(errorMessage(body, errorLabel, response.status));
  }
  return body;
}

/** For lookups: 404 means no rows, and Status: false is an error. */
async function requestList(
  url: string,
  errorLabel: string,
  init?: RequestInit
): Promise<ApiRecord[]> {
  const { response, body, invalid } = await send(url, init);
  if (response.status === 404) return [];
  const payload = asRecord(body);
  if (!response.ok || invalid || payload.Status === false || payload.status === false) {
    throw new Error(errorMessage(body, errorLabel, response.status));
  }
  return unwrapList(body);
}

export async function fillGoodsReceiptWarehouse(
  userId: string,
  signal?: AbortSignal
): Promise<GoodsReceiptWarehouse[]> {
  const params = new URLSearchParams({ userId });
  const list = await requestList(
    `${API_ROUTES.GoodsReceipt.Whs}?${params}`,
    "Failed to load Goods Receipt warehouses",
    { signal }
  );

  const codes = list
    .map((item) =>
      readString(item, "whsCode", "WhsCode", "warehouseCode", "WarehouseCode")
    )
    .filter(Boolean);

  return [...new Set(codes)].map((whsCode) => ({ whsCode }));
}

async function searchSupplier(
  endpoint: "SearchStockSupplierByName" | "SearchStockSupplierByCode",
  cardCode: string,
  cardName: string,
  signal?: AbortSignal
): Promise<GoodsReceiptSupplier[]> {
  const code = cardCode.trim();
  const name = cardName.trim();
  if (code.length <= 1 && name.length <= 1) return [];

  const params = new URLSearchParams({ cardCode: code, cardName: name });
  const list = await requestList(
    `${API_ROUTES.apiBaseUrl}/api/StockTransfer/${endpoint}?${params}`,
    "Failed to search suppliers",
    { signal }
  );

  return list
    .map((item) => ({
      supplierCode: readString(item, "supplierCode", "SupplierCode", "cardCode", "CardCode", "vendorCode", "VendorCode", "custId", "CustId"),
      supplierName: readString(item, "supplierName", "SupplierName", "cardName", "CardName", "vendorName", "VendorName", "custName", "CustName"),
    }))
    .filter((item) => item.supplierCode || item.supplierName);
}

export function searchGoodsReceiptSupplierByName(
  cardCode: string,
  cardName: string,
  signal?: AbortSignal
): Promise<GoodsReceiptSupplier[]> {
  return searchSupplier("SearchStockSupplierByName", cardCode, cardName, signal);
}

export function searchGoodsReceiptSupplierByCode(
  cardCode: string,
  cardName: string,
  signal?: AbortSignal
): Promise<GoodsReceiptSupplier[]> {
  return searchSupplier("SearchStockSupplierByCode", cardCode, cardName, signal);
}

export async function searchGoodsReceiptItem(
  searchText: string,
  searchType: string,
  signal?: AbortSignal
): Promise<GoodsReceiptItem[]> {
  const list = await requestList(
    API_ROUTES.GoodsReceipt.itemSearch,
    "Failed to search items",
    {
      method: "POST",
      body: JSON.stringify({ SearchText: searchText, SearchType: searchType }),
      signal,
    }
  );

  return list
    .map((item) => ({
      code: readString(item, "code", "Code", "itemCode", "ItemCode"),
      desc: readString(
        item,
        "desc",
        "Desc",
        "description",
        "Description",
        "itemName",
        "ItemName"
      ),
    }))
    .filter((item) => item.code || item.desc);
}

export async function fillGoodsReceiptItemDetails(
  itemCode: string,
  userId: string,
  branch: string,
  signal?: AbortSignal
): Promise<GoodsReceiptItemDetails[]> {
  const params = new URLSearchParams({
    ItemCode: itemCode.trim(),
    UserId: userId,
    Branch: branch,
  });
  const list = await requestList(
    `${API_ROUTES.GoodsReceipt.itemDetails}?${params}`,
    "Failed to load item details",
    { signal }
  );

  return list.map((row) => ({
    Product: readString(row, "Product", "product", "ItemCode", "itemCode"),
    Description: readString(row, "Description", "description", "ItemName", "itemName"),
    InStock: readNumber(row, 0, "Instock", "instock", "InStock", "inStock"),
    Price: readNumber(row, 0, "Price", "price", "UnitPrice", "unitPrice", "UnitCost", "unitCost"),
    Quantity: readNumber(row, 1, "Quantity", "quantity"),
    BranchStock: readString(row, "BranchStock", "branchStock", "BrnStk", "brnStk") || "0",
    WhsCode: readString(row, "WhsCode", "whsCode", "WarehouseCode", "warehouseCode"),
    BaseKey: readString(row, "BaseKey", "baseKey"),
    BaseLine: readString(row, "BaseLine", "baseLine"),
  }));
}

export async function getGoodsReceiptSeries(
  DocNum: string,
  SupplierCode: string,
  ToWhs: string,
  FromWhs: string,
  UserId: string,
  BaseEntry: string,
  Grid: GoodsReceiptGridItem[]
): Promise<GetGoodsReceiptSeriesResponse> {
  const body = await requestJson(
    API_ROUTES.GoodsReceipt.batchDetails,
    "Failed to load serial details",
    {
      method: "POST",
      body: JSON.stringify({ DocNum, SupplierCode, ToWhs, FromWhs, UserId, BaseEntry, Grid }),
    }
  );
  if (!body) throw new Error("Serial details response was empty.");
  return body as GetGoodsReceiptSeriesResponse;
}

export async function getGoodsReceiptSeries1(
  itemCode: string,
  lineNo: string,
  whsCode: string,
  binEntry: string,
  baseLineNo: string,
  dsDocEntry: string,
  sDocType: string
): Promise<GetGoodsReceiptSeriesDetailResponse> {
  const body = await requestJson(
    API_ROUTES.GoodsReceipt.batchDetails1,
    "Failed to load serial details",
    {
      method: "POST",
      body: JSON.stringify({
        ItemCode: itemCode,
        LineNo: lineNo,
        WhsCode: whsCode,
        BinEntry: binEntry,
        BaseLineNo: baseLineNo,
        DSDocEntry: dsDocEntry,
        SDocType: sDocType,
      }),
    }
  );
  if (!body) throw new Error("Serial details response was empty.");
  return body as GetGoodsReceiptSeriesDetailResponse;
}

export async function getGoodsReceiptBatchDetails(
  request: GoodsReceiptBatchDetailsRequest
): Promise<GoodsReceiptBatchPayload[]> {
  const body = await requestJson(
    API_ROUTES.GoodsReceipt.batchNumbers,
    "Failed to load batch details",
    { method: "POST", body: JSON.stringify(request) }
  );

  const payload = asRecord(body);
  if (payload.status === false || payload.success === false) {
    throw new Error(readString(payload, "message") || "Failed to load batch details.");
  }

  return unwrapList(body)
    .map((row) => ({
      BatchNumber: readString(row, "BatchNumber", "batchNumber", "DistNumber", "distNumber"),
      Quantity: readNumber(row, 0, "Quantity", "quantity"),
    }))
    .filter((batch) => batch.BatchNumber && batch.Quantity > 0);
}

export async function findGoodsReceiptPopup(
  docNo: string,
  userId: string,
  custCode = "",
  custName = "",
  signal?: AbortSignal
): Promise<GoodsReceiptFindPopupItem[]> {
  const params = new URLSearchParams({
    userid: userId,
    custCode: custCode.trim() || "null",
    custName: custName.trim() || "null",
    docno: docNo.trim() || "null",
  });
  const list = await requestList(
    `${API_ROUTES.GoodsReceipt.findPopup}?${params}`,
    "Failed to load goods receipt list",
    { signal }
  );

  return list.map((row) => ({
    docEntry: readString(row, "docEntry", "DocEntry"),
    docNum: readString(row, "docNum", "DocNum"),
    docDate: readString(row, "docDate", "DocDate", "u_DocDt", "U_DocDt"),
    fromWhs: readString(row, "fromWhs", "FromWhs", "whsCode", "WhsCode"),
    toWhs: readString(row, "toWhs", "ToWhs"),
    seriesName: readString(row, "seriesName", "SeriesName"),
    supplierCode: readString(
      row,
      "supplierCode",
      "SupplierCode",
      "vendorCode",
      "VendorCode",
      "cardCode",
      "CardCode"
    ),
    supplierName: readString(
      row,
      "supplierName",
      "SupplierName",
      "vendorName",
      "VendorName",
      "cardName",
      "CardName"
    ),
    grNo: readString(row, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
  }));
}

function mapFindHeader(row: ApiRecord): GoodsReceiptFindHeader {
  return {
    docEntry: readString(row, "docEntry", "DocEntry"),
    docNum: readString(row, "docNum", "DocNum"),
    docDate: readString(row, "docDate", "DocDate"),
    taxDate: readString(row, "dueDate", "DueDate", "taxDate", "TaxDate"),
    cardCode: readString(
      row,
      "vendorCode",
      "VendorCode",
      "cardCode",
      "CardCode",
      "supplierCode",
      "SupplierCode"
    ),
    cardName: readString(
      row,
      "vendorName",
      "VendorName",
      "cardName",
      "CardName",
      "supplierName",
      "SupplierName"
    ),
    fromWarehouse: readString(row, "fromWarehouse", "FromWarehouse", "whsCode", "WhsCode"),
    toWarehouse: readString(row, "toWarehouse", "ToWarehouse"),
    grNo: readString(row, "grNo", "GRNo", "u_GRNo", "U_GRNo"),
    comments: readString(row, "comments", "Comments", "remarks", "Remarks"),
    reference: readString(row, "reference", "Reference", "refNo", "RefNo", "u_RefNo", "U_RefNo"),
    seriesName: readString(row, "seriesName", "SeriesName"),
  };
}

function mapFindItem(row: ApiRecord): GoodsReceiptFindItem {
  return {
    lineId: readString(row, "lineID", "LineID", "lineId", "LineId"),
    whsCode: readString(row, "whsCode", "WhsCode", "warehouseCode", "WarehouseCode"),
    itemCode: readString(row, "product", "Product", "itemCode", "ItemCode"),
    description: readString(row, "description", "Description", "itemName", "ItemName"),
    inStock: readString(row, "instock", "Instock", "inStock", "InStock") || "0",
    price:
      readString(row, "price", "Price", "unitPrice", "UnitPrice", "unitCost", "UnitCost") || "0",
    quantity: readString(row, "quantity", "Quantity") || "0",
    branchStock: readString(row, "branchStock", "BranchStock", "brnStk", "BrnStk") || "0",
    baseKey: readString(row, "baseKey", "BaseKey"),
    baseLine: readString(row, "baseLine", "BaseLine"),
    serialNo: readString(row, "serialNo", "SerialNo", "u_SerialNo", "U_SerialNo"),
  };
}

export async function getFindGoodsReceiptResponse(
  docEntry: string,
  signal?: AbortSignal
): Promise<GoodsReceiptFindResponse> {
  const params = new URLSearchParams({ docEntry: docEntry.trim() });
  const raw = asRecord(
    await requestJson(
      `${API_ROUTES.GoodsReceipt.findResponse}?${params}`,
      "Failed to fetch goods receipt details",
      { signal }
    )
  );

  const header = raw.header ?? raw.Header;
  const items = raw.items ?? raw.Items ?? raw.data;

  return {
    header: header ? mapFindHeader(asRecord(header)) : null,
    items: Array.isArray(items) ? (items as ApiRecord[]).map(mapFindItem) : [],
    status: readString(raw, "status", "Status"),
    message: readString(raw, "message", "Message"),
  };
}

export async function saveGoodsReceipt(
  payload: GoodsReceiptSavePayload
): Promise<GoodsReceiptSaveResponse> {
  const { response, body } = await send(API_ROUTES.GoodsReceipt.save, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(errorMessage(body, "Failed to save goods receipt", response.status));
  }

  const result = asRecord(body);
  const rawSuccess = result.success ?? result.Success ?? result.status ?? result.Status;
  const success =
    typeof rawSuccess === "boolean"
      ? rawSuccess
      : String(rawSuccess ?? "").toLowerCase() !== "false";

  return {
    success,
    docEntry: readString(result, "docEntry", "DocEntry"),
    docNum: readString(result, "docNum", "DocNum"),
    message:
      readString(result, "message", "Message") ||
      (success ? "Goods Receipt saved successfully." : "Failed to save Goods Receipt."),
  };
}

export function formatApiDateForInput(
  raw: string | undefined | null,
  fallbackDate: string
): string {
  const value = String(raw ?? "").trim();
  if (!value) {
    return fallbackDate;
  }

  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }

  const ddmmyyyy = value.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return fallbackDate;
}
