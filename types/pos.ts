export type PaymentMethod = "UPI" | "Card" | "Cash";

export type OrderStatus = "Completed" | "Pending" | "Refunded";

export type Order = {
  id: string;
  customer: string;
  initials: string;
  color: string;
  date: string;
  items: number;
  amount: number;
  payment: PaymentMethod;
  status: OrderStatus;
};

export type CreateOrderInput = {
  customer: string;
  amount: number;
  payment: PaymentMethod;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  joinedAt: string;
  orders: number;
  totalSpent: number;
  notes: string;
};

export type CreateCustomerInput = Pick<Customer, "name" | "phone" | "email" | "notes">;

export type TransactionKind =
  | "invoice"
  | "sales-quotation"
  | "sales-order"
  | "cash-bill"
  | "incoming-payment"
  | "ar-credit-note"
  | "grpo"
  | "goods-return"
  | "ap-invoice"
  | "ap-credit-note"
  | "stock-transfer"
  | "goods-receipt"
  | "damage-stock"
  | "deposit"
  | "inventory-count"
  | "sales-return" | "grpo";

export type SalesOrderItem = {
  code: string;
  name: string;
  action: string;
  quantity: number;
  unitPrice: number;
  salesEmployee: string;
  deliveryOrderNumber: string;
  chosenInvoiceNumber?: string;
  warranty: boolean;
  invoiceType: "GST Tax Invoice" | "Bill of Supply" | "Export Invoice";
  warehouse?: string;
  deliveryWarehouse?: string;
  taxCode?: string;
  mrp?: number;
  cumulative?: number;
  branchStock?: number;
  inStock?: number;
};

export type SalesOrderPaymentMode =
  | "Cash"
  | "UPI"
  | "Card"
  | "Cheque"
  | "Bank Transfer";

export type SalesOrderPayment = {
  mode: string;
  amount: number;
  reference: string;

  // Bank Transfer
  transferDate?: string;
  gl?: string;
  account?: string;

  // Card
  expiryDate?: string;
  cardNo?: string;
  cardName?: string;
  voucherNo?: string;
  machine?: string;
  pymtType?: string;

  // Cheque
  chequeDate?: string;
  chequeNo?: string;
  bankName?: string;

  // UPI
  transId?: string;
};

export type SalesInvoiceDetails = {
  salesOrderNumber: string;
  transactionType: "Sales Invoice" | "Cash Bill";
  invoiceType: "GST Tax Invoice" | "Bill of Supply" | "Export Invoice";
  serialNumber: string;
  chosenInvoiceNumber: string;
  appliedAmount: number;
  refBy: string;
  warrantyIncluded: boolean;
  export: boolean;
  delivery: boolean;
};

export type CashBillDetails = {
  serialNumber: string;
  appliedAmount: number;
  refBy: string;
};

export type IncomingPaymentAllocation = {
  lineId: number;
  selected: boolean;
  invoiceNumber: string;
  location: string;
  amount: number;
};

export type IncomingPaymentDetails = {
  partnerType: "Customer" | "Supplier";
  partnerCode: string;
  phone: string;
  street: string;
  block: string;
  city: string;
  zipCode: string;
  salesOrderNumber: string;
  documentDueDate: string;
  paymentOnAccount: number;
  allocations: IncomingPaymentAllocation[];
  payments: SalesOrderPayment[];
  remarks: string;
};

export type ARCreditNoteRow = {
  lineId: number;
  action: string;
  salesEmployee: string;
  deliveryOrderNumber: string;
};

export type ARCreditNoteDetails = {
  customerCode: string;
  phone: string;
  street: string;
  block: string;
  city: string;
  zipCode: string;
  gstin: string;
  invoiceId: string;
  serialNumber: string;
  deliveryDate: string;
  placeOfSupply: string;
  gstType: string;
  transactionType: string;
  registerMode: "ARCreditNote";
  salesEmployee: string;
  rows: ARCreditNoteRow[];
  financeType: string;
  financeNumber: string;
  creditType: string;
  returnType: string;
  approvedBy: string;
  indicator: string;
  export: boolean;
  totalBeforeDiscount: number;
  discountPercent: number;
  discountAmount: number;
  rounding: number;
  tax: number;
  total: number;
  financeDownPayment: number;
  tcs: number;
  eInvoice: boolean;
  remarks: string;
};

export type GRPORow = {
  lineId: number;
  itemCode: string;
  itemName: string;
  quantity: number;
  unitCost: number;
  taxCode: string;
  warehouse: string;
  taxPercent?: number;
  cashDiscount?: number;
  discount1?: number;
  discount2?: number;
  discount3?: number;
  discount4?: number;
  branchStock?: number;
  warehouseStock?: number;
  baseKey?: string;
  baseLine?: string;
  baseType?: string;
};

export type GRPODetails = {
  supplierCode: string;
  phone: string;
  street: string;
  block: string;
  city: string;
  zipCode: string;
  shipFrom: string;
  grnNumber: string;
  serialNumber: string;
  gstNumber: string;
  receivedDate: string;
  supplierInvoiceDate: string;
  registerMode: "GRPO";
  rows: GRPORow[];
  totalQuantity: number;
  vendorReference: string;
  totalBeforeDiscount: number;
  freight: number;
  discountPercent: number;
  discountAmount: number;
  rounding: number;
  tax: number;
  total: number;
  remarks: string;
};

