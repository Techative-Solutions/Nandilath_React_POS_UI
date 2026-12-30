
import { API_ROUTES } from "@/constants/api-routes";

export type SearchBy = "code" | "name" | "phone";

export type SupplierSearchResult = {
  custId: string;
  custName: string;
  phoneNo: string;
};

export type SupplierDetails = {
  cardCode: string;
  cardName: string;
  block: string;
  street: string;
  zipCode: string;
  city: string;
  gsTinNo: string;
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

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) {
    return raw as Record<string, unknown>[];
  }

  if (typeof raw === "object" && raw !== null) {
    const payload = raw as Record<string, unknown>;
    const data = payload.data ?? payload.Data;

    if (Array.isArray(data)) {
      return data as Record<string, unknown>[];
    }
  }

  return [];
}

async function post<T>(
  url: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal,
  });

  const raw: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const payload =
      typeof raw === "object" && raw !== null
        ? (raw as Record<string, unknown>)
        : {};
    throw new Error(
      readString(payload, "message", "Message") ||
        `Request failed (${response.status}).`,
    );
  }

  return raw as T;
}

export async function searchSuppliers(
  text: string,
  searchBy: SearchBy,
  signal?: AbortSignal,
): Promise<SupplierSearchResult[]> {
  const value = text.trim();

  if (value.length < 2) return [];

  const raw = await post<unknown>(
    API_ROUTES.APCreditNote.searchSupplier,
    {
      supplierCode: searchBy === "code" ? value : "",
      supplierName: searchBy === "name" ? value : "",
      mobile: searchBy === "phone" ? value : "",
    },
    signal,
  );

  return unwrapList(raw)
    .map((item) => ({
      custId: readString(
        item,
        "custId",
        "CustId",
        "cardCode",
        "CardCode",
      ),
      custName: readString(
        item,
        "custName",
        "CustName",
        "cardName",
        "CardName",
      ),
      phoneNo: readString(
        item,
        "phoneNo",
        "PhoneNo",
        "mobile",
        "Mobile",
        "county",
        "County",
      ),
    }))
    .filter((item) => item.custId || item.custName || item.phoneNo);
}

export async function getSupplierDetails(
  supplierCode: string,
  supplierName = "",
): Promise<SupplierDetails | null> {
  const raw = await post<unknown>(
    API_ROUTES.APCreditNote.supplierDetails,
    {
      supplierCode: supplierCode.trim(),
      supplierName: supplierName.trim(),
    },
  );

  const list = unwrapList(raw);
  const item = list[0];

  if (!item) return null;

  return {
    cardCode: readString(item, "cardCode", "CardCode", "custId", "CustId"),
    cardName: readString(item, "cardName", "CardName", "custName", "CustName"),
    block: readString(item, "block", "Block"),
    street: readString(item, "street", "Street"),
    zipCode: readString(item, "zipCode", "ZipCode"),
    city: readString(item, "city", "City"),
    gsTinNo: readString(
      item,
      "gsTinNo",
      "GSTinNo",
      "gstinNo",
      "GstinNo",
    ),
  };
}


//
export async function getShipFromList(
  userId: number | string,
  supplierCode: string,
): Promise<string[]> {
  const response = await fetch(
    "https://localhost:7135/api/APCreditNote/GetAPShipFromList",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: String(userId), supplierCode }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Ship From failed (${response.status}): ${detail}`);
  }

  const data: { address: string }[] = await response.json();
  return [...new Set(data.map((item) => item.address).filter(Boolean))];
}