import type {
  CreateCustomerInput,
  CreateBusinessTransactionInput,
  CreateOrderInput,
  BusinessTransaction,
  ARCreditNoteDetails,
  CashBillDetails,
  IncomingPaymentDetails,
  GRPODetails,
  GoodsReturnDetails,
  APInvoiceDetails,
  APCreditNoteDetails,
  StockTransferDetails,
  GoodsReceiptDetails,
  DamageStockDetails,
  DepositDetails,
  InventoryCountDetails,
  Customer,
  Order,
  SalesInvoiceDetails,
  SalesOrderDetails,
  TransactionKind,
} from "@/types/pos";
import { API_ROUTES } from "@/constants/api-routes";
import axios from "axios";

export interface SalesInvoiceCustomerCode {
  custId: string;
}
export interface ItemSearchRequest {
  SearchText: string;
  SearchType: string;
  Operation: string;
  RegMode: string;
  BranchCode: string;
  OfferApplicable: boolean;
  HasBaseKey: boolean;
  ARInvId: string;
}
export interface SalesInvoiceCustomerDetails {
  CardCode: string;
  CardName: string;
  County?: string | null;
  Street?: string | null;
  Block?: string | null;
  ZipCode?: string | null;
  PANNo?: string | null;
  GSTinNo?: string | null;
  GSTType?: string | null;
  PlaceSupply?: string | null;
  City?: string | null;
  State?: string | null;
  Country?: string | null;
  Balance?: number | null;
}

interface CustomerCodesResponse extends Array<SalesInvoiceCustomerCode> {}

interface CustomerDetailsResponse {
  success: boolean;
  message?: string;
  data?: SalesInvoiceCustomerDetails;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const contentType = response.headers.get("content-type") ?? "";
  const result: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
          ? result.error
          : typeof result === "string" && result
            ? result
            : "The request could not be completed.";
    throw new Error(message);
  }

  return result as T;
}

function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_ROUTES.apiBaseUrl.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getCustomerCodes(
  customerCode: string,
  docMod = API_ROUTES.documentModules.salesInvoice,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    customerCode,
    docMod,
    userDefaults: API_ROUTES.userDefaults,
  });

  return request<CustomerCodesResponse>(
    `${apiUrl(API_ROUTES.customers)}?${params.toString()}`,
    { signal },
  );
}

export async function getCustomerDetails(
  custCode: string,
  signal?: AbortSignal,
): Promise<SalesInvoiceCustomerDetails> {
  const params = new URLSearchParams({ custCode });
  const response = await request<CustomerDetailsResponse>(
    `${apiUrl(API_ROUTES.customerDetails)}?${params.toString()}`,
    { signal },
  );

  if (!response.success || !response.data) {
    throw new Error(response.message || "Customer details were not returned.");
  }

  return response.data;
}

export function getOrders() {
  return request<Order[]>(API_ROUTES.orders);
}

