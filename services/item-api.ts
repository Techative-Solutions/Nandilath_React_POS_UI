import { API_ROUTES } from "@/constants/api-routes";

export interface ItemSearchResult {
  code: string;
  desc: string;
}

export interface ItemDetailsRequest {
  itemCode: string;
  customerCode: string;
  userId: string;
  branchCode: string;
  documentType: string;
  searchType: string;
  placeOfSupply: string;
  tin: string;
  customerName: string;
  mobileNumber: string;
}

export type ItemDetailsRow = Record<string, unknown>;

export interface ItemDetailsResponse {
  success: boolean;
  message: string;
  itemCode: string;
  customerCode: string;
  isPromotionAvailable: boolean;
  items: ItemDetailsRow[];
  promotions: ItemDetailsRow[];
}

interface ItemSearchResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
}

function getProperty(
  record: Record<string, unknown>,
  ...keys: string[]
): unknown {
  const normalizedKeys = keys.map((key) => key.toLowerCase());
  const entry = Object.entries(record).find(([key]) =>
    normalizedKeys.includes(key.toLowerCase()),
  );
  return entry?.[1];
}

function getRows(value: unknown): ItemDetailsRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (row): row is ItemDetailsRow =>
      typeof row === "object" && row !== null && !Array.isArray(row),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolveApiUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  return `${API_ROUTES.apiBaseUrl.replace(/\/$/, "")}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
}

export async function getItemDetails(
  request: ItemDetailsRequest,
  signal?: AbortSignal,
): Promise<ItemDetailsResponse> {
  debugger;
  const response = await fetch(
    resolveApiUrl(API_ROUTES.getItemDetails),
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify(request),
      cache: "no-store",
      signal,
    },
  );

  const responseText = await response.text();
  let result: unknown;

  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      responseText.trim()
        ? `Item details endpoint returned an invalid JSON response (HTTP ${response.status}).`
        : `Item details endpoint returned an empty response (HTTP ${response.status}).`,
    );
  }

  if (!response.ok) {
    const message = isRecord(result)
      ? getProperty(result, "message", "error")
      : undefined;
    throw new Error(
      typeof message === "string"
        ? message
        : `Item details request failed: HTTP ${response.status}`,
    );
  }

  if (!isRecord(result)) {
    throw new Error(
      "Invalid item details response. Expected an object containing success and items.",
    );
  }

  const success = getProperty(result, "success");
  const message = getProperty(result, "message");

  if (success !== true) {
    throw new Error(
      typeof message === "string"
        ? message
        : "Unable to retrieve item details.",
    );
  }

  const items = getRows(getProperty(result, "items"));
  const promotions = getRows(getProperty(result, "promotions"));

  return {
    success: true,
    message: typeof message === "string" ? message : "",
    itemCode: String(getProperty(result, "itemCode") ?? ""),
    customerCode: String(getProperty(result, "customerCode") ?? ""),
    isPromotionAvailable:
      getProperty(result, "isPromotionAvailable") === true,
    items,
    promotions,
  };
}

function firstString(
  record: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") return value;
  }
  return undefined;
}

export async function searchItems(
  searchText: string,
  searchType: string,
  signal?: AbortSignal,
): Promise<ItemSearchResult[]> {
  const response = await fetch(
    resolveApiUrl(API_ROUTES.searchItems),
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        searchText: searchText.trim(),
        searchType,
        operation: "ADD",
        regMode: "SaleOrder",
        branchCode: "B001",
        offerApplicable: false,
        hasBaseKey: false,
        arInvId: "",
      }),
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(`Item search failed: HTTP ${response.status}`);
  }

  const result: unknown = await response.json();

  const responseData = isRecord(result) ? result as ItemSearchResponse : null;

  if (responseData?.success === false) {
    throw new Error(responseData.message || "Unable to search items.");
  }

  const items: unknown = Array.isArray(result) ? result : responseData?.data;

  if (!Array.isArray(items)) {
    throw new Error(
      responseData?.message ||
        "Invalid item search response.",
    );
  }

  return items.flatMap((item): ItemSearchResult[] => {
    if (!isRecord(item)) return [];

    const code = firstString(item, ["code", "itemCode", "ItemCode"]);
    const desc = firstString(item, [
      "desc",
      "itemName",
      "ItemName",
      "description",
    ]);

    return code && desc ? [{ code, desc }] : [];
  });
}
