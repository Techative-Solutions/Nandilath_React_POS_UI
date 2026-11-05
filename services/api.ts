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

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "The request could not be completed.";
    throw new Error(message);
  }

  return result as T;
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
  return request<{ success: true }>(API_ROUTES.auth.logout, {
    method: "POST",
  });
}
