import { API_ROUTES } from "@/constants/api-routes";

export type GRPOCustomerSearchItem = {
  custId: string;
  custName: string;
  phoneNo: string;
};

export type SearchGRPOCustomerParams = {
  searchText?: string;
  custCode?: string;
  custName?: string;
  mobileNo?: string;
  searchType?: "code" | "name" | "phone";
};

export type GRPOShipToAddress = {
  cardCode: string;
  cardName: string;
  county: string;
  street: string;
  block: string;
  zipCode: string;
  gstinNo: string;
  city: string;
  state: string;
  country: string;
};

function readString(
  record: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = record[key];
    if (value !== null && value !== undefined) {
      return String(value).trim();
    }
  }
  return "";
}

function readNumber(
  record: Record<string, unknown>,
  ...keys: string[]
): number {
  for (const key of keys) {
    const value = record[key];
    if (value === null || value === undefined || value === "") {
      continue;
    }
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return 0;
}

export async function searchGRPOCustomer(
  paramsInput: SearchGRPOCustomerParams | string,
  signal?: AbortSignal
): Promise<GRPOCustomerSearchItem[]> {
  const normalized: SearchGRPOCustomerParams =
    typeof paramsInput === "string"
      ? { searchText: paramsInput }
      : paramsInput;

  const searchText = (normalized.searchText ?? "").trim();
  const custCode = (normalized.custCode ?? "").trim();
  const custName = (normalized.custName ?? "").trim();
  const mobileNo = (normalized.mobileNo ?? "").trim();
  const searchType = normalized.searchType ?? "";

  if (
    searchText.length <= 1 &&
    custCode.length <= 1 &&
    custName.length <= 1 &&
    mobileNo.length <= 1
  ) {
    return [];
  }

  const params = new URLSearchParams();
  if (searchText) params.set("searchText", searchText);
  if (custCode) params.set("custCode", custCode);
  if (custName) params.set("custName", custName);
  if (mobileNo) params.set("mobileNo", mobileNo);
  if (searchType) params.set("searchType", searchType);

  const response = await fetch(
    `${API_ROUTES.GRPO.searchCustomer}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to search GRPO customers (${response.status}).`);
  }

  const raw: unknown = await response.json();
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "object" &&
        raw !== null &&
        "data" in raw &&
        Array.isArray((raw as { data?: unknown }).data)
      ? ((raw as { data: unknown[] }).data ?? [])
      : [];

  return (list as Array<Record<string, unknown>>)
    .map((item) => ({
      custId: readString(item, "custId", "CustId", "cardCode", "CardCode"),
      custName: readString(
        item,
        "custName",
        "CustName",
        "cardName",
        "CardName"
      ),
      phoneNo: readString(item, "phoneNo", "PhoneNo", "county", "County"),
    }))
    .filter((item) => item.custId || item.custName || item.phoneNo);
}

function mapShipToAddressRow(item: Record<string, unknown>): GRPOShipToAddress {
  return {
    cardCode: readString(item, "CardCode", "cardCode"),
    cardName: readString(item, "CardName", "cardName"),
    county: readString(item, "County", "county"),
    street: readString(item, "Street", "street"),
    block: readString(item, "Block", "block"),
    zipCode: readString(item, "ZipCode", "zipCode"),
    gstinNo: readString(item, "GSTinNo", "gsTinNo", "gstinNo"),
    city: readString(item, "City", "city"),
    state: readString(item, "State", "state"),
    country: readString(item, "Country", "country"),
  };
}

export async function fillGRPOShiptoAddress(
  custName: string,
  cusCode: string
): Promise<GRPOShipToAddress[]> {
  const params = new URLSearchParams({
    Custname: custName.trim(),
    CusCode: cusCode.trim(),
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.fillShiptoAddress}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    return [];
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(
      message || `Failed to load supplier details (${response.status}).`
    );
  }

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  return (list as Array<Record<string, unknown>>).map(mapShipToAddressRow);
}

export async function fillGRPOAPShipFrom(
  shipTo: string,
  supplierCode: string
): Promise<GRPOShipToAddress[]> {
  const trimmedShipTo = shipTo.trim();
  const trimmedCode = supplierCode.trim();
  if (!trimmedShipTo || !trimmedCode) {
    return [];
  }

  const params = new URLSearchParams({
    ShipTo: trimmedShipTo,
    SupplierCode: trimmedCode,
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.fillAPShipFrom}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    return [];
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(
      message || `Failed to load Ship From details (${response.status}).`
    );
  }

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  return (list as Array<Record<string, unknown>>).map(mapShipToAddressRow);
}

async function fetchGRPOStringList(
  url: string,
  keys: string[],
  errorLabel: string
): Promise<string[]> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    cache: "no-store",
  });

  if (response.status === 404) {
    return [];
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `${errorLabel} (${response.status}).`);
  }

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  const seen = new Set<string>();
  const values: string[] = [];
  for (const item of list as Array<Record<string, unknown>>) {
    const val = readString(item, ...keys);
    if (val && !seen.has(val)) {
      seen.add(val);
      values.push(val);
    }
  }
  return values;
}

