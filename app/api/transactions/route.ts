import { addTransaction, getTransactions } from "@/services/transactions";
import type {
  CreateBusinessTransactionInput,
  ARCreditNoteDetails,
  CashBillDetails,
  GRPODetails,
  GoodsReturnDetails,
  APInvoiceDetails,
  APCreditNoteDetails,
  StockTransferDetails,
  GoodsReceiptDetails,
  DamageStockDetails,
  DepositDetails,
  InventoryCountDetails,
  IncomingPaymentDetails,
  SalesInvoiceDetails,
  SalesOrderDetails,
  SalesOrderItem,
  SalesOrderPayment,
  TransactionKind,
} from "@/types/pos";

const transactionKinds: TransactionKind[] = [
  "invoice",
  "cash-bill",
  "incoming-payment",
  "ar-credit-note",
  "sales-quotation",
  "sales-order",
  "grpo",
  "goods-return",
  "ap-invoice",
  "ap-credit-note",
  "stock-transfer",
  "goods-receipt",
  "damage-stock",
  "deposit",
  "inventory-count",
  "sales-return",
];

function isTransactionKind(value: string | null): value is TransactionKind {
  return transactionKinds.some((kind) => kind === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T12:00:00`)) &&
    new Date(`${value}T12:00:00`).toISOString().slice(0, 10) === value;
}

function isOneOf(
  value: unknown,
  options: readonly string[],
): value is string {
  return typeof value === "string" && options.includes(value);
}

function isAPCreditTransactionType(
  value: unknown,
): value is APCreditNoteDetails["transactionType"] {
  return value === "GST Tax Invoice" ||
    value === "Bill of Supply" ||
    value === "Export Invoice";
}

function isAPCreditIndicator(
  value: unknown,
): value is APCreditNoteDetails["indicator"] {
  return value === "Default" || value === "Information" || value === "Warning";
}

function parsePayments(value: unknown): SalesOrderPayment[] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const payments: SalesOrderPayment[] = [];
  for (const payment of value) {
    if (
      !isRecord(payment) ||
      !isOneOf(payment.mode, ["Cash", "UPI", "Card", "Credit", "Cheque", "Bank Transfer"]) ||
      typeof payment.amount !== "number" ||
      !Number.isFinite(payment.amount) ||
      payment.amount <= 0 ||
      payment.amount > 1_000_000_000 ||
      typeof payment.reference !== "string" ||
      payment.reference.length > 100
    ) {
      return null;
    }
    payments.push({
      mode: payment.mode,
      amount: payment.amount,
      reference: payment.reference.trim(),
    });
  }
  return payments;
}

function parseSalesInvoice(value: unknown): SalesInvoiceDetails | null {
  if (
    !isRecord(value) ||
    typeof value.salesOrderNumber !== "string" ||
    value.salesOrderNumber.length > 50 ||
    !isOneOf(value.transactionType, ["Sales Invoice", "Cash Bill"]) ||
    !isOneOf(value.invoiceType, ["GST Tax Invoice", "Bill of Supply", "Export Invoice"]) ||
    typeof value.serialNumber !== "string" ||
    value.serialNumber.length > 50 ||
    typeof value.chosenInvoiceNumber !== "string" ||
    value.chosenInvoiceNumber.length > 50 ||
    typeof value.appliedAmount !== "number" ||
    !Number.isFinite(value.appliedAmount) ||
    value.appliedAmount < 0 ||
    value.appliedAmount > 1_000_000_000 ||
    typeof value.refBy !== "string" ||
    value.refBy.length > 100 ||
    typeof value.warrantyIncluded !== "boolean" ||
    typeof value.export !== "boolean" ||
    typeof value.delivery !== "boolean"
  ) {
    return null;
  }
  return {
    salesOrderNumber: value.salesOrderNumber.trim(),
    transactionType: value.transactionType,
    invoiceType: value.invoiceType,
    serialNumber: value.serialNumber.trim(),
    chosenInvoiceNumber: value.chosenInvoiceNumber.trim(),
    appliedAmount: value.appliedAmount,
    refBy: value.refBy.trim(),
    warrantyIncluded: value.warrantyIncluded,
    export: value.export,
    delivery: value.delivery,
  };
}

function parseCashBill(value: unknown): CashBillDetails | null {
  if (
    !isRecord(value) ||
    typeof value.serialNumber !== "string" ||
    value.serialNumber.length > 50 ||
    typeof value.appliedAmount !== "number" ||
    !Number.isFinite(value.appliedAmount) ||
    value.appliedAmount < 0 ||
    value.appliedAmount > 1_000_000_000 ||
    typeof value.refBy !== "string" ||
    value.refBy.length > 100
  ) {
    return null;
  }
  return {
    serialNumber: value.serialNumber.trim(),
    appliedAmount: value.appliedAmount,
    refBy: value.refBy.trim(),
  };
}

function parseIncomingPayment(value: unknown): IncomingPaymentDetails | null {
  if (
    !isRecord(value) ||
    !isOneOf(value.partnerType, ["Customer", "Supplier"]) ||
    ["partnerCode", "phone", "street", "block", "city", "zipCode", "salesOrderNumber", "remarks"]
      .some((field) => typeof value[field] !== "string" || value[field].length > 500) ||
    !isValidDate(value.documentDueDate) ||
    typeof value.paymentOnAccount !== "number" ||
    !Number.isFinite(value.paymentOnAccount) ||
    value.paymentOnAccount < 0 ||
    value.paymentOnAccount > 1_000_000_000 ||
    !Array.isArray(value.allocations) ||
    value.allocations.length > 50
  ) {
    return null;
  }

  const payments = parsePayments(value.payments);
  if (!payments || payments.length === 0 || payments.some((payment) => payment.mode === "Credit")) {
    return null;
  }
  const allocations: IncomingPaymentDetails["allocations"] = [];
  const allocationIds = new Set<number>();
  for (const allocation of value.allocations) {
    if (
      !isRecord(allocation) ||
      typeof allocation.lineId !== "number" ||
      !Number.isInteger(allocation.lineId) ||
      allocation.lineId < 1 ||
      typeof allocation.selected !== "boolean" ||
      typeof allocation.invoiceNumber !== "string" ||
      allocation.invoiceNumber.length > 50 ||
      typeof allocation.location !== "string" ||
      allocation.location.length > 80 ||
      typeof allocation.amount !== "number" ||
      !Number.isFinite(allocation.amount) ||
      allocation.amount < 0 ||
      allocation.amount > 1_000_000_000
    ) {
      return null;
    }
    if (
      allocationIds.has(allocation.lineId) ||
      (allocation.selected &&
        (allocation.invoiceNumber.trim().length === 0 || allocation.amount <= 0))
    ) {
      return null;
    }
    allocationIds.add(allocation.lineId);
    allocations.push({
      lineId: allocation.lineId,
      selected: allocation.selected,
      invoiceNumber: allocation.invoiceNumber.trim(),
      location: allocation.location.trim(),
      amount: allocation.amount,
    });
  }

  const paymentTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const allocationTotal = allocations
    .filter((allocation) => allocation.selected)
    .reduce((sum, allocation) => sum + allocation.amount, 0);
  if (value.paymentOnAccount + allocationTotal > paymentTotal + 0.01) return null;

  return {
    partnerType: value.partnerType,
    partnerCode: value.partnerCode.trim(),
    phone: value.phone.trim(),
    street: value.street.trim(),
    block: value.block.trim(),
    city: value.city.trim(),
    zipCode: value.zipCode.trim(),
    salesOrderNumber: value.salesOrderNumber.trim(),
    documentDueDate: value.documentDueDate,
    paymentOnAccount: value.paymentOnAccount,
    allocations,
    payments,
    remarks: value.remarks.trim(),
  };
}

function parseARCreditNote(value: unknown): ARCreditNoteDetails | null {
  if (
    !isRecord(value) ||
    ["customerCode", "phone", "street", "block", "city", "zipCode", "gstin", "invoiceId", "serialNumber", "placeOfSupply", "gstType", "transactionType", "salesEmployee", "financeType", "financeNumber", "creditType", "returnType", "approvedBy", "indicator", "remarks"]
      .some((field) => typeof value[field] !== "string" || value[field].length > (field === "remarks" ? 500 : 150)) ||
    value.invoiceId.trim().length === 0 ||
    value.registerMode !== "ARCreditNote" ||
    !isValidDate(value.deliveryDate) ||
    !isOneOf(value.gstType, ["Registered", "Unregistered", "Consumer"]) ||
    !isOneOf(value.transactionType, ["GST Tax Invoice", "Bill of Supply", "Export Invoice"]) ||
    !isOneOf(value.financeType, ["None", "Consumer finance", "Bank finance"]) ||
    !isOneOf(value.creditType, ["Credit", "Cash"]) ||
    !isOneOf(value.returnType, ["Sales Return", "Damaged", "Wrong item", "Other"]) ||
    !isOneOf(value.indicator, ["Default", "Information", "Warning"]) ||
    typeof value.export !== "boolean" ||
    typeof value.eInvoice !== "boolean" ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 50
  ) {
    return null;
  }

  const numericFields = [
    "totalBeforeDiscount",
    "discountPercent",
    "discountAmount",
    "rounding",
    "tax",
    "total",
    "financeDownPayment",
    "tcs",
  ] as const;
  if (
    numericFields.some((field) =>
      typeof value[field] !== "number" || !Number.isFinite(value[field]),
    ) ||
    value.totalBeforeDiscount <= 0 ||
    value.totalBeforeDiscount > 1_000_000_000 ||
    value.discountPercent < 0 ||
    value.discountPercent > 100 ||
    value.discountAmount < 0 ||
    value.discountAmount > 1_000_000_000 ||
    Math.abs(value.rounding) > 100_000 ||
    value.tax < 0 ||
    value.tax > 1_000_000_000 ||
    value.total <= 0 ||
    value.total > 1_000_000_000 ||
    value.financeDownPayment < 0 ||
    value.financeDownPayment > 1_000_000_000 ||
    value.tcs < 0 ||
    value.tcs > 1_000_000_000
  ) {
    return null;
  }

  const rows: ARCreditNoteDetails["rows"] = [];
  const lineIds = new Set<number>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      !isOneOf(row.action, ["Return", "Exchange", "Credit"]) ||
      typeof row.salesEmployee !== "string" ||
      row.salesEmployee.length > 80 ||
      typeof row.deliveryOrderNumber !== "string" ||
      row.deliveryOrderNumber.length > 50 ||
      lineIds.has(row.lineId)
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    rows.push({
      lineId: row.lineId,
      action: row.action,
      salesEmployee: row.salesEmployee.trim(),
      deliveryOrderNumber: row.deliveryOrderNumber.trim(),
    });
  }

  const expectedDiscount = Math.round(value.totalBeforeDiscount * value.discountPercent) / 100;
  const expectedTotal = Math.round(
    (value.totalBeforeDiscount - expectedDiscount + value.rounding + value.tax + value.tcs) * 100,
  ) / 100;
  if (
    Math.abs(value.discountAmount - expectedDiscount) > 0.01 ||
    Math.abs(value.total - expectedTotal) > 0.01
  ) {
    return null;
  }

  return {
    customerCode: value.customerCode.trim(),
    phone: value.phone.trim(),
    street: value.street.trim(),
    block: value.block.trim(),
    city: value.city.trim(),
    zipCode: value.zipCode.trim(),
    gstin: value.gstin.trim(),
    invoiceId: value.invoiceId.trim(),
    serialNumber: value.serialNumber.trim(),
    deliveryDate: value.deliveryDate,
    placeOfSupply: value.placeOfSupply.trim(),
    gstType: value.gstType,
    transactionType: value.transactionType,
    registerMode: "ARCreditNote",
    salesEmployee: value.salesEmployee.trim(),
    rows,
    financeType: value.financeType,
    financeNumber: value.financeNumber.trim(),
    creditType: value.creditType,
    returnType: value.returnType,
    approvedBy: value.approvedBy.trim(),
    indicator: value.indicator,
    export: value.export,
    totalBeforeDiscount: value.totalBeforeDiscount,
    discountPercent: value.discountPercent,
    discountAmount: value.discountAmount,
    rounding: value.rounding,
    tax: value.tax,
    total: value.total,
    financeDownPayment: value.financeDownPayment,
    tcs: value.tcs,
    eInvoice: value.eInvoice,
    remarks: value.remarks.trim(),
  };
}

function parseGRPO(value: unknown): GRPODetails | null {
  const textFields = [
    "supplierCode",
    "phone",
    "street",
    "block",
    "city",
    "zipCode",
    "shipFrom",
    "grnNumber",
    "serialNumber",
    "gstNumber",
    "registerMode",
    "vendorReference",
    "remarks",
  ] as const;
  if (
    !isRecord(value) ||
    textFields.some((field) =>
      typeof value[field] !== "string" ||
      value[field].length > (field === "remarks" ? 500 : 150),
    ) ||
    value.registerMode !== "GRPO" ||
    !isValidDate(value.receivedDate) ||
    !isValidDate(value.supplierInvoiceDate) ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 50
  ) {
    return null;
  }

  const rows: GRPODetails["rows"] = [];
  const lineIds = new Set<number>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      typeof row.itemCode !== "string" ||
      row.itemCode.trim().length === 0 ||
      row.itemCode.length > 50 ||
      typeof row.itemName !== "string" ||
      row.itemName.trim().length === 0 ||
      row.itemName.length > 120 ||
      typeof row.quantity !== "number" ||
      !Number.isFinite(row.quantity) ||
      row.quantity <= 0 ||
      row.quantity > 1_000_000 ||
      typeof row.unitCost !== "number" ||
      !Number.isFinite(row.unitCost) ||
      row.unitCost < 0 ||
      row.unitCost > 1_000_000_000 ||
      !isOneOf(row.taxCode, ["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]) ||
      !isOneOf(row.warehouse, ["Main", "Branch", "Supplier warehouse"]) ||
      lineIds.has(row.lineId)
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    rows.push({
      lineId: row.lineId,
      itemCode: row.itemCode.trim(),
      itemName: row.itemName.trim(),
      quantity: row.quantity,
      unitCost: row.unitCost,
      taxCode: row.taxCode,
      warehouse: row.warehouse,
    });
  }

  const numericFields = [
    "totalQuantity",
    "totalBeforeDiscount",
    "freight",
    "discountPercent",
    "discountAmount",
    "rounding",
    "tax",
    "total",
  ] as const;
  if (
    numericFields.some((field) =>
      typeof value[field] !== "number" || !Number.isFinite(value[field]),
    ) ||
    value.totalQuantity <= 0 ||
    value.totalQuantity > 1_000_000_000 ||
    value.totalBeforeDiscount <= 0 ||
    value.totalBeforeDiscount > 1_000_000_000 ||
    value.freight < 0 ||
    value.freight > 1_000_000_000 ||
    value.discountPercent < 0 ||
    value.discountPercent > 100 ||
    value.discountAmount < 0 ||
    value.discountAmount > 1_000_000_000 ||
    Math.abs(value.rounding) > 100_000 ||
    value.tax < 0 ||
    value.tax > 1_000_000_000 ||
    value.total <= 0 ||
    value.total > 1_000_000_000
  ) {
    return null;
  }

  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const subtotal = Math.round(
    rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100,
  ) / 100;
  const discountAmount = Math.round(subtotal * value.discountPercent) / 100;
  const tax = Math.round(rows.reduce((sum, row) => {
    const taxRate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
    const lineSubtotal = row.quantity * row.unitCost;
    return sum + (lineSubtotal - lineSubtotal * value.discountPercent / 100) * taxRate / 100;
  }, 0) * 100) / 100;
  const total = Math.round(
    (subtotal - discountAmount + value.freight + value.rounding + tax) * 100,
  ) / 100;
  if (
    Math.abs(value.totalQuantity - totalQuantity) > 0.01 ||
    Math.abs(value.totalBeforeDiscount - subtotal) > 0.01 ||
    Math.abs(value.discountAmount - discountAmount) > 0.01 ||
    Math.abs(value.tax - tax) > 0.01 ||
    Math.abs(value.total - total) > 0.01
  ) {
    return null;
  }

  return {
    supplierCode: value.supplierCode.trim(),
    phone: value.phone.trim(),
    street: value.street.trim(),
    block: value.block.trim(),
    city: value.city.trim(),
    zipCode: value.zipCode.trim(),
    shipFrom: value.shipFrom.trim(),
    grnNumber: value.grnNumber.trim(),
    serialNumber: value.serialNumber.trim(),
    gstNumber: value.gstNumber.trim(),
    receivedDate: value.receivedDate,
    supplierInvoiceDate: value.supplierInvoiceDate,
    registerMode: "GRPO",
    rows,
    totalQuantity,
    vendorReference: value.vendorReference.trim(),
    totalBeforeDiscount: subtotal,
    freight: value.freight,
    discountPercent: value.discountPercent,
    discountAmount,
    rounding: value.rounding,
    tax,
    total,
    remarks: value.remarks.trim(),
  };
}

function parseGoodsReturn(value: unknown): GoodsReturnDetails | null {
  if (
    !isRecord(value) ||
    typeof value.indicator !== "string" ||
    value.indicator.length > 80 ||
    !isOneOf(value.indicator, ["Default", "Information", "Warning"]) ||
    value.registerMode !== "GoodsReturn"
  ) {
    return null;
  }
  const details = parseGRPO({ ...value, registerMode: "GRPO" });
  if (!details) return null;
  return {
    ...details,
    registerMode: "GoodsReturn",
    indicator: value.indicator,
  };
}

function parseAPInvoice(value: unknown): APInvoiceDetails | null {
  if (
    !isRecord(value) ||
    value.registerMode !== "APInvoice" ||
    !isOneOf(value.transactionType, ["GST Tax Invoice", "Bill of Supply", "Export Invoice"]) ||
    typeof value.appliedAmount !== "number" ||
    !Number.isFinite(value.appliedAmount) ||
    value.appliedAmount < 0 ||
    typeof value.balanceDue !== "number" ||
    !Number.isFinite(value.balanceDue) ||
    value.balanceDue < 0
  ) {
    return null;
  }
  const details = parseGRPO({ ...value, grnNumber: "", registerMode: "GRPO" });
  if (!details || value.appliedAmount > details.total + 0.01) return null;
  const balanceDue = Math.round((details.total - value.appliedAmount) * 100) / 100;
  if (Math.abs(value.balanceDue - balanceDue) > 0.01) return null;
  return {
    supplierCode: details.supplierCode,
    phone: details.phone,
    street: details.street,
    block: details.block,
    city: details.city,
    zipCode: details.zipCode,
    shipFrom: details.shipFrom,
    serialNumber: details.serialNumber,
    gstNumber: details.gstNumber,
    receivedDate: details.receivedDate,
    supplierInvoiceDate: details.supplierInvoiceDate,
    registerMode: "APInvoice",
    rows: details.rows,
    totalQuantity: details.totalQuantity,
    vendorReference: details.vendorReference,
    totalBeforeDiscount: details.totalBeforeDiscount,
    freight: details.freight,
    discountPercent: details.discountPercent,
    discountAmount: details.discountAmount,
    rounding: details.rounding,
    tax: details.tax,
    total: details.total,
    remarks: details.remarks,
    transactionType: value.transactionType,
    appliedAmount: value.appliedAmount,
    balanceDue,
  };
}

function parseAPCreditNote(value: unknown): APCreditNoteDetails | null {
  if (
    !isRecord(value) ||
    value.registerMode !== "APCreditNote" ||
    !isAPCreditTransactionType(value.transactionType) ||
    !isAPCreditIndicator(value.indicator) ||
    typeof value.eInvoice !== "boolean"
  ) {
    return null;
  }
  const details = parseGRPO({ ...value, grnNumber: "", registerMode: "GRPO" });
  if (!details) return null;
  return {
    supplierCode: details.supplierCode,
    phone: details.phone,
    street: details.street,
    block: details.block,
    city: details.city,
    zipCode: details.zipCode,
    shipFrom: details.shipFrom,
    serialNumber: details.serialNumber,
    gstNumber: details.gstNumber,
    receivedDate: details.receivedDate,
    supplierInvoiceDate: details.supplierInvoiceDate,
    registerMode: "APCreditNote",
    transactionType: value.transactionType,
    rows: details.rows,
    totalQuantity: details.totalQuantity,
    vendorReference: details.vendorReference,
    totalBeforeDiscount: details.totalBeforeDiscount,
    freight: details.freight,
    discountPercent: details.discountPercent,
    discountAmount: details.discountAmount,
    rounding: details.rounding,
    tax: details.tax,
    total: details.total,
    remarks: details.remarks,
    indicator: value.indicator,
    eInvoice: value.eInvoice,
  };
}

function parseStockTransfer(value: unknown): StockTransferDetails | null {
  if (
    !isRecord(value) ||
    ["supplierCode", "name", "inTransitDocumentNumber", "serialNumber", "modeOfTransport", "mobileNumber", "licenseNumber", "vehicleNumber", "driverName", "remarks"]
      .some((field) => typeof value[field] !== "string" || value[field].length > (field === "remarks" ? 500 : 150)) ||
    !isOneOf(value.fromWarehouse, ["TCR1-EGD", "TCR1-JMJ", "Main", "Branch"]) ||
    !isOneOf(value.toWarehouse, ["TCR1-EGD", "TCR1-JMJ", "Main", "Branch"]) ||
    value.fromWarehouse === value.toWarehouse ||
    !isValidDate(value.postingDate) ||
    !isValidDate(value.documentDate) ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 50
  ) {
    return null;
  }

  const rows: StockTransferDetails["rows"] = [];
  const lineIds = new Set<number>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      lineIds.has(row.lineId) ||
      typeof row.itemCode !== "string" ||
      row.itemCode.trim().length === 0 ||
      row.itemCode.length > 50 ||
      typeof row.itemName !== "string" ||
      row.itemName.trim().length === 0 ||
      row.itemName.length > 120 ||
      typeof row.quantity !== "number" ||
      !Number.isFinite(row.quantity) ||
      row.quantity <= 0 ||
      row.quantity > 1_000_000
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    rows.push({
      lineId: row.lineId,
      itemCode: row.itemCode.trim(),
      itemName: row.itemName.trim(),
      quantity: row.quantity,
    });
  }

  return {
    supplierCode: value.supplierCode.trim(),
    name: value.name.trim(),
    fromWarehouse: value.fromWarehouse,
    toWarehouse: value.toWarehouse,
    inTransitDocumentNumber: value.inTransitDocumentNumber.trim(),
    postingDate: value.postingDate,
    documentDate: value.documentDate,
    serialNumber: value.serialNumber.trim(),
    rows,
    modeOfTransport: value.modeOfTransport.trim(),
    mobileNumber: value.mobileNumber.trim(),
    licenseNumber: value.licenseNumber.trim(),
    vehicleNumber: value.vehicleNumber.trim(),
    driverName: value.driverName.trim(),
    remarks: value.remarks.trim(),
  };
}

function parseGoodsReceipt(value: unknown): GoodsReceiptDetails | null {
  if (
    !isRecord(value) ||
    ["supplierCode", "supplierName", "grNumber", "serialNumber", "reference", "remarks"]
      .some((field) => typeof value[field] !== "string" || value[field].length > (field === "remarks" ? 500 : 150)) ||
    value.supplierName.trim().length < 2 ||
    !isValidDate(value.postingDate) ||
    !isValidDate(value.documentDate) ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 50
  ) {
    return null;
  }

  const rows: GoodsReceiptDetails["rows"] = [];
  const lineIds = new Set<number>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      lineIds.has(row.lineId) ||
      typeof row.itemCode !== "string" ||
      row.itemCode.trim().length === 0 ||
      row.itemCode.length > 50 ||
      typeof row.itemName !== "string" ||
      row.itemName.trim().length === 0 ||
      row.itemName.length > 120 ||
      typeof row.quantity !== "number" ||
      !Number.isFinite(row.quantity) ||
      row.quantity <= 0 ||
      row.quantity > 1_000_000 ||
      typeof row.unitCost !== "number" ||
      !Number.isFinite(row.unitCost) ||
      row.unitCost < 0 ||
      row.unitCost > 1_000_000_000 ||
      !isOneOf(row.warehouse, ["TCR1-EGD", "TCR1-JMJ", "Main", "Branch"])
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    rows.push({
      lineId: row.lineId,
      itemCode: row.itemCode.trim(),
      itemName: row.itemName.trim(),
      quantity: row.quantity,
      unitCost: row.unitCost,
      warehouse: row.warehouse,
    });
  }

  const total = Math.round(rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100) / 100;
  if (
    typeof value.total !== "number" ||
    !Number.isFinite(value.total) ||
    value.total <= 0 ||
    value.total > 1_000_000_000 ||
    Math.abs(value.total - total) > 0.01
  ) {
    return null;
  }

  return {
    supplierCode: value.supplierCode.trim(),
    supplierName: value.supplierName.trim(),
    grNumber: value.grNumber.trim(),
    serialNumber: value.serialNumber.trim(),
    postingDate: value.postingDate,
    documentDate: value.documentDate,
    rows,
    total,
    reference: value.reference.trim(),
    remarks: value.remarks.trim(),
  };
}

function parseDamageStock(value: unknown): DamageStockDetails | null {
  if (
    !isRecord(value) ||
    ["supplierCode", "name", "brand", "serialNumber", "remarks", "reference"]
      .some((field) => typeof value[field] !== "string" || value[field].length > (field === "remarks" ? 500 : 150)) ||
    !isOneOf(value.fromWarehouse, ["TCR1-EGD", "TCR1-JMJ", "TCR1-DAM", "Main", "Branch"]) ||
    !isOneOf(value.toWarehouse, ["TCR1-EGD", "TCR1-JMJ", "TCR1-DAM", "Main", "Branch"]) ||
    value.fromWarehouse === value.toWarehouse ||
    !isOneOf(value.brand, ["", "Marketly", "Nandilath", "Fresh Farms", "Other"]) ||
    !isValidDate(value.postingDate) ||
    !isValidDate(value.documentDate) ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 50
  ) {
    return null;
  }

  const rows: DamageStockDetails["rows"] = [];
  const lineIds = new Set<number>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      lineIds.has(row.lineId) ||
      typeof row.itemCode !== "string" ||
      row.itemCode.trim().length === 0 ||
      row.itemCode.length > 50 ||
      typeof row.itemName !== "string" ||
      row.itemName.trim().length === 0 ||
      row.itemName.length > 120 ||
      typeof row.quantity !== "number" ||
      !Number.isFinite(row.quantity) ||
      row.quantity <= 0 ||
      row.quantity > 1_000_000 ||
      !isOneOf(row.status, ["Damaged", "Pending", "Approved", "Written off"])
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    rows.push({
      lineId: row.lineId,
      itemCode: row.itemCode.trim(),
      itemName: row.itemName.trim(),
      quantity: row.quantity,
      status: row.status,
    });
  }

  return {
    supplierCode: value.supplierCode.trim(),
    name: value.name.trim(),
    fromWarehouse: value.fromWarehouse,
    toWarehouse: value.toWarehouse,
    brand: value.brand,
    postingDate: value.postingDate,
    documentDate: value.documentDate,
    serialNumber: value.serialNumber.trim(),
    rows,
    remarks: value.remarks.trim(),
    reference: value.reference.trim(),
  };
}

function parseDeposit(value: unknown): DepositDetails | null {
  if (
    !isRecord(value) ||
    typeof value.ledger !== "string" ||
    value.ledger.trim().length < 2 ||
    value.ledger.length > 120 ||
    typeof value.amount !== "number" ||
    !Number.isFinite(value.amount) ||
    value.amount <= 0 ||
    value.amount > 1_000_000_000 ||
    typeof value.ledgerBalance !== "number" ||
    !Number.isFinite(value.ledgerBalance) ||
    value.ledgerBalance < 0 ||
    value.ledgerBalance > 1_000_000_000 ||
    !isOneOf(value.paymentMode, ["Cash", "Cheque", "Card", "UPI"]) ||
    typeof value.documentNumber !== "string" ||
    value.documentNumber.length > 50 ||
    !isValidDate(value.depositDate) ||
    typeof value.glAccount !== "string" ||
    value.glAccount.length > 120 ||
    typeof value.remarks !== "string" ||
    value.remarks.length > 500
  ) {
    return null;
  }

  return {
    ledger: value.ledger.trim(),
    amount: value.amount,
    ledgerBalance: value.ledgerBalance,
    paymentMode: value.paymentMode,
    documentNumber: value.documentNumber.trim(),
    depositDate: value.depositDate,
    glAccount: value.glAccount.trim(),
    remarks: value.remarks.trim(),
  };
}

function parseInventoryCount(value: unknown): InventoryCountDetails | null {
  if (
    !isRecord(value) ||
    !isValidDate(value.countDate) ||
    typeof value.countTime !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.countTime) ||
    !isOneOf(value.godownCode, ["TCR1-EGD", "TCR1-JMJ", "TCR1-DAM", "Main", "Branch"]) ||
    typeof value.documentNumber !== "string" ||
    value.documentNumber.length > 50 ||
    !isValidDate(value.postingDate) ||
    !isValidDate(value.documentDate) ||
    typeof value.remarks !== "string" ||
    value.remarks.length > 500 ||
    !Array.isArray(value.rows) ||
    value.rows.length === 0 ||
    value.rows.length > 100
  ) {
    return null;
  }

  const rows: InventoryCountDetails["rows"] = [];
  const lineIds = new Set<number>();
  const itemCodes = new Set<string>();
  for (const row of value.rows) {
    if (
      !isRecord(row) ||
      typeof row.lineId !== "number" ||
      !Number.isInteger(row.lineId) ||
      row.lineId < 1 ||
      lineIds.has(row.lineId) ||
      typeof row.itemCode !== "string" ||
      row.itemCode.trim().length === 0 ||
      row.itemCode.length > 50 ||
      itemCodes.has(row.itemCode.trim().toLowerCase()) ||
      typeof row.itemName !== "string" ||
      row.itemName.trim().length === 0 ||
      row.itemName.length > 120 ||
      typeof row.systemQuantity !== "number" ||
      !Number.isFinite(row.systemQuantity) ||
      row.systemQuantity < 0 ||
      row.systemQuantity > 1_000_000 ||
      typeof row.countedQuantity !== "number" ||
      !Number.isFinite(row.countedQuantity) ||
      row.countedQuantity < 0 ||
      row.countedQuantity > 1_000_000
    ) {
      return null;
    }
    lineIds.add(row.lineId);
    itemCodes.add(row.itemCode.trim().toLowerCase());
    rows.push({
      lineId: row.lineId,
      itemCode: row.itemCode.trim(),
      itemName: row.itemName.trim(),
      systemQuantity: row.systemQuantity,
      countedQuantity: row.countedQuantity,
    });
  }

  return {
    countDate: value.countDate,
    countTime: value.countTime,
    godownCode: value.godownCode,
    documentNumber: value.documentNumber.trim(),
    postingDate: value.postingDate,
    documentDate: value.documentDate,
    rows,
    remarks: value.remarks.trim(),
  };
}

function parseSalesOrder(
  value: unknown,
): { details: SalesOrderDetails; amount: number } | null {
  if (!isRecord(value) || !Array.isArray(value.items) || value.items.length === 0 || value.items.length > 50) {
    return null;
  }

  const textFields = [
    "customerCode",
    "phone",
    "street",
    "block",
    "city",
    "zipCode",
    "gstin",
    "panNumber",
    "placeOfSupply",
    "gstType",
    "salesEmployee",
    "deliveryDate",
    "deliveryAddress",
    "deliveryPinCode",
    "paymentMode",
    "financeType",
    "financeNumber",
    "creditType",
    "approvedBy",
    "remarks",
  ] as const;

  if (
    textFields.some(
      (field) =>
        typeof value[field] !== "string" ||
        value[field].length > (field === "remarks" ? 500 : 150),
    ) ||
    typeof value.exchange !== "boolean" ||
    typeof value.exchangeAmount !== "number" ||
    !Number.isFinite(value.exchangeAmount) ||
    value.exchangeAmount < 0 ||
    typeof value.customerBalance !== "number" ||
    !Number.isFinite(value.customerBalance) ||
    value.customerBalance < 0 ||
    value.customerBalance > 1_000_000_000 ||
    typeof value.financeDownPayment !== "number" ||
    !Number.isFinite(value.financeDownPayment) ||
    value.financeDownPayment < 0 ||
    typeof value.rounding !== "number" ||
    !Number.isFinite(value.rounding) ||
    Math.abs(value.rounding) > 100_000 ||
    typeof value.tcsPercent !== "number" ||
    !Number.isFinite(value.tcsPercent) ||
    value.tcsPercent < 0 ||
    value.tcsPercent > 100 ||
    typeof value.discountPercent !== "number" ||
    !Number.isFinite(value.discountPercent) ||
    value.discountPercent < 0 ||
    value.discountPercent > 100 ||
    typeof value.taxPercent !== "number" ||
    !Number.isFinite(value.taxPercent) ||
    value.taxPercent < 0 ||
    value.taxPercent > 100 ||
    !isValidDate(value.deliveryDate) ||
    !isOneOf(value.paymentMode, ["Cash", "UPI", "Card", "Credit", "Cheque", "Bank Transfer", "Split", "Mixed"]) ||
    !isOneOf(value.gstType, ["Registered", "Unregistered", "Consumer"]) ||
    !isOneOf(value.financeType, ["None", "Consumer finance", "Bank finance"]) ||
    !isOneOf(value.creditType, ["Cash", "Credit"])
  ) {
    return null;
  }

  const payments = parsePayments(value.payments);
  if (!payments) return null;

  const items: SalesOrderItem[] = [];
  for (const item of value.items) {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      item.name.trim().length < 1 ||
      item.name.length > 120 ||
      typeof item.quantity !== "number" ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 1_000_000 ||
      typeof item.unitPrice !== "number" ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice < 0 ||
      item.unitPrice > 1_000_000_000 ||
      typeof item.code !== "string" ||
      item.code.length > 50 ||
      !isOneOf(item.action, ["Add", "Exchange", "Free"]) ||
      typeof item.salesEmployee !== "string" ||
      item.salesEmployee.length > 80 ||
      typeof item.deliveryOrderNumber !== "string" ||
      item.deliveryOrderNumber.length > 50 ||
      (item.warehouse !== undefined &&
        (typeof item.warehouse !== "string" || item.warehouse.length > 60)) ||
      (item.taxCode !== undefined &&
        (typeof item.taxCode !== "string" || item.taxCode.length > 60)) ||
      ["mrp", "cumulative", "branchStock", "inStock"].some((field) =>
        item[field] !== undefined &&
        (typeof item[field] !== "number" ||
          !Number.isFinite(item[field]) ||
          item[field] < 0 ||
          item[field] > 1_000_000_000),
      ) ||
      (item.chosenInvoiceNumber !== undefined &&
        (typeof item.chosenInvoiceNumber !== "string" || item.chosenInvoiceNumber.length > 50)) ||
      typeof item.warranty !== "boolean" ||
      !isOneOf(item.invoiceType, ["GST Tax Invoice", "Bill of Supply", "Export Invoice"])
    ) {
      return null;
    }
    items.push({
      name: item.name.trim(),
      code: item.code.trim(),
      action: item.action,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      salesEmployee: item.salesEmployee.trim(),
      deliveryOrderNumber: item.deliveryOrderNumber.trim(),
      ...(typeof item.chosenInvoiceNumber === "string"
        ? { chosenInvoiceNumber: item.chosenInvoiceNumber.trim() }
        : {}),
      warranty: item.warranty,
      invoiceType: item.invoiceType,
      ...(typeof item.warehouse === "string" ? { warehouse: item.warehouse.trim() } : {}),
      ...(typeof item.taxCode === "string" ? { taxCode: item.taxCode.trim() } : {}),
      ...(typeof item.mrp === "number" ? { mrp: item.mrp } : {}),
      ...(typeof item.cumulative === "number" ? { cumulative: item.cumulative } : {}),
      ...(typeof item.branchStock === "number" ? { branchStock: item.branchStock } : {}),
      ...(typeof item.inStock === "number" ? { inStock: item.inStock } : {}),
    });
  }

  const text = (field: (typeof textFields)[number]) => {
    const fieldValue = value[field];
    return typeof fieldValue === "string" ? fieldValue.trim() : "";
  };
  const details: Pick<SalesOrderDetails, (typeof textFields)[number]> = {
    customerCode: text("customerCode"),
    phone: text("phone"),
    street: text("street"),
    block: text("block"),
    city: text("city"),
    zipCode: text("zipCode"),
    gstin: text("gstin"),
    panNumber: text("panNumber"),
    placeOfSupply: text("placeOfSupply"),
    gstType: text("gstType"),
    salesEmployee: text("salesEmployee"),
    deliveryDate: text("deliveryDate"),
    deliveryAddress: text("deliveryAddress"),
    deliveryPinCode: text("deliveryPinCode"),
    paymentMode: text("paymentMode"),
    financeType: text("financeType"),
    financeNumber: text("financeNumber"),
    creditType: text("creditType"),
    approvedBy: text("approvedBy"),
    remarks: text("remarks"),
  };
  const salesOrder: SalesOrderDetails = {
    ...details,
    customerBalance: value.customerBalance,
    exchange: value.exchange,
    exchangeAmount: value.exchangeAmount,
    financeDownPayment: value.financeDownPayment,
    rounding: value.rounding,
    tcsPercent: value.tcsPercent,
    discountPercent: value.discountPercent,
    taxPercent: value.taxPercent,
    payments,
    items,
  };
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const discountedSubtotal =
    subtotal * (1 - salesOrder.discountPercent / 100);
  const total = Math.round(
    (discountedSubtotal * (1 + salesOrder.taxPercent / 100) *
      (1 + salesOrder.tcsPercent / 100) +
      salesOrder.rounding -
      (salesOrder.exchange ? salesOrder.exchangeAmount : 0)) * 100,
  ) / 100;
  if (
    !Number.isFinite(total) ||
    total <= 0 ||
    payments.reduce((sum, payment) => sum + payment.amount, 0) +
      salesOrder.financeDownPayment > total
  ) return null;

  return { details: salesOrder, amount: total };
}

export function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  if (!isTransactionKind(kind)) {
    return Response.json({ error: "Select a valid transaction type." }, { status: 400 });
  }

  return Response.json(getTransactions(kind));
}

export async function POST(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  if (!isTransactionKind(kind)) {
    return Response.json({ error: "Select a valid transaction type." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    throw error;
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Transaction details are required." }, { status: 400 });
  }

  const input = body as Partial<CreateBusinessTransactionInput>;
  const party = typeof input.party === "string" ? input.party.trim() : "";
  const date = typeof input.date === "string" ? input.date : "";
  const reference = typeof input.reference === "string" ? input.reference : "";
  const details = typeof input.details === "string" ? input.details : "";
  const hasSalesOrderDetails =
    kind === "sales-order" ||
    kind === "sales-quotation" ||
    kind === "invoice" ||
    kind === "cash-bill";
  const salesOrder = hasSalesOrderDetails
    ? parseSalesOrder(input.salesOrder)
    : null;
  const salesInvoice = kind === "invoice"
    ? parseSalesInvoice(input.salesInvoice)
    : null;
  const cashBill = kind === "cash-bill"
    ? parseCashBill(input.cashBill)
    : null;
  const incomingPayment = kind === "incoming-payment"
    ? parseIncomingPayment(input.incomingPayment)
    : null;
  const arCreditNote = kind === "ar-credit-note"
    ? parseARCreditNote(input.arCreditNote)
    : null;
  const grpo = kind === "grpo"
    ? parseGRPO(input.grpo)
    : null;
  const goodsReturn = kind === "goods-return"
    ? parseGoodsReturn(input.goodsReturn)
    : null;
  const apInvoice = kind === "ap-invoice"
    ? parseAPInvoice(input.apInvoice)
    : null;
  const apCreditNote = kind === "ap-credit-note"
    ? parseAPCreditNote(input.apCreditNote)
    : null;
  const stockTransfer = kind === "stock-transfer"
    ? parseStockTransfer(input.stockTransfer)
    : null;
  const goodsReceipt = kind === "goods-receipt"
    ? parseGoodsReceipt(input.goodsReceipt)
    : null;
  const damageStock = kind === "damage-stock"
    ? parseDamageStock(input.damageStock)
    : null;
  const deposit = kind === "deposit" ? parseDeposit(input.deposit) : null;
  const inventoryCount = kind === "inventory-count"
    ? parseInventoryCount(input.inventoryCount)
    : null;

  if (party.length < 2) {
    return Response.json({ error: "Enter a name with at least 2 characters." }, { status: 400 });
  }

  if (
    typeof input.amount !== "number" ||
    !Number.isFinite(input.amount) ||
    input.amount < 0 ||
    (input.amount === 0 && kind !== "inventory-count")
  ) {
    return Response.json({ error: "Enter a valid amount greater than zero." }, { status: 400 });
  }

  if (
    kind === "inventory-count" &&
    (!inventoryCount ||
      inventoryCount.postingDate !== date ||
      inventoryCount.godownCode !== party ||
      Math.abs(
        input.amount -
        inventoryCount.rows.reduce((sum, row) => sum + row.countedQuantity, 0),
      ) > 0.01)
  ) {
    return Response.json(
      { error: "Check the godown, count details, dates, items, and counted quantities." },
      { status: 400 },
    );
  }

  if (
    kind === "inventory-count" &&
    inventoryCount?.documentNumber &&
    getTransactions("inventory-count").some(
      (record) =>
        record.id.toLowerCase() === inventoryCount.documentNumber.toLowerCase() ||
        record.inventoryCount?.documentNumber.toLowerCase() === inventoryCount.documentNumber.toLowerCase(),
    )
  ) {
    return Response.json({ error: "That inventory count document number is already in use." }, { status: 409 });
  }

  if (!isValidDate(date)) {
    return Response.json({ error: "Choose a valid transaction date." }, { status: 400 });
  }

  if (
    kind === "deposit" &&
    (!deposit || deposit.depositDate !== date || Math.abs(input.amount - deposit.amount) > 0.01 || deposit.ledger !== party)
  ) {
    return Response.json(
      { error: "Check the ledger, amount, balance, payment mode, and deposit date." },
      { status: 400 },
    );
  }

  if (
    kind === "deposit" &&
    deposit?.documentNumber &&
    getTransactions("deposit").some(
      (record) =>
        record.id.toLowerCase() === deposit.documentNumber.toLowerCase() ||
        record.deposit?.documentNumber.toLowerCase() === deposit.documentNumber.toLowerCase(),
    )
  ) {
    return Response.json({ error: "That deposit document number is already in use." }, { status: 409 });
  }

  if (kind === "incoming-payment" && !incomingPayment) {
    return Response.json(
      { error: "Add a valid payment, due date, and allocation details." },
      { status: 400 },
    );
  }

  if (kind === "ar-credit-note" && !arCreditNote) {
    return Response.json(
      { error: "Check the original invoice, return rows, and credit note totals." },
      { status: 400 },
    );
  }

  if (arCreditNote && Math.abs(input.amount - arCreditNote.total) > 0.01) {
    return Response.json(
      { error: "The credit note total does not match its amount summary." },
      { status: 400 },
    );
  }

  if (
    kind === "grpo" &&
    (!grpo || grpo.receivedDate !== date || Math.abs(input.amount - grpo.total) > 0.01)
  ) {
    return Response.json(
      { error: "Check the supplier, received date, item rows, and GRPO totals." },
      { status: 400 },
    );
  }

  if (
    kind === "goods-return" &&
    (!goodsReturn || goodsReturn.receivedDate !== date || Math.abs(input.amount - goodsReturn.total) > 0.01)
  ) {
    return Response.json(
      { error: "Check the supplier, received date, return items, and goods return totals." },
      { status: 400 },
    );
  }

  if (
    kind === "ap-invoice" &&
    (!apInvoice || apInvoice.receivedDate !== date || Math.abs(input.amount - apInvoice.total) > 0.01)
  ) {
    return Response.json(
      { error: "Check the supplier, received date, item rows, applied amount, and AP invoice totals." },
      { status: 400 },
    );
  }

  if (
    kind === "ap-credit-note" &&
    (!apCreditNote || apCreditNote.receivedDate !== date || Math.abs(input.amount - apCreditNote.total) > 0.01)
  ) {
    return Response.json(
      { error: "Check the supplier, received date, credit note rows, and totals." },
      { status: 400 },
    );
  }

  if (
    kind === "stock-transfer" &&
    (!stockTransfer ||
      stockTransfer.postingDate !== date ||
      Math.abs(input.amount - stockTransfer.rows.reduce((sum, row) => sum + row.quantity, 0)) > 0.01)
  ) {
    return Response.json(
      { error: "Check the source and destination warehouses, dates, item rows, and transfer quantities." },
      { status: 400 },
    );
  }

  if (
    kind === "goods-receipt" &&
    (!goodsReceipt ||
      goodsReceipt.postingDate !== date ||
      Math.abs(input.amount - goodsReceipt.total) > 0.01)
  ) {
    return Response.json(
      { error: "Check the supplier, receipt dates, item rows, warehouse codes, and total." },
      { status: 400 },
    );
  }

  if (
    kind === "damage-stock" &&
    (!damageStock ||
      damageStock.postingDate !== date ||
      Math.abs(input.amount - damageStock.rows.reduce((sum, row) => sum + row.quantity, 0)) > 0.01)
  ) {
    return Response.json(
      { error: "Check the warehouses, dates, item rows, damage statuses, and quantities." },
      { status: 400 },
    );
  }

  if (
    incomingPayment &&
    Math.abs(
      input.amount -
      incomingPayment.payments.reduce((sum, payment) => sum + payment.amount, 0),
    ) > 0.01
  ) {
    return Response.json(
      { error: "The payment total does not match the payment rows." },
      { status: 400 },
    );
  }

  if (
    hasSalesOrderDetails &&
    (!salesOrder ||
      (kind === "invoice" && !salesInvoice) ||
      (kind === "cash-bill" && (
        !cashBill ||
        salesOrder.details.items.some((item) =>
          typeof item.warehouse !== "string" ||
          typeof item.taxCode !== "string" ||
          typeof item.mrp !== "number" ||
          typeof item.cumulative !== "number" ||
          typeof item.branchStock !== "number" ||
          typeof item.inStock !== "number" ||
          Math.abs(item.cumulative - item.quantity * item.unitPrice) > 0.01,
        )
      )))
  ) {
    return Response.json(
      { error: "Add at least one valid item and check the sales order details." },
      { status: 400 },
    );
  }

  if (salesOrder && Math.abs(input.amount - salesOrder.amount) > 0.01) {
    return Response.json(
      { error: "The order total does not match its items and adjustments." },
      { status: 400 },
    );
  }

  if (
    (kind === "invoice" || kind === "cash-bill") &&
    salesOrder &&
    (salesInvoice || cashBill) &&
    (salesInvoice?.appliedAmount ?? cashBill?.appliedAmount ?? 0) +
      salesOrder.details.financeDownPayment +
      salesOrder.details.payments.reduce((sum, payment) => sum + payment.amount, 0) >
      salesOrder.amount + 0.01
  ) {
    return Response.json(
      { error: "Payments, advance applied, and finance down payment cannot exceed the invoice total." },
      { status: 400 },
    );
  }

  const transaction = addTransaction(kind, {
    party,
    amount: salesOrder?.amount ?? input.amount,
    date,
    reference,
    details,
    ...(salesOrder ? { salesOrder: salesOrder.details } : {}),
    ...(salesInvoice ? { salesInvoice } : {}),
    ...(cashBill ? { cashBill } : {}),
    ...(incomingPayment ? { incomingPayment } : {}),
    ...(arCreditNote ? { arCreditNote } : {}),
    ...(grpo ? { grpo } : {}),
    ...(goodsReturn ? { goodsReturn } : {}),
    ...(apInvoice ? { apInvoice } : {}),
    ...(apCreditNote ? { apCreditNote } : {}),
    ...(stockTransfer ? { stockTransfer } : {}),
    ...(goodsReceipt ? { goodsReceipt } : {}),
    ...(damageStock ? { damageStock } : {}),
    ...(deposit ? { deposit } : {}),
    ...(inventoryCount ? { inventoryCount } : {}),
  });

  return Response.json(transaction, { status: 201 });
}
