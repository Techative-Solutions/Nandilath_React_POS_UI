import type {
  BusinessTransaction,
  CashBillDetails,
  ARCreditNoteDetails,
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
  CreateBusinessTransactionInput,
  SalesInvoiceDetails,
  SalesOrderDetails,
  TransactionKind,
} from "@/types/pos";

const transactions: Record<TransactionKind, BusinessTransaction[]> = {
  invoice: [
    { id: "INV-2026-0128", party: "Aarav Mehta", amount: 2480, date: "Oct 13, 2026", status: "Paid", reference: "UPI", details: "4 items" },
    { id: "INV-2026-0127", party: "Priya Sharma", amount: 1250, date: "Oct 13, 2026", status: "Paid", reference: "Card", details: "2 items" },
    { id: "INV-2026-0126", party: "Rohan Kapoor", amount: 4320, date: "Oct 12, 2026", status: "Pending", reference: "Cash", details: "6 items" },
  ],
  "cash-bill": [
    { id: "CB-2026-0041", party: "Cash Customer", amount: 1870, date: "Oct 13, 2026", status: "Paid", reference: "Cash", details: "2 items" },
  ],
  "incoming-payment": [
    {
      id: "PAY-2026-0031",
      party: "Aarav Mehta",
      amount: 2480,
      date: "Oct 13, 2026",
      status: "Received",
      reference: "Cash",
      details: "Payment on invoice INV-2026-0128",
      incomingPayment: {
        partnerType: "Customer",
        partnerCode: "CUS-1005",
        phone: "+91 98765 43210",
        street: "",
        block: "",
        city: "",
        zipCode: "",
        salesOrderNumber: "",
        documentDueDate: "2026-10-13",
        paymentOnAccount: 0,
        allocations: [
          { lineId: 1, selected: true, invoiceNumber: "INV-2026-0128", location: "Main", amount: 2480 },
        ],
        payments: [{ mode: "Cash", amount: 2480, reference: "" }],
        remarks: "",
      },
    },
  ],
  "ar-credit-note": [
    {
      id: "ARCN-2026-0001",
      party: "Kabir Singh",
      amount: 640,
      date: "Oct 13, 2026",
      status: "Issued",
      reference: "INV-2026-0119",
      details: "Sales Return · 1 row",
      arCreditNote: {
        customerCode: "CUS-1003",
        phone: "",
        street: "",
        block: "",
        city: "",
        zipCode: "",
        gstin: "",
        invoiceId: "INV-2026-0119",
        serialNumber: "",
        deliveryDate: "2026-10-13",
        placeOfSupply: "Kerala",
        gstType: "Registered",
        transactionType: "GST Tax Invoice",
        registerMode: "ARCreditNote",
        salesEmployee: "",
        rows: [{ lineId: 1, action: "Return", salesEmployee: "", deliveryOrderNumber: "" }],
        financeType: "None",
        financeNumber: "",
        creditType: "Credit",
        returnType: "Sales Return",
        approvedBy: "",
        indicator: "Default",
        export: false,
        totalBeforeDiscount: 640,
        discountPercent: 0,
        discountAmount: 0,
        rounding: 0,
        tax: 0,
        total: 640,
        financeDownPayment: 0,
        tcs: 0,
        eInvoice: false,
        remarks: "",
      },
    },
  ],
  "sales-quotation": [
    {
      id: "SQ-2026-0012",
      party: "Aarav Mehta",
      amount: 2480,
      date: "Oct 13, 2026",
      status: "Open",
      reference: "Quotation · valid 7 days",
      details: "2 items",
      salesOrder: {
        customerCode: "CUS-1005",
        phone: "+91 98765 43210",
        customerBalance: 0,
        street: "",
        block: "",
        city: "",
        zipCode: "",
        gstin: "",
        panNumber: "",
        placeOfSupply: "Kerala",
        gstType: "Registered",
        salesEmployee: "Neha Sharma",
        deliveryDate: "2026-10-16",
        deliveryAddress: "",
        deliveryPinCode: "",
        paymentMode: "Cash",
        exchange: false,
        exchangeAmount: 0,
        financeType: "None",
        financeNumber: "",
        creditType: "Cash",
        approvedBy: "",
        financeDownPayment: 0,
        rounding: 0,
        tcsPercent: 0,
        discountPercent: 0,
        taxPercent: 0,
        payments: [],
        remarks: "",
        items: [
          { code: "ITM-001", name: "Grocery item", action: "Add", quantity: 2, unitPrice: 1000, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
          { code: "ITM-002", name: "Household item", action: "Add", quantity: 1, unitPrice: 480, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
        ],
      },
    },
    {
      id: "SQ-2026-0011",
      party: "Priya Sharma",
      amount: 3690,
      date: "Oct 12, 2026",
      status: "Open",
      reference: "Quotation · valid 7 days",
      details: "2 items",
      salesOrder: {
        customerCode: "CUS-1004",
        phone: "+91 98765 12340",
        customerBalance: 0,
        street: "",
        block: "",
        city: "",
        zipCode: "",
        gstin: "",
        panNumber: "",
        placeOfSupply: "Kerala",
        gstType: "Registered",
        salesEmployee: "Neha Sharma",
        deliveryDate: "2026-10-15",
        deliveryAddress: "",
        deliveryPinCode: "",
        paymentMode: "UPI",
        exchange: false,
        exchangeAmount: 0,
        financeType: "None",
        financeNumber: "",
        creditType: "Cash",
        approvedBy: "",
        financeDownPayment: 0,
        rounding: 0,
        tcsPercent: 0,
        discountPercent: 0,
        taxPercent: 0,
        payments: [],
        remarks: "",
        items: [
          { code: "ITM-003", name: "Kitchen item", action: "Add", quantity: 1, unitPrice: 2490, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
          { code: "ITM-004", name: "Cleaning item", action: "Add", quantity: 2, unitPrice: 600, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
        ],
      },
    },
  ],
  "sales-order": [
    {
      id: "SO-2026-0084",
      party: "Priya Sharma",
      amount: 8250,
      date: "Oct 13, 2026",
      status: "Processing",
      reference: "Delivery · Oct 16",
      details: "5 items",
      salesOrder: {
        customerCode: "CUS-1004",
        phone: "+91 98765 12340",
        customerBalance: 0,
        street: "",
        block: "",
        city: "",
        zipCode: "",
        gstin: "",
        panNumber: "",
        placeOfSupply: "Kerala",
        gstType: "Registered",
        salesEmployee: "Neha Sharma",
        deliveryDate: "2026-10-16",
        deliveryAddress: "",
        deliveryPinCode: "",
        paymentMode: "Cash",
        exchange: false,
        exchangeAmount: 0,
        financeType: "None",
        financeNumber: "",
        creditType: "Cash",
        approvedBy: "",
        financeDownPayment: 0,
        rounding: 0,
        tcsPercent: 0,
        discountPercent: 0,
        taxPercent: 0,
        payments: [],
        remarks: "",
        items: [
          { code: "ITM-001", name: "Grocery item", action: "Add", quantity: 5, unitPrice: 1000, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
          { code: "ITM-002", name: "Household item", action: "Add", quantity: 1, unitPrice: 480, salesEmployee: "Neha Sharma", deliveryOrderNumber: "", warranty: false, invoiceType: "GST Tax Invoice" },
        ],
      },
    },
    { id: "SO-2026-0083", party: "Kabir Singh", amount: 4690, date: "Oct 12, 2026", status: "Confirmed", reference: "Pickup · Oct 14", details: "3 items" },
    { id: "SO-2026-0082", party: "Ananya Patel", amount: 12480, date: "Oct 11, 2026", status: "Completed", reference: "Delivery · Oct 12", details: "8 items" },
  ],
  grpo: [
    {
      id: "GRPO-2026-0036",
      party: "Fresh Farms Supply",
      amount: 19530,
      date: "Oct 13, 2026",
      status: "Received",
      reference: "BILL-FF-9281",
      details: "12 products",
      grpo: {
        supplierCode: "SUP-1001",
        phone: "+91 98470 11223",
        street: "Market Road",
        block: "",
        city: "Kochi",
        zipCode: "682001",
        shipFrom: "Main",
        grnNumber: "GRN-2026-0036",
        gstNumber: "32ABCDE1234F1Z5",
        receivedDate: "2026-10-13",
        supplierInvoiceDate: "2026-10-12",
        registerMode: "GRPO",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 12, unitCost: 1550, taxCode: "GST 5%", warehouse: "Main" },
        ],
        totalQuantity: 12,
        vendorReference: "BILL-FF-9281",
        totalBeforeDiscount: 18600,
        freight: 0,
        discountPercent: 0,
        discountAmount: 0,
        rounding: 0,
        tax: 930,
        total: 19530,
        remarks: "",
      },
    },
    { id: "GRPO-2026-0035", party: "Green Valley Wholesale", amount: 9250, date: "Oct 12, 2026", status: "Received", reference: "BILL-GV-0442", details: "7 products" },
    { id: "GRPO-2026-0034", party: "Daily Goods Co.", amount: 14320, date: "Oct 10, 2026", status: "Pending", reference: "BILL-DG-7710", details: "10 products" },
  ],
  "goods-return": [
    {
      id: "GRET-2026-0004",
      party: "Green Valley Wholesale",
      amount: 5876.4,
      date: "Oct 13, 2026",
      status: "Returned",
      reference: "BILL-GV-0442",
      details: "2 units · 1 item",
      goodsReturn: {
        supplierCode: "SUP-1002",
        phone: "+91 98470 22334",
        street: "Warehouse Lane",
        block: "",
        city: "Ernakulam",
        zipCode: "682011",
        shipFrom: "Branch",
        grnNumber: "GRN-2026-0035",
        serialNumber: "GRET-SER-0004",
        gstNumber: "",
        receivedDate: "2026-10-13",
        supplierInvoiceDate: "2026-10-12",
        registerMode: "GoodsReturn",
        indicator: "Default",
        rows: [
          { lineId: 1, itemCode: "ITM-003", itemName: "Kitchen item", quantity: 2, unitCost: 2490, taxCode: "GST 18%", warehouse: "Branch" },
        ],
        totalQuantity: 2,
        vendorReference: "BILL-GV-0442",
        totalBeforeDiscount: 4980,
        freight: 0,
        discountPercent: 0,
        discountAmount: 0,
        rounding: 0,
        tax: 896.4,
        total: 5876.4,
        remarks: "",
      },
    },
  ],
  "ap-invoice": [
    {
      id: "AP-2026-0001",
      party: "Fresh Farms Supply",
      amount: 19530,
      date: "Oct 13, 2026",
      status: "Pending",
      reference: "BILL-FF-9281",
      details: "12 units · 1 item",
      apInvoice: {
        supplierCode: "SUP-1001",
        phone: "+91 98470 11223",
        street: "Market Road",
        block: "",
        city: "Kochi",
        zipCode: "682001",
        shipFrom: "Main",
        serialNumber: "AP-20261013-001",
        gstNumber: "32ABCDE1234F1Z5",
        receivedDate: "2026-10-13",
        supplierInvoiceDate: "2026-10-12",
        registerMode: "APInvoice",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 12, unitCost: 1550, taxCode: "GST 5%", warehouse: "Main" },
        ],
        totalQuantity: 12,
        vendorReference: "BILL-FF-9281",
        totalBeforeDiscount: 18600,
        freight: 0,
        discountPercent: 0,
        discountAmount: 0,
        rounding: 0,
        tax: 930,
        total: 19530,
        remarks: "",
        transactionType: "GST Tax Invoice",
        appliedAmount: 0,
        balanceDue: 19530,
      },
    },
  ],
  "ap-credit-note": [
    {
      id: "APCN-2026-0001",
      party: "Green Valley Wholesale",
      amount: 5876.4,
      date: "Oct 13, 2026",
      status: "Issued",
      reference: "BILL-GV-0442",
      details: "2 units · 1 item",
      apCreditNote: {
        supplierCode: "SUP-1002",
        phone: "+91 98470 22334",
        street: "Warehouse Lane",
        block: "",
        city: "Ernakulam",
        zipCode: "682011",
        shipFrom: "Branch",
        serialNumber: "APCN-20261013-001",
        gstNumber: "32ABCDE1234F1Z5",
        receivedDate: "2026-10-13",
        supplierInvoiceDate: "2026-10-12",
        registerMode: "APCreditNote",
        transactionType: "GST Tax Invoice",
        rows: [
          { lineId: 1, itemCode: "ITM-003", itemName: "Kitchen item", quantity: 2, unitCost: 2490, taxCode: "GST 18%", warehouse: "Branch" },
        ],
        totalQuantity: 2,
        vendorReference: "BILL-GV-0442",
        totalBeforeDiscount: 4980,
        freight: 0,
        discountPercent: 0,
        discountAmount: 0,
        rounding: 0,
        tax: 896.4,
        total: 5876.4,
        remarks: "",
        indicator: "Default",
        eInvoice: false,
      },
    },
  ],
  "stock-transfer": [
    {
      id: "ST-2026-0001",
      party: "TCR1-EGD → TCR1-JMJ",
      amount: 3,
      date: "Oct 13, 2026",
      status: "In Transit",
      reference: "TRANSIT-2026-001",
      details: "2 items · 3 units",
      stockTransfer: {
        supplierCode: "",
        name: "",
        fromWarehouse: "TCR1-EGD",
        toWarehouse: "TCR1-JMJ",
        inTransitDocumentNumber: "TRANSIT-2026-001",
        postingDate: "2026-10-13",
        documentDate: "2026-10-13",
        serialNumber: "ST-20261013-001",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 2 },
          { lineId: 2, itemCode: "ITM-003", itemName: "Kitchen item", quantity: 1 },
        ],
        modeOfTransport: "Road",
        mobileNumber: "",
        licenseNumber: "",
        vehicleNumber: "",
        driverName: "",
        remarks: "",
      },
    },
  ],
  "goods-receipt": [
    {
      id: "GR-2026-0001",
      party: "Fresh Farms Supply",
      amount: 2240,
      date: "Oct 13, 2026",
      status: "Received",
      reference: "REF-GR-001",
      details: "2 items · 3 units",
      goodsReceipt: {
        supplierCode: "SUP-1001",
        supplierName: "Fresh Farms Supply",
        grNumber: "GRN-2026-0001",
        serialNumber: "GR-20261013-001",
        postingDate: "2026-10-13",
        documentDate: "2026-10-13",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 2, unitCost: 1000, warehouse: "TCR1-EGD" },
          { lineId: 2, itemCode: "ITM-002", itemName: "Household item", quantity: 1, unitCost: 240, warehouse: "TCR1-EGD" },
        ],
        total: 2240,
        reference: "REF-GR-001",
        remarks: "",
      },
    },
  ],
  "damage-stock": [
    {
      id: "DAMAGE-2026-0001",
      party: "TCR1-EGD → TCR1-DAM",
      amount: 2,
      date: "Oct 13, 2026",
      status: "Pending",
      reference: "DAM-REF-001",
      details: "1 item · 2 damaged units",
      damageStock: {
        supplierCode: "SUP-1001",
        name: "Fresh Farms Supply",
        fromWarehouse: "TCR1-EGD",
        toWarehouse: "TCR1-DAM",
        brand: "Fresh Farms",
        postingDate: "2026-10-13",
        documentDate: "2026-10-13",
        serialNumber: "DAMAGE-20261013-001",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 2, status: "Pending" },
        ],
        remarks: "Pending damage inspection",
        reference: "DAM-REF-001",
      },
    },
  ],
  deposit: [
    {
      id: "DEP-2026-0001",
      party: "Cash Ledger",
      amount: 2500,
      date: "Oct 13, 2026",
      status: "Deposited",
      reference: "Cash",
      details: "Cash deposit",
      deposit: {
        ledger: "Cash Ledger",
        amount: 2500,
        ledgerBalance: 12500,
        paymentMode: "Cash",
        documentNumber: "DEP-2026-0001",
        depositDate: "2026-10-13",
        glAccount: "1000 - Cash",
        remarks: "",
      },
    },
  ],
  "inventory-count": [
    {
      id: "IC-2026-0001",
      party: "TCR1-EGD",
      amount: 97,
      date: "Oct 13, 2026",
      status: "Counted",
      reference: "TCR1-EGD",
      details: "5 items · variance 0 units",
      inventoryCount: {
        countDate: "2026-10-13",
        countTime: "16:46",
        godownCode: "TCR1-EGD",
        documentNumber: "IC-2026-0001",
        postingDate: "2026-10-13",
        documentDate: "2026-10-13",
        rows: [
          { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", systemQuantity: 24, countedQuantity: 24 },
          { lineId: 2, itemCode: "ITM-002", itemName: "Household item", systemQuantity: 18, countedQuantity: 18 },
          { lineId: 3, itemCode: "ITM-003", itemName: "Kitchen item", systemQuantity: 8, countedQuantity: 8 },
          { lineId: 4, itemCode: "ITM-004", itemName: "Cleaning item", systemQuantity: 32, countedQuantity: 32 },
          { lineId: 5, itemCode: "ITM-005", itemName: "Personal care item", systemQuantity: 15, countedQuantity: 15 },
        ],
        remarks: "",
      },
    },
  ],
  "sales-return": [
    { id: "RET-2026-0018", party: "Kabir Singh", amount: 640, date: "Oct 13, 2026", status: "Refunded", reference: "INV-2026-0119", details: "1 item · Damaged" },
    { id: "RET-2026-0017", party: "Ananya Patel", amount: 890, date: "Oct 11, 2026", status: "Under review", reference: "INV-2026-0112", details: "1 item · Wrong size" },
    { id: "RET-2026-0016", party: "Aarav Mehta", amount: 450, date: "Oct 09, 2026", status: "Refunded", reference: "INV-2026-0104", details: "1 item · Changed mind" },
  ],
};