export async function fillGRPOShipFromList(
  userId: number | string,
  vendorCode: string
): Promise<string[]> {
  const params = new URLSearchParams({
    UserId: String(userId),
    VendorCode: vendorCode.trim(),
  });

  return fetchGRPOStringList(
    `${API_ROUTES.GRPO.fillAPShipFromList}?${params.toString()}`,
    ["Address", "address"],
    "Failed to load Ship From addresses"
  );
}

export async function fillGRPOTaxCodes(
  userId: number | string
): Promise<string[]> {
  const params = new URLSearchParams({
    UserId: String(userId),
  });

  return fetchGRPOStringList(
    `${API_ROUTES.GRPO.fillAPTaxCode}?${params.toString()}`,
    ["TaxCode", "taxCode"],
    "Failed to load Tax Codes"
  );
}

/**
 * Fetches Freight TaxCode options from Retail_APFreight_TaxCode (mirrors VB.NET callDGVTaxCode).
 */
export async function fillGRPOFreightTaxCodes(
  userId: number | string
): Promise<string[]> {
  const params = new URLSearchParams({
    UserId: String(userId),
  });

  return fetchGRPOStringList(
    `${API_ROUTES.GRPO.fillAPFreightTaxCode}?${params.toString()}`,
    ["TaxCode", "taxCode"],
    "Failed to load Freight Tax Codes"
  );
}

export async function fillGRPOWarehouses(
  docType: string,
  userId: number | string
): Promise<string[]> {
  const params = new URLSearchParams({
    DocType: docType.trim(),
    UserId: String(userId),
  });

  return fetchGRPOStringList(
    `${API_ROUTES.GRPO.fillAPWarehouse}?${params.toString()}`,
    ["WhsCode", "whsCode"],
    "Failed to load Warehouses"
  );
}

export type GRPOStockItem = {
  code: string;
  desc: string;
};

/**
 * Searches purchase items or barcodes for GRPO item selection.
 */
export async function searchGRPOStockItems(
  searchText: string,
  searchType: string = "Item",
  signal?: AbortSignal
): Promise<GRPOStockItem[]> {
  const trimmedText = searchText.trim();
  if (trimmedText.length <= 1) {
    return [];
  }

  const response = await fetch(API_ROUTES.GRPO.searchStockItems, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify({
      SearchText: trimmedText,
      SearchType: searchType.trim() || "Item",
    }),
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to search stock items (${response.status}).`);
  }

  const raw: unknown = await response.json();
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const items: GRPOStockItem[] = [];

  for (const entry of raw as Array<Record<string, unknown>>) {
    const code = readString(entry, "Code", "code");
    const desc = readString(entry, "Desc", "desc");
    if (!code || seen.has(code)) {
      continue;
    }
    seen.add(code);
    items.push({ code, desc });
  }

  return items;
}

export type GRPOItemDetailsRequest = {
  supplierCode: string;
  searchText: string;
  userId: number;
  branch: string;
};

export type GRPOStockItemDetail = {
  product: string;
  description: string;
  warehouse: string;
  taxCode: string;
  tax: number;
  price: number;
  lineTotal: number;
  cashDiscount: number;
  discount1: number;
  discount2: number;
  discount3: number;
  discount4: number;
  quantity: number;
  branchStock: number;
  warehouseStock: number;
};

/**
 * Fetches full GRPO row defaults (tax, pricing, discounts, stock) for a selected item.
 */
export async function getGRPOStockItemDetails(
  request: GRPOItemDetailsRequest,
  signal?: AbortSignal
): Promise<GRPOStockItemDetail[]> {
  const response = await fetch(API_ROUTES.GRPO.getStockItemDetails, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify({
      SupplierCode: request.supplierCode.trim(),
      SearchText: request.searchText.trim(),
      UserId: request.userId,
      Branch: request.branch.trim(),
    }),
    signal,
    cache: "no-store",
  });

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const status = payload.Status ?? payload.status;
  if (!response.ok || status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load item details (${response.status}).`);
  }

  const list = Array.isArray(payload.Data)
    ? payload.Data
    : Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(raw)
        ? raw
        : [];

  return (list as Array<Record<string, unknown>>).map((row) => ({
    product: readString(row, "Product", "product", "ItemCode", "itemCode"),
    description: readString(row, "Description", "description", "ItemName", "itemName"),
    warehouse: readString(row, "Warehouse", "warehouse", "WhsCode", "whsCode"),
    taxCode: readString(row, "TaxCode", "taxCode"),
    tax: readNumber(row, "Tax", "tax"),
    price: readNumber(row, "Price", "price"),
    lineTotal: readNumber(row, "LineTotal", "lineTotal"),
    cashDiscount: readNumber(row, "CashDiscount", "cashDiscount"),
    discount1: readNumber(row, "Discount1", "discount1"),
    discount2: readNumber(row, "Discount2", "discount2"),
    discount3: readNumber(row, "Discount3", "discount3"),
    discount4: readNumber(row, "Discount4", "discount4"),
    quantity: readNumber(row, "Quantity", "quantity"),
    branchStock: readNumber(row, "BranchStock", "branchStock"),
    warehouseStock: readNumber(row, "WarehouseStock", "warehouseStock"),
  }));
}

