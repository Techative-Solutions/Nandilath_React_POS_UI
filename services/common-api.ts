import { API_ROUTES } from "@/constants/api-routes";

export interface GSTType {
  Code: string;
  Name: string;
}

export interface PlaceOfSupply {
  Code: string;
  Name: string;
}

export interface TypeOfCredit {
  Descr: string;
}

export interface ShippingType {
  TrnspCode: string;
  TrnspName: string;
}

export interface Approval {
  Descr: string;
}

export interface DeliveryWarehouse {
  whsCode: string;
}

type ApiRow = Record<string, unknown>;

function resolveApiUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  return `${API_ROUTES.apiBaseUrl.replace(/\/$/, "")}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
}

async function fetchList<T>(
  endpoint: string,
  signal?: AbortSignal,
): Promise<T[]> {
  const response = await fetch(
    resolveApiUrl(endpoint),
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(
      `API request failed. HTTP status: ${response.status}`,
    );
  }

  const result: unknown = await response.json();

  if (Array.isArray(result)) {
    return result as T[];
  }

  if (
    result !== null &&
    typeof result === "object" &&
    "data" in result &&
    Array.isArray((result as { data: unknown }).data)
  ) {
    return (result as { data: T[] }).data;
  }

  throw new Error("Invalid API response. Expected a list.");
}

function readString(
  row: ApiRow,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = row[key];

    if (value !== null && value !== undefined) {
      return String(value);
    }
  }

  return "";
}

export async function getGSTTypes(
  userId: string,
  signal?: AbortSignal,
): Promise<GSTType[]> {
  const rows = await fetchList<ApiRow>(
    `${API_ROUTES.getGSTType}/${encodeURIComponent(userId)}`,
    signal,
  );

  return rows.map((row) => ({
    Code: readString(row, "Code", "code"),
    Name: readString(row, "Name", "name"),
  }));
}

export async function getPlaceOfSupplyList(
  userId: string,
  signal?: AbortSignal,
): Promise<PlaceOfSupply[]> {
  const rows = await fetchList<ApiRow>(
    `${API_ROUTES.getPlaceOfSupply}/${encodeURIComponent(userId)}`,
    signal,
  );

  return rows.map((row) => ({
    Code: readString(row, "Code", "code"),
    Name: readString(row, "Name", "name"),
  }));
}

export async function getDeliveryWarehouses(
  documentType: string,
  userId: string,
  signal?: AbortSignal,
): Promise<DeliveryWarehouse[]> {
  const query = new URLSearchParams({ documentType, userId });
  const rows = await fetchList<ApiRow>(
    `${API_ROUTES.getDeliveryWarehouses}?${query.toString()}`,
    signal,
  );

  return rows.map((row) => {
    const code = readString(
      row,
      "WhsCode",
      "WarehouseCode",
      "DeliveryWarehouseCode",
      "Code",
      "whsCode",
      "warehouseCode",
      "deliveryWarehouseCode",
      "code",
    );
    const name = readString(
      row,
      "WhsName",
      "WarehouseName",
      "DeliveryWarehouseName",
      "Name",
      "whsName",
      "warehouseName",
      "deliveryWarehouseName",
      "name",
    );

    return { code, name: name || code };
  }).filter((warehouse) => warehouse.code !== "");
}

export async function getTypesOfCredit(
  signal?: AbortSignal,
): Promise<TypeOfCredit[]> {
  const rows = await fetchList<ApiRow>(
    API_ROUTES.getTypeOfCredit,
    signal,
  );

  return rows.map((row) => ({
    Descr: readString(row, "Descr", "descr"),
  }));
}

export async function getShippingTypes(
  signal?: AbortSignal,
): Promise<ShippingType[]> {
  const rows = await fetchList<ApiRow>(
    API_ROUTES.getShippingTypes,
    signal,
  );

  return rows.map((row) => ({
    TrnspCode: readString(row, "TrnspCode", "trnspCode"),
    TrnspName: readString(row, "TrnspName", "trnspName"),
  }));
}

export async function getApprovals(
  userId: string,
  signal?: AbortSignal,
): Promise<Approval[]> {
  const query = new URLSearchParams({ userId });

  const rows = await fetchList<ApiRow>(
    `${API_ROUTES.getApproval}?${query.toString()}`,
    signal,
  );

  return rows.map((row) => ({
    Descr: readString(row, "Descr", "descr"),
  }));
}