const counters: Record<TransactionKind, number> = {
  invoice: 129,
  "cash-bill": 42,
  "incoming-payment": 32,
  "ar-credit-note": 2,
  "sales-quotation": 13,
  "sales-order": 85,
  grpo: 37,
  "goods-return": 5,
  "ap-invoice": 2,
  "ap-credit-note": 2,
  "stock-transfer": 2,
  "goods-receipt": 2,
  "damage-stock": 2,
  deposit: 2,
  "inventory-count": 2,
  "sales-return": 19,
};

const prefixes: Record<TransactionKind, string> = {
  invoice: "INV-2026",
  "cash-bill": "CB-2026",
  "incoming-payment": "PAY-2026",
  "ar-credit-note": "ARCN-2026",
  "sales-quotation": "SQ-2026",
  "sales-order": "SO-2026",
  grpo: "GRPO-2026",
  "goods-return": "GRET-2026",
  "ap-invoice": "AP-2026",
  "ap-credit-note": "APCN-2026",
  "stock-transfer": "ST-2026",
  "goods-receipt": "GR-2026",
  "damage-stock": "DAMAGE-2026",
  deposit: "DEP-2026",
  "inventory-count": "IC-2026",
  "sales-return": "RET-2026",
};

const initialStatuses: Record<TransactionKind, string> = {
  invoice: "Paid",
  "cash-bill": "Paid",
  "incoming-payment": "Received",
  "ar-credit-note": "Issued",
  "sales-quotation": "Open",
  "sales-order": "Processing",
  grpo: "Received",
  "goods-return": "Returned",
  "ap-invoice": "Pending",
  "ap-credit-note": "Issued",
  "stock-transfer": "In Transit",
  "goods-receipt": "Received",
  "damage-stock": "Pending",
  deposit: "Deposited",
  "inventory-count": "Counted",
  "sales-return": "Under review",
};