export type GRPOFreightDetail = {
  freightName: string;
  remarks: string;
  netAmount: number;
  taxAmount: number;
  taxCode: string;
};

export type GRPOCallFreightResponse = {
  mode: "ADD" | "UPDATE";
  rows: GRPOFreightDetail[];
};

/**
 * Loads freight rows for Freight popup (mirrors VB.NET CallFreight + CallFrgtDetails):
 * queries @GIS_FREIGHT by U_DocNum + U_UserId ("UPDATE") or falls back to Retail_Freight SP ("ADD").
 */
export async function callGRPOFreight(
  docNum: string,
  userId: number | string,
  signal?: AbortSignal
): Promise<GRPOCallFreightResponse | null> {
  const params = new URLSearchParams({
    DocNum: docNum.trim(),
    UserId: String(userId),
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.callFreight}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
      cache: "no-store",
    }
  );

  if (response.status === 404 || response.status === 405) {
    return null;
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load Freight (${response.status}).`);
  }

  const rawMode = readString(payload, "Mode", "mode").toUpperCase();
  const mode: "ADD" | "UPDATE" = rawMode === "UPDATE" ? "UPDATE" : "ADD";

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  const rows = (list as Array<Record<string, unknown>>)
    .map((row) => ({
      freightName: readString(row, "FreightName", "freightName"),
      remarks: readString(row, "Remarks", "remarks"),
      netAmount: readNumber(row, "NetAmount", "netAmount"),
      taxAmount: readNumber(row, "TaxAmount", "taxAmount"),
      taxCode: readString(row, "TaxCode", "taxCode"),
    }))
    .filter((row) => row.freightName.length > 0);

  return { mode, rows };
}

/**
 * Fetches Rate for a TaxCode from SAP OSTC (mirrors VB.NET FrghtDetails_CellEndEdit).
 */
export async function getGRPOTaxRate(
  taxCode: string,
  signal?: AbortSignal
): Promise<number> {
  const trimmed = taxCode.trim();
  if (!trimmed) {
    return 0;
  }

  const params = new URLSearchParams({ TaxCode: trimmed });
  const response = await fetch(
    `${API_ROUTES.GRPO.getTaxRate}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
      cache: "no-store",
    }
  );

  if (response.status === 404 || response.status === 405) {
    return getTaxRateFromCode(trimmed);
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load tax rate (${response.status}).`);
  }

  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }

  return readNumber(payload, "Rate", "rate", "Data", "data");
}

export type GRPOSaveFreightRequest = {
  docNum: string;
  userId: number | string;
  mode: "ADD" | "UPDATE";
  rows: GRPOFreightDetail[];
};

export type GRPOSaveFreightResponse = {
  status: boolean;
  message: string;
  totalNetAmount: number;
  totalTaxAmount: number;
  grossTotal: number;
};

/**
 * Inserts or updates @GIS_FREIGHT rows (mirrors VB.NET FrghtAdd_Click ADD / UPDATE).
 */
export async function saveGRPOFreight(
  request: GRPOSaveFreightRequest,
  signal?: AbortSignal
): Promise<GRPOSaveFreightResponse | null> {
  const response = await fetch(API_ROUTES.GRPO.saveFreight, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify({
      DocNum: request.docNum.trim(),
      UserId: Number(request.userId) || 1,
      Mode: request.mode,
      Rows: request.rows.map((row) => ({
        FreightName: row.freightName.trim(),
        Remarks: row.remarks.trim(),
        NetAmount: Number(row.netAmount) || 0,
        TaxCode: row.taxCode.trim(),
        TaxAmount: Number(row.taxAmount) || 0,
      })),
    }),
    signal,
    cache: "no-store",
  });

  if (response.status === 404 || response.status === 405) {
    return null;
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const status = payload.Status ?? payload.status;
  if (!response.ok || status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to save Freight (${response.status}).`);
  }

  return {
    status: true,
    message: readString(payload, "Message", "message"),
    totalNetAmount: readNumber(payload, "TotalNetAmount", "totalNetAmount"),
    totalTaxAmount: readNumber(payload, "TotalTaxAmount", "totalTaxAmount"),
    grossTotal: readNumber(payload, "GrossTotal", "grossTotal"),
  };
}