export function createOrder(input: CreateOrderInput) {
  return request<Order>(API_ROUTES.orders, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCustomers() {
  return request<Customer[]>(API_ROUTES.customers);
}

export function createCustomer(input: CreateCustomerInput) {
  return request<Customer>(API_ROUTES.customers, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getTransactions(kind: TransactionKind) {
  return request<BusinessTransaction[]>(
    `${API_ROUTES.transactions}?kind=${encodeURIComponent(kind)}`,
  );
}
export interface GSTTypeOption {
  Code: string;
  Name: string;
}

export interface PlaceOfSupplyOption {
  Code: string;
  Name: string;
}
export interface TaxCodeOption{
  Code: string;
  Name: string;
}
export interface FinanceTypeOption{
  Code: string;
  Name: string;
}
export function createTransaction(
  kind: TransactionKind,
  input: CreateBusinessTransactionInput & {
    salesOrder?: SalesOrderDetails;
    salesInvoice?: SalesInvoiceDetails;
    cashBill?: CashBillDetails;
    incomingPayment?: IncomingPaymentDetails;
    arCreditNote?: ARCreditNoteDetails;
    grpo?: GRPODetails;
    goodsReturn?: GoodsReturnDetails;
    apInvoice?: APInvoiceDetails;
    apCreditNote?: APCreditNoteDetails;
    stockTransfer?: StockTransferDetails;
    goodsReceipt?: GoodsReceiptDetails;
    damageStock?: DamageStockDetails;
    deposit?: DepositDetails;
    inventoryCount?: InventoryCountDetails;
  },
) {
  return request<BusinessTransaction>(
    `${API_ROUTES.transactions}?kind=${encodeURIComponent(kind)}`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

const AUTH_CREDENTIALS_STORAGE_KEY = "gmart_auth_credentials";

export type StoredAuthCredentials = {
  userName: string;
  password: string;
};

export function saveAuthCredentials(credentials: StoredAuthCredentials) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      AUTH_CREDENTIALS_STORAGE_KEY,
      JSON.stringify({
        userName: credentials.userName.trim(),
        password: credentials.password,
      }),
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getAuthCredentials(): StoredAuthCredentials {
  if (typeof window === "undefined") {
    return { userName: "", password: "" };
  }
  try {
    const raw = window.localStorage.getItem(AUTH_CREDENTIALS_STORAGE_KEY);
    if (!raw) return { userName: "", password: "" };
    const parsed = JSON.parse(raw) as Partial<StoredAuthCredentials>;
    return {
      userName: typeof parsed.userName === "string" ? parsed.userName : "",
      password: typeof parsed.password === "string" ? parsed.password : "",
    };
  } catch {
    return { userName: "", password: "" };
  }
}

export function clearAuthCredentials() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_CREDENTIALS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function login(input: { userName: string; password: string }) {
  return request<{ success: true; userName: string }>(API_ROUTES.auth.login, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentUser() {
  return request<{ userName: string }>(API_ROUTES.auth.session);
}

export function logout() {
  clearAuthCredentials();
  return request<{ success: true }>(API_ROUTES.auth.logout, {
    method: "POST",
  });
}

export function getGSTTypeList(userId: string) {
  return request<GSTTypeOption[]>(
    `${apiUrl(`${API_ROUTES.getGSTType}/${encodeURIComponent(userId)}`)}`
  );
}

export function getPlaceOfSupplyList(userId: string) {
  return request<PlaceOfSupplyOption[]>(
    `${apiUrl(`${API_ROUTES.getPlaceOfSupply}/${encodeURIComponent(userId)}`)}`
  );
}

export const searchItems = async (request: ItemSearchRequest) => {
  return axios.post(`${API_ROUTES.searchItems}`, request);
};

export function getTaxCodes(userId: string){
  return request<TaxCodeOption[]>(
    `${apiUrl(`${API_ROUTES.getTaxCode}/${encodeURIComponent(userId)}`)}`
  )
}

export async function isSerialManagedItem(itemCode: string): Promise<boolean> {
  const trimmedCode = itemCode.trim();
  if (!trimmedCode) {
    return false;
  }

  const params = new URLSearchParams({ itemCode: trimmedCode });
  const response = await fetch(
    `${API_ROUTES.serial.getSerialDetails}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
    }
  );

  const responseText = await response.text();
  let parsed: Record<string, unknown> = {};

  if (responseText.trim()) {
    try {
      parsed = JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  const rawSuccess = parsed.success ?? parsed.Success;
  if (!response.ok || rawSuccess === false) {
    const msg =
      typeof parsed.message === "string"
        ? parsed.message
        : typeof parsed.Message === "string"
          ? parsed.Message
          : `Failed to verify serial management for ${trimmedCode} (HTTP ${response.status}).`;
    throw new Error(msg);
  }

  const rawFlag = parsed.isSerialManaged ?? parsed.IsSerialManaged;
  return typeof rawFlag === "boolean"
    ? rawFlag
    : String(rawFlag ?? "").toLowerCase() === "true";
}

export function createSerialManagedChecker() {
  const cache = new Map<string, Promise<boolean>>();
  return (itemCode: string): Promise<boolean> => {
    const key = itemCode.trim().toUpperCase();
    if (!key) {
      return Promise.resolve(false);
    }
    const existing = cache.get(key);
    if (existing) {
      return existing;
    }
    const pending = isSerialManagedItem(itemCode.trim());
    cache.set(key, pending);
    return pending;
  };
}