export function getTransactions(kind: TransactionKind) {
  return transactions[kind].map((transaction) => ({
    ...transaction,
    ...(transaction.salesInvoice
      ? { salesInvoice: { ...transaction.salesInvoice } }
      : {}),
    ...(transaction.cashBill ? { cashBill: { ...transaction.cashBill } } : {}),
    ...(transaction.incomingPayment
      ? {
          incomingPayment: {
            ...transaction.incomingPayment,
            allocations: transaction.incomingPayment.allocations.map((allocation) => ({ ...allocation })),
            payments: transaction.incomingPayment.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
    ...(transaction.arCreditNote
      ? {
          arCreditNote: {
            ...transaction.arCreditNote,
            rows: transaction.arCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.grpo
      ? {
          grpo: {
            ...transaction.grpo,
            rows: transaction.grpo.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.goodsReturn
      ? {
          goodsReturn: {
            ...transaction.goodsReturn,
            rows: transaction.goodsReturn.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.apInvoice
      ? {
          apInvoice: {
            ...transaction.apInvoice,
            rows: transaction.apInvoice.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.apCreditNote
      ? {
          apCreditNote: {
            ...transaction.apCreditNote,
            rows: transaction.apCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.stockTransfer
      ? {
          stockTransfer: {
            ...transaction.stockTransfer,
            rows: transaction.stockTransfer.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.goodsReceipt
      ? {
          goodsReceipt: {
            ...transaction.goodsReceipt,
            rows: transaction.goodsReceipt.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.damageStock
      ? {
          damageStock: {
            ...transaction.damageStock,
            rows: transaction.damageStock.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.deposit ? { deposit: { ...transaction.deposit } } : {}),
    ...(transaction.inventoryCount
      ? {
          inventoryCount: {
            ...transaction.inventoryCount,
            rows: transaction.inventoryCount.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.salesOrder
      ? {
          salesOrder: {
            ...transaction.salesOrder,
            items: transaction.salesOrder.items.map((item) => ({ ...item })),
            payments: transaction.salesOrder.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
  }));
}

export function addTransaction(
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
  const id = `${prefixes[kind]}-${String(counters[kind]++).padStart(4, "0")}`;
  const transaction: BusinessTransaction = {
    id,
    party: input.party.trim(),
    amount: input.amount,
    date: new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date(`${input.date}T12:00:00`)),
    status: (kind === "invoice" && input.salesOrder && input.salesInvoice) ||
      (kind === "cash-bill" && input.salesOrder && input.cashBill)
      ? (input.salesInvoice?.appliedAmount ?? input.cashBill?.appliedAmount ?? 0) +
        input.salesOrder.financeDownPayment +
        input.salesOrder.payments.reduce((sum, payment) => sum + payment.amount, 0) >=
        input.amount - 0.01
        ? "Paid"
        : "Pending"
      : kind === "ap-invoice" && input.apInvoice
        ? input.apInvoice.balanceDue <= 0.01
          ? "Paid"
          : "Pending"
        : kind === "damage-stock" && input.damageStock
          ? input.damageStock.rows.some((row) => row.status === "Pending")
            ? "Pending"
            : input.damageStock.rows.some((row) => row.status === "Damaged")
              ? "Damaged"
              : "Completed"
        : initialStatuses[kind],
    reference: input.reference.trim() || "—",
    details: input.details.trim() || "—",
    ...(input.salesInvoice ? { salesInvoice: { ...input.salesInvoice } } : {}),
    ...(input.cashBill ? { cashBill: { ...input.cashBill } } : {}),
    ...(input.incomingPayment
      ? {
          incomingPayment: {
            ...input.incomingPayment,
            allocations: input.incomingPayment.allocations.map((allocation) => ({ ...allocation })),
            payments: input.incomingPayment.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
    ...(input.arCreditNote
      ? {
          arCreditNote: {
            ...input.arCreditNote,
            rows: input.arCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.grpo
      ? {
          grpo: {
            ...input.grpo,
            rows: input.grpo.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.goodsReturn
      ? {
          goodsReturn: {
            ...input.goodsReturn,
            rows: input.goodsReturn.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.apInvoice
      ? {
          apInvoice: {
            ...input.apInvoice,
            rows: input.apInvoice.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.apCreditNote
      ? {
          apCreditNote: {
            ...input.apCreditNote,
            rows: input.apCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.stockTransfer
      ? {
          stockTransfer: {
            ...input.stockTransfer,
            rows: input.stockTransfer.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.goodsReceipt
      ? {
          goodsReceipt: {
            ...input.goodsReceipt,
            rows: input.goodsReceipt.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.damageStock
      ? {
          damageStock: {
            ...input.damageStock,
            rows: input.damageStock.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.deposit
      ? {
          deposit: {
            ...input.deposit,
            documentNumber: input.deposit.documentNumber || id,
          },
        }
      : {}),
    ...(input.inventoryCount
      ? {
          inventoryCount: {
            ...input.inventoryCount,
            documentNumber: input.inventoryCount.documentNumber || id,
            rows: input.inventoryCount.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(input.salesOrder
      ? {
          salesOrder: {
            ...input.salesOrder,
            items: input.salesOrder.items.map((item) => ({ ...item })),
            payments: input.salesOrder.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
  };

  transactions[kind].unshift(transaction);
  return {
    ...transaction,
    ...(transaction.salesInvoice
      ? { salesInvoice: { ...transaction.salesInvoice } }
      : {}),
    ...(transaction.cashBill ? { cashBill: { ...transaction.cashBill } } : {}),
    ...(transaction.incomingPayment
      ? {
          incomingPayment: {
            ...transaction.incomingPayment,
            allocations: transaction.incomingPayment.allocations.map((allocation) => ({ ...allocation })),
            payments: transaction.incomingPayment.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
    ...(transaction.arCreditNote
      ? {
          arCreditNote: {
            ...transaction.arCreditNote,
            rows: transaction.arCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.grpo
      ? {
          grpo: {
            ...transaction.grpo,
            rows: transaction.grpo.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.goodsReturn
      ? {
          goodsReturn: {
            ...transaction.goodsReturn,
            rows: transaction.goodsReturn.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.apInvoice
      ? {
          apInvoice: {
            ...transaction.apInvoice,
            rows: transaction.apInvoice.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.apCreditNote
      ? {
          apCreditNote: {
            ...transaction.apCreditNote,
            rows: transaction.apCreditNote.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.stockTransfer
      ? {
          stockTransfer: {
            ...transaction.stockTransfer,
            rows: transaction.stockTransfer.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.goodsReceipt
      ? {
          goodsReceipt: {
            ...transaction.goodsReceipt,
            rows: transaction.goodsReceipt.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.damageStock
      ? {
          damageStock: {
            ...transaction.damageStock,
            rows: transaction.damageStock.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.deposit ? { deposit: { ...transaction.deposit } } : {}),
    ...(transaction.inventoryCount
      ? {
          inventoryCount: {
            ...transaction.inventoryCount,
            rows: transaction.inventoryCount.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(transaction.salesOrder
      ? {
          salesOrder: {
            ...transaction.salesOrder,
            items: transaction.salesOrder.items.map((item) => ({ ...item })),
            payments: transaction.salesOrder.payments.map((payment) => ({ ...payment })),
          },
        }
      : {}),
  };
}