export type GRPOFindMode = "GRPO" | "PO" | "GoodsReturn";

export type GRPOFindPopupItem = {
  docEntry: string;
  docNum: string;
  docDate: string;
  customerCode: string;
  customerName: string;
  salesEmployee: string;
  docTotal: string;
  seriesName: string;
};

export function formatGRPOPopupDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const datePart = trimmed.split(/[T ]/)[0] ?? "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(datePart);
  if (slashMatch) {
    const [, first, second, year] = slashMatch;
    if (Number(first) <= 12 && Number(second) > 12) {
      return `${second.padStart(2, "0")}/${first.padStart(2, "0")}/${year}`;
    }
    if (trimmed.includes(" ") || trimmed.includes("T")) {
      return `${second.padStart(2, "0")}/${first.padStart(2, "0")}/${year}`;
    }
    return `${first.padStart(2, "0")}/${second.padStart(2, "0")}/${year}`;
  }

  return trimmed;
}

/**
 * Fetches Find / Copy From document list from /api/GRPO/FindPoup
 * (mirrors DamageStock findDamageStockPopup with Mode: GRPO | PO | GoodsReturn).
 */
export async function findGRPOPopup(paramsInput: {
  docNum?: string;
  userId?: number | string;
  custCode?: string;
  custName?: string;
  mode: GRPOFindMode;
  mobile?: string;
  signal?: AbortSignal;
}): Promise<GRPOFindPopupItem[]> {
  const trimmedDocNum = (paramsInput.docNum ?? "").trim();
  const trimmedCustCode = (paramsInput.custCode ?? "").trim();
  const trimmedCustName = (paramsInput.custName ?? "").trim();
  const trimmedMobile = (paramsInput.mobile ?? "").trim();

  const params = new URLSearchParams({
    docNum: trimmedDocNum || "Null",
    UserID: String(paramsInput.userId ?? 1),
    CustCode: trimmedCustCode || "Null",
    CustNam: trimmedCustName || "Null",
    Mode: paramsInput.mode,
    Mobile: trimmedMobile || "Null",
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.findPopup}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal: paramsInput.signal,
      cache: "no-store",
    }
  );

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(
      responseText.trim() ||
        `Failed to load ${paramsInput.mode} list (HTTP ${response.status}).`
    );
  }

  const raw: unknown = responseText.trim() ? JSON.parse(responseText) : [];
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  return (list as Array<Record<string, unknown>>).map((row) => ({
    docEntry: readString(row, "docEntry", "DocEntry"),
    docNum: readString(row, "docNum", "DocNum"),
    docDate: readString(row, "docDate", "DocDate"),
    customerCode: readString(
      row,
      "customerCode",
      "CustomerCode",
      "cardCode",
      "CardCode"
    ),
    customerName: readString(
      row,
      "customerName",
      "CustomerName",
      "customer",
      "Customer",
      "cardName",
      "CardName"
    ),
    salesEmployee: readString(row, "salesEmployee", "SalesEmployee"),
    docTotal: readString(row, "docTotal", "DocTotal"),
    seriesName: readString(row, "seriesName", "SeriesName"),
  }));
}

export type GRPOResponseType = "Find" | "PO" | "GoodsReturn";

export type GRPOFindResponseHeader = {
  docEntry: string;
  docNum: string;
  docDate: string;
  cardCode: string;
  cardName: string;
  dueDate: string;
  seriesName: string;
  comments: string;
  numAtCard: string;
  gstTranTyp: string;
  freight: string;
  mobile: string;
  address1: string;
  address2: string;
  zipCode: string;
  city: string;
  tinNo: string;
  salesEmployee: string;
  totalBDisc: string;
  discPer: string;
  discSum: string;
  roundOf: string;
  tax: string;
  docTotal: string;
  shipToCode: string;
};

export type GRPOFindResponseItem = {
  lineId: string;
  itemCode: string;
  description: string;
  warehouse: string;
  salesEmployee: string;
  taxCode: string;
  tax: string;
  baseKey: string;
  baseLine: string;
  baseType: string;
  unitPrice: string;
  price: string;
  lineTotal: string;
  cashDiscount: string;
  discount1: string;
  discount2: string;
  discount3: string;
  discount4: string;
  quantity: string;
  branchStock: string;
  warehouseStock: string;
};

export type GRPOFindResponseResult = {
  header: GRPOFindResponseHeader | null;
  items: GRPOFindResponseItem[];
  status: string;
  message: string;
};

