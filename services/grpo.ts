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