export type GoodsReturnDetails = Omit<GRPODetails, "registerMode"> & {
  registerMode: "GoodsReturn";
  indicator: string;
};

export type APInvoiceDetails = Omit<GRPODetails, "registerMode" | "grnNumber"> & {
  registerMode: "APInvoice";
  transactionType: "GST Tax Invoice" | "Bill of Supply" | "Export Invoice";
  appliedAmount: number;
  balanceDue: number;
};

export type APCreditNoteDetails = Omit<
  APInvoiceDetails,
  "registerMode" | "appliedAmount" | "balanceDue"
> & {
  registerMode: "APCreditNote";
  indicator: "Default" | "Information" | "Warning";
  eInvoice: boolean;
};

export type StockTransferRow = {
  lineId: number;
  itemCode: string;
  itemName: string;
  inStock: number;
  quantity: number;
  baseEntry?: string;
  baseLine?: string;
};

export type StockTransferSerialNumber = {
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

export type StockTransferSerialAllocation = {
  rowNo: number;
  lineNo: string;
  itemCode: string;
  itemName: string;
  whsCode: string;
  requiredQuantity: number;
  allocatedQuantity: number;
  manageMethod: number;
  baseLineNo: string;
  dsDocEntry: string;
  binEntry?: string;
  serialNumbers: StockTransferSerialNumber[];
};

export type StockTransferDetails = {
  supplierCode: string;
  name: string;
  fromWarehouse: string;
  toWarehouse: string;
  inTransitDocumentNumber: string;
  postingDate: string;
  documentDate: string;
  serialNumber: string;
  rows: StockTransferRow[];
  serialAllocations?: StockTransferSerialAllocation[];
  modeOfTransport: string;
  mobileNumber: string;
  licenseNumber: string;
  vehicleNumber: string;
  driverName: string;
  remarks: string;
};

export type GoodsReceiptRow = {
  lineId: number;
  itemCode: string;
  itemName: string;
  quantity: number;
  unitCost: number;
  warehouse: string;
  inStock?: number;
  branchStock?: string;
  baseKey?: string;
  baseLine?: string;
  serialNo?: string;
};

export type GoodsReceiptDetails = {
  supplierCode: string;
  supplierName: string;
  grNumber: string;
  serialNumber: string;
  postingDate: string;
  documentDate: string;
  rows: GoodsReceiptRow[];
  total: number;
  reference: string;
  remarks: string;
  docEntry?: string;
  docNum?: string;
  serialAllocations?: StockTransferSerialAllocation[];
};

export type DamageStockRow = {
  lineId: number;
  itemCode: string;
  itemName: string;
  inStock?: number;
  quantity: number;
  status: "Damaged" | "Pending" | "Approved" | "Written off";
  rawStatus?: string;
  serialNo?: string;
  complaintNo?: string;
  complaintDate?: string;
  returnDate?: string;
  reason?: string;
  baseEntry?: string;
  baseLine?: string;
  visOrder?: string;
};

export type DamageStockDetails = {
  supplierCode: string;
  name: string;
  fromWarehouse: string;
  toWarehouse: string;
  brand: string;
  postingDate: string;
  documentDate: string;
  serialNumber: string;
  rows: DamageStockRow[];
  serialAllocations?: StockTransferSerialAllocation[];
  remarks: string;
  reference: string;
};

export type DepositDetails = {
  ledger: string;
  amount: number;
  ledgerBalance: number;
  paymentMode: "Cash" | "Cheque" | "Card" | "UPI";
  documentNumber: string;
  depositDate: string;
  glAccount: string;
  remarks: string;
};

export type InventoryCountRow = {
  lineId: number;
  itemCode: string;
  itemName: string;
  systemQuantity: number;
  countedQuantity: number;
};

export type InventoryCountDetails = {
  countDate: string;
  countTime: string;
  godownCode: string;
  documentNumber: string;
  postingDate: string;
  documentDate: string;
  rows: InventoryCountRow[];
  remarks: string;
};

export type SalesOrderDetails = {
  customerCode: string;
  phone: string;
  customerBalance: number;
  street: string;
  block: string;
  city: string;
  zipCode: string;
  gstin: string;
  panNumber: string;
  placeOfSupply: string;
  gstType: string;
  salesEmployee: string;
  deliveryDate: string;
  deliveryAddress: string;
  deliveryPinCode: string;
  paymentMode: string;
  exchange: boolean;
  exchangeAmount: number;
  financeType: string;
  financeNumber: string;
  creditType: string;
  approvedBy: string;
  financeDownPayment: number;
  rounding: number;
  tcsPercent: number;
  discountPercent: number;
  taxPercent: number;
  payments: SalesOrderPayment[];
  remarks: string;
  items: SalesOrderItem[];
};

export type BusinessTransaction = {
  id: string;
  party: string;
  amount: number;
  date: string;
  status: string;
  reference: string;
  details: string;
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
};

export type CreateBusinessTransactionInput = Pick<
  BusinessTransaction,
  "party" | "amount" | "date" | "reference" | "details"
> & {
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
};