export function formatGRPOApiDateForInput(
  value: string,
  fallback: string
): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;

  const datePart = trimmed.split(/[T ]/)[0] ?? "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }

  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(datePart);
  if (slashMatch) {
    const [, first, second, year] = slashMatch;
    if (trimmed.includes(" ") || Number(first) <= 12) {
      return `${year}-${first.padStart(2, "0")}-${second.padStart(2, "0")}`;
    }
    return `${year}-${second.padStart(2, "0")}-${first.padStart(2, "0")}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return fallback;
}

/**
 * Fetches full GRPO / PO / GoodsReturn header & lines from /api/GRPO/FindGRPOResponse.
 */
export async function findGRPOResponse(paramsInput: {
  docEntry: string;
  type: GRPOResponseType;
  userId?: number | string;
  branch?: string;
  signal?: AbortSignal;
}): Promise<GRPOFindResponseResult> {
  const params = new URLSearchParams({
    docEntry: paramsInput.docEntry.trim(),
    Type: paramsInput.type,
    Userid: String(paramsInput.userId ?? 1),
    Branch: (paramsInput.branch ?? "").trim(),
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.findGRPOResponse}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal: paramsInput.signal,
      cache: "no-store",
    }
  );

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(
      responseText.trim() ||
        `Failed to load GRPO details (HTTP ${response.status}).`
    );
  }

  const raw = (responseText.trim() ? JSON.parse(responseText) : {}) as Record<
    string,
    unknown
  >;

  const rawHeader = (raw.header ?? raw.Header) as
    | Record<string, unknown>
    | null
    | undefined;
  const rawItems = raw.items ?? raw.Items;

  const header: GRPOFindResponseHeader | null = rawHeader
    ? {
        docEntry: readString(rawHeader, "docEntry", "DocEntry"),
        docNum: readString(rawHeader, "docNum", "DocNum"),
        docDate: readString(rawHeader, "docDate", "DocDate"),
        cardCode: readString(rawHeader, "cardCode", "CardCode"),
        cardName: readString(rawHeader, "cardName", "CardName"),
        dueDate: readString(rawHeader, "dueDate", "DueDate"),
        seriesName: readString(rawHeader, "seriesName", "SeriesName"),
        comments: readString(rawHeader, "comments", "Comments", "remarks", "Remarks"),
        numAtCard: readString(rawHeader, "numAtCard", "NumAtCard"),
        gstTranTyp: readString(rawHeader, "gstTranTyp", "GSTTranTyp"),
        freight: readString(rawHeader, "freight", "Freight"),
        mobile: readString(rawHeader, "mobile", "Mobile"),
        address1: readString(rawHeader, "address1", "Address1"),
        address2: readString(rawHeader, "address2", "Address2"),
        zipCode: readString(rawHeader, "zipCode", "ZipCode"),
        city: readString(rawHeader, "city", "City"),
        tinNo: readString(rawHeader, "tinNo", "TinNo"),
        salesEmployee: readString(rawHeader, "salesEmployee", "SalesEmployee"),
        totalBDisc: readString(rawHeader, "totalBDisc", "TotalBDisc"),
        discPer: readString(rawHeader, "discPer", "DiscPer"),
        discSum: readString(rawHeader, "discSum", "DiscSum"),
        roundOf: readString(rawHeader, "roundOf", "RoundOf"),
        tax: readString(rawHeader, "tax", "Tax"),
        docTotal: readString(rawHeader, "docTotal", "DocTotal"),
        shipToCode: readString(rawHeader, "shipToCode", "ShipToCode"),
      }
    : null;

  const items: GRPOFindResponseItem[] = Array.isArray(rawItems)
    ? (rawItems as Array<Record<string, unknown>>).map((item) => ({
        lineId: readString(item, "lineID", "LineID", "lineId", "LineId"),
        itemCode: readString(item, "itemCode", "ItemCode", "product", "Product"),
        description: readString(item, "description", "Description"),
        warehouse: readString(item, "warehouse", "Warehouse"),
        salesEmployee: readString(item, "salesEmployee", "SalesEmployee"),
        taxCode: readString(item, "taxCode", "TaxCode"),
        tax: readString(item, "tax", "Tax"),
        baseKey: readString(item, "baseKey", "BaseKey"),
        baseLine: readString(item, "baseLine", "BaseLine"),
        baseType: readString(item, "baseType", "BaseType"),
        unitPrice: readString(item, "unitPrice", "UnitPrice"),
        price: readString(item, "price", "Price"),
        lineTotal: readString(item, "lineTotal", "LineTotal"),
        cashDiscount: readString(item, "cashDiscount", "CashDiscount"),
        discount1: readString(item, "discount1", "Discount1"),
        discount2: readString(item, "discount2", "Discount2"),
        discount3: readString(item, "discount3", "Discount3"),
        discount4: readString(item, "discount4", "Discount4"),
        quantity: readString(item, "quantity", "Quantity"),
        branchStock: readString(item, "branchStock", "BranchStock"),
        warehouseStock: readString(item, "warehouseStock", "WarehouseStock"),
      }))
    : [];

  return {
    header,
    items,
    status: readString(raw, "status", "Status"),
    message: readString(raw, "message", "Message"),
  };
}

/**
 * Fetches saved user freight rows from @GIS_FREIGHT (mirrors VB.NET CalculateAPTotal).
 */
export async function getAPFreightDetails(
  userId: number | string,
  signal?: AbortSignal
): Promise<GRPOFreightDetail[]> {
  const params = new URLSearchParams({ UserId: String(userId) });
  const response = await fetch(
    `${API_ROUTES.GRPO.getAPFreightDetails}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
      cache: "no-store",
    }
  );

  if (response.status === 404 || response.status === 405) {
    return [];
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load freight details (${response.status}).`);
  }

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(payload.Data)
      ? payload.Data
      : Array.isArray(payload.data)
        ? payload.data
        : [];

  return (list as Array<Record<string, unknown>>).map((row) => ({
    freightName: readString(row, "FreightName", "freightName"),
    remarks: readString(row, "Remarks", "remarks"),
    netAmount: readNumber(row, "NetAmount", "netAmount"),
    taxAmount: readNumber(row, "TaxAmount", "taxAmount"),
    taxCode: readString(row, "TaxCode", "taxCode"),
  }));
}

/**
 * Fetches SUM(U_TaxAmnt) from @GIS_FREIGHT for the current user (mirrors VB.NET discount txtxt query).
 */
export async function getAPFreightTaxTotal(
  userId: number | string,
  signal?: AbortSignal
): Promise<number | null> {
  const params = new URLSearchParams({ UserId: String(userId) });
  const response = await fetch(
    `${API_ROUTES.GRPO.getAPFreightTaxTotal}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
      cache: "no-store",
    }
  );

  if (response.status === 404 || response.status === 405) {
    return null;
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load freight tax total (${response.status}).`);
  }

  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }

  return readNumber(payload, "TaxAmount", "taxAmount", "Data", "data");
}

/**
 * Fetches copied document freight VAT sum from RPD3 / POR3 / PDN3 (mirrors VB.NET CopyFrom vatsum query).
 */
export async function getCopyFromFreightTax(
  paramsInput: {
    regMode: string;
    copyFromSource?: string;
    docEntry: string;
  },
  signal?: AbortSignal
): Promise<number | null> {
  if (!paramsInput.docEntry.trim()) {
    return 0;
  }

  const params = new URLSearchParams({
    RegMode: paramsInput.regMode.trim(),
    CopyFromSource: (paramsInput.copyFromSource ?? "").trim(),
    DocEntry: paramsInput.docEntry.trim(),
  });

  const response = await fetch(
    `${API_ROUTES.GRPO.getCopyFromFreightTax}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
      cache: "no-store",
    }
  );

  if (response.status === 404 || response.status === 405) {
    return null;
  }

  const raw: unknown = await response.json();
  const payload =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  if (!response.ok || payload.Status === false || payload.status === false) {
    const message = readString(payload, "Message", "message");
    throw new Error(message || `Failed to load Copy From freight VAT (${response.status}).`);
  }

  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }

  return readNumber(payload, "VatSum", "vatSum", "vatsum", "Data", "data");
}

export type GRPOCalculationRow = {
  itemCode: string;
  quantity: number;
  unitCost: number;
  taxCode: string;
  taxPercent?: number;
  cashDiscount?: number;
  discount1?: number;
  discount2?: number;
  discount3?: number;
  discount4?: number;
};

export type GRPOFreightCalculationLine = {
  netAmount: number;
  taxRate: number;
};

export type GRPOTotalsInput = {
  rows: GRPOCalculationRow[];
  freightAmount: number;
  freightRows: GRPOFreightCalculationLine[];
  dbFreightTax?: number | null;
  discountPercent: number;
  discountValue: number;
  discountSource: "percent" | "value";
  manualRounding?: number | null;
};

export type GRPOTotalsResult = {
  totalQuantity: number;
  totalBeforeDiscount: number;
  discountPercent: number;
  discountAmount: number;
  freightTax: number;
  tax: number;
  autoRounding: number;
  rounding: number;
  total: number;
};

export function roundToDecimals(value: number, decimals: number = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function getTaxRateFromCode(taxCode: string): number {
  return Number(taxCode.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
}

export function getGRPORowTaxRate(row: {
  taxCode: string;
  taxPercent?: number;
}): number {
  return Number.isFinite(row.taxPercent)
    ? Number(row.taxPercent)
    : getTaxRateFromCode(row.taxCode);
}

export function getGRPORowLineTotal(row: GRPOCalculationRow): number {
  const gross = (Number(row.quantity) || 0) * (Number(row.unitCost) || 0);
  const totalLineDis =
    (Number(row.cashDiscount) || 0) +
    (Number(row.discount1) || 0) +
    (Number(row.discount2) || 0) +
    (Number(row.discount3) || 0) +
    (Number(row.discount4) || 0);
  return roundToDecimals(gross - totalLineDis, 2);
}

/**
 * Mirrors VB.NET SAP integer rounding in CalculateAPTotal / CalCulateTotalUsingAPDisc*.
 */
export function calculateSapRounding(docTotal: number): number {
  if (!Number.isFinite(docTotal) || docTotal === 0) {
    return 0;
  }
  const roundedWhole =
    docTotal >= 0
      ? Math.floor(docTotal + 0.5 + 1e-9)
      : Math.ceil(docTotal - 0.5 - 1e-9);
  return roundToDecimals(roundedWhole - docTotal, 2);
}

/**
 * Mirrors VB.NET CalculateAPTotal, CalCulateTotalUsingAPDiscPerc, and CalCulateTotalUsingAPDiscValue.
 */
export function calculateGRPOTotals({
  rows,
  freightAmount,
  freightRows,
  dbFreightTax,
  discountPercent: rawDiscountPercent,
  discountValue: rawDiscountValue,
  discountSource,
  manualRounding,
}: GRPOTotalsInput): GRPOTotalsResult {
  const validRows = rows.filter((row) => row.itemCode.trim().length > 0);
  if (validRows.length === 0) {
    return {
      totalQuantity: 0,
      totalBeforeDiscount: 0,
      discountPercent: 0,
      discountAmount: 0,
      freightTax: 0,
      tax: 0,
      autoRounding: 0,
      rounding: 0,
      total: 0,
    };
  }

  let totalQuantity = 0;
  let rawTotalBeforeDiscount = 0;
  let rawTotalTax = 0;

  for (const row of validRows) {
    const taxRate = getGRPORowTaxRate(row);
    const lineTotal = getGRPORowLineTotal(row);
    totalQuantity += Number(row.quantity) || 0;
    rawTotalBeforeDiscount += lineTotal;
    rawTotalTax += (lineTotal * taxRate) / 100;
  }

  const totalBeforeDiscount = roundToDecimals(rawTotalBeforeDiscount, 2);

  let discountPercent = 0;
  let discountAmount = 0;

  if (discountSource === "value") {
    discountAmount = roundToDecimals(Math.max(0, rawDiscountValue), 2);
    discountPercent =
      totalBeforeDiscount > 0
        ? roundToDecimals((discountAmount / totalBeforeDiscount) * 100, 5)
        : 0;
  } else {
    discountPercent = Math.min(100, Math.max(0, rawDiscountPercent));
    discountAmount = roundToDecimals(
      (totalBeforeDiscount * discountPercent) / 100,
      2
    );
  }

  const freightNet = Number.isFinite(freightAmount) ? freightAmount : 0;
  const localFreightTax = roundToDecimals(
    freightRows.reduce((sum, row) => {
      const amount = Number.isFinite(row.netAmount) ? row.netAmount : 0;
      const rate = Number.isFinite(row.taxRate) ? row.taxRate : 0;
      return sum + (amount * rate) / 100;
    }, 0),
    2
  );
  const resolvedDbFreightTax =
    dbFreightTax !== null &&
    dbFreightTax !== undefined &&
    Number.isFinite(dbFreightTax)
      ? roundToDecimals(Math.max(0, dbFreightTax), 2)
      : 0;

  // Matches VB.NET: uses @GIS_FREIGHT tax when > 0, else falls back to CopyFrom Frghttax / popup rows
  const freightTax =
    freightNet !== 0
      ? resolvedDbFreightTax > 0
        ? resolvedDbFreightTax
        : localFreightTax
      : 0;

  let tax = 0;
  let docTotalBeforeRounding = 0;

  if (discountPercent > 0 || discountAmount > 0) {
    // Matches VB.NET CalCulateTotalUsingAPDiscPerc / CalCulateTotalUsingAPDiscValue
    let totTaxADisc = 0;
    for (const row of validRows) {
      const taxRate = getGRPORowTaxRate(row);
      const lineTotal = getGRPORowLineTotal(row);
      const taxVal = (lineTotal * taxRate) / 100;
      const discTaxVal = (taxVal * discountPercent) / 100;
      totTaxADisc += taxVal - discTaxVal;
    }
    const txtxt = resolvedDbFreightTax > 0 ? resolvedDbFreightTax : freightTax;
    tax = roundToDecimals(roundToDecimals(totTaxADisc, 2) + txtxt, 2);
    docTotalBeforeRounding =
      totalBeforeDiscount + tax - discountAmount + freightNet;
  } else {
    // Matches VB.NET CalculateAPTotal
    const totalTaxUnrounded = rawTotalTax + freightTax;
    tax = roundToDecimals(totalTaxUnrounded, 2);
    docTotalBeforeRounding = rawTotalBeforeDiscount + totalTaxUnrounded + freightNet;
  }

  const autoRounding = calculateSapRounding(docTotalBeforeRounding);
  const rounding =
    manualRounding !== null &&
    manualRounding !== undefined &&
    Number.isFinite(manualRounding)
      ? roundToDecimals(manualRounding, 2)
      : autoRounding;
  const total = roundToDecimals(docTotalBeforeRounding + rounding, 2);

  return {
    totalQuantity: roundToDecimals(totalQuantity, 2),
    totalBeforeDiscount,
    discountPercent,
    discountAmount,
    freightTax,
    tax,
    autoRounding,
    rounding,
    total,
  };
}

export type GRPOBatchDetailsRequest = {
  ItemCode: string;
  PostingDate: string;
  LineId: string;
  Quantity: number;
};

export type GRPOBatchRequestDto = {
  BatchNumber: string;
  Quantity: number;
};

export type GRPOSerialRequestDto = {
  InternalSerialNumber: string;
  ManufacturerSerialNumber: string;
  Quantity: string;
};

export type GRPOAttachmnetDto = {
  FileExtension: string;
  FileName: string;
  FilePath: string;
};

export type GRPOLineRequestDto = {
  ItemCode: string;
  Quantity: string;
  LineID: string;
  Price: string;
  CashDiscount: string;
  Discount1: string | null;
  Discount2: string;
  Discount3: string;
  Discount4: string;
  U_Ref_DS: string;
  TaxCode: string | null;
  WarehouseCode: string;
  DSRefLineId: string;
  DocEntry: string;
  BaseKey: string;
  BaseType: string;
  BaseLine: string;
  Tax: string;
  LineTotal: string;
  BatchNumbers: GRPOBatchRequestDto[];
  SerialNumbers: GRPOSerialRequestDto[];
};

export type GRPORequestPayload = {
  DueDate: string | null;
  PostingDate: string | null;
  DiscountValue: string | null;
  CardCode: string | null;
  VendorRef: string | null;
  Freight: string | null;
  DiscPerc: string | null;
  Rounding: string | null;
  ShipFrom: string | null;
  Comments: string | null;
  GRNno: string | null;
  userId: string | null;
  userName: string | null;
  password: string | null;
  GoodsReceiptLines: GRPOLineRequestDto[];
  Attachment: GRPOAttachmnetDto[];
};

export type GRPOCreationResponse = {
  success: boolean;
  docEntry: string;
  docNum: string;
  message: string;
};

/**
 * Fetches batch details for a GRPO line from /api/GRPO/GetGRPOBatchDetails.
 */
export async function getGRPOBatchDetails(
  request: GRPOBatchDetailsRequest
): Promise<GRPOBatchRequestDto[]> {
  const response = await fetch(API_ROUTES.GRPO.getGRPOBatchDetails, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify(request),
  });

  const responseText = await response.text();

  if (!response.ok) {
    let errorMessage = "";
    if (responseText.trim()) {
      try {
        const parsedErr = JSON.parse(responseText) as Record<string, unknown>;
        errorMessage = readString(
          parsedErr,
          "message",
          "Message",
          "error",
          "Error"
        );
      } catch {
        errorMessage = responseText.trim();
      }
    }
    throw new Error(
      errorMessage || `Failed to load batch details (HTTP ${response.status}).`
    );
  }

  if (!responseText.trim()) {
    return [];
  }

  const result = JSON.parse(responseText) as
    | GRPOBatchRequestDto[]
    | {
        status?: boolean;
        success?: boolean;
        message?: string;
        data?: Array<Record<string, unknown>>;
      };

  if (
    !Array.isArray(result) &&
    (result?.status === false || result?.success === false)
  ) {
    throw new Error(result.message || "Failed to load batch details.");
  }

  const rows = Array.isArray(result) ? result : (result?.data ?? []);

  return rows
    .map((row) => {
      const record = row as Record<string, unknown>;
      const batchNumber = readString(
        record,
        "BatchNumber",
        "batchNumber",
        "DistNumber",
        "distNumber"
      ).trim();
      const quantity = Number(record.Quantity ?? record.quantity ?? 0);
      return {
        BatchNumber: batchNumber,
        Quantity: Number.isFinite(quantity) ? quantity : 0,
      };
    })
    .filter((batch) => batch.BatchNumber !== "" && batch.Quantity > 0);
}

/**
 * Posts a GRPO document to /api/GRPO/GRPOCreation.
 */
export async function createGRPO(
  payload: GRPORequestPayload
): Promise<GRPOCreationResponse> {
  const response = await fetch(API_ROUTES.GRPO.create, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();
  let result: Record<string, unknown> = {};

  if (responseText.trim()) {
    try {
      result = JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      result = { message: responseText.trim() };
    }
  }

  if (!response.ok) {
    throw new Error(
      readString(result, "message", "Message", "error", "Error") ||
        `Failed to save GRPO (HTTP ${response.status}).`
    );
  }

  const rawSuccess =
    result.success ?? result.Success ?? result.status ?? result.Status;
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
      (success ? "GRPO saved successfully." : "Failed to save GRPO."),
  };
}
