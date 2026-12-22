const apiBaseUrl = "https://localhost:7131";

export const API_ROUTES = {
  apiBaseUrl,
  auth: {
    login: `${apiBaseUrl}/api/login`,
    logout: "/api/auth/logout",
    session: "/api/auth/session",
  },
  Common:{
    GetSerial: `${apiBaseUrl}/api/Common/GetARSerialAllocation`
  },
  StockTransfer: {
    whs: `${apiBaseUrl}/api/StockTransfer/FillStockWarehouse`,
    dsResponse: `${apiBaseUrl}/api/StockTransfer/DSStockTransferResponse`,
    findPopup: `${apiBaseUrl}/api/StockTransfer/FindPoup`,
    findResponse: `${apiBaseUrl}/api/StockTransfer/FindStockTransferResponse`,
    batchDetails: `${apiBaseUrl}/api/StockTransfer/GetStockTransferBatchDetails`,
    save: `${apiBaseUrl}/api/StockTransfer/SaveStockTransfer`,
  },
  DamageStockTransfer: {
    Fromwhs: `${apiBaseUrl}/api/DamageStock/FromWarehouse`,
    Tomwhs: `${apiBaseUrl}/api/DamageStock/ToWarehouse`,
    findPopup: `${apiBaseUrl}/api/DamageStock/FindPoup`,
    findResponse: `${apiBaseUrl}/api/DamageStock/FindStockTransferResponse`,
    batchDetails: `${apiBaseUrl}/api/DamageStock/GetStockTransferSerialDetails`,
    save: `${apiBaseUrl}/api/DamageStock/SaveStockTransfer`,
    brand: `${apiBaseUrl}/api/DamageStock/FillDStockBrand`,
  },
  SalesInvoice: {
    GetInvoiceList: `${apiBaseUrl}/api/SalesInvoice/GetInvoiceList`,
    GetItemDetails: `${apiBaseUrl}/api/SalesOrder/GetItemDetails`,
  },
  calculateTotals: `${apiBaseUrl}/api/SalesOrder/CalculateTotals`,
  customers: "/api/customers/codes",
  customerDetails: "/api/Customers/custCode",
  getSalesEmployee: `${apiBaseUrl}/api/Common/salesEmp`,

  // Item search & details API
  searchItems: `${apiBaseUrl}/api/SalesOrder/ItemSearch`,
  getItemDetails: `${apiBaseUrl}/api/SalesOrder/GetItemDetails`,
  getBankNames: `${apiBaseUrl}/api/Common/BankName`,
  getGSTType: `${apiBaseUrl}/api/Common/GSTType`,
  getPlaceOfSupply: `${apiBaseUrl}/api/Common/PlaceOfSupply`,
  getDeliveryWarehouses: `${apiBaseUrl}/api/Common/delivery`,
  getTypeOfCredit: `${apiBaseUrl}/api/Common/FillTypeOfCredit`,
  getShippingTypes: `${apiBaseUrl}/api/Common/FillShipingType`,
  getApproval: `${apiBaseUrl}/api/Common/FillApproval`,
  getTaxCode: `${apiBaseUrl}/api/Common/GetTaxCode`,
  getFinanceList: `${apiBaseUrl}/api/Common/GetFinanceType`,
  getInsType: `${apiBaseUrl}/api/Common/InsType`,
  getCreditType: `${apiBaseUrl}/api/Common/GetCreditType`,
  getApprovalList: `${apiBaseUrl}/api/Common/FillApproval`,
  getDocumentList: `${apiBaseUrl}/api/Common/GetDocumentList`,
  orders: "/api/orders",
  transactions: "/api/transactions",
  getSOTypes: "/api/Report/",
  getRepDocStatus: "/api/Report/DocStatus",
  documentModules: {
    salesOrder: "SalesOrder",
    salesInvoice: "SalesInvoice",
    salesQuotation: "SalesQuotation",
  },
  userDefaults: "TCR1",
  customerSearch: {
    minCharacters: 2,
    debounceMs: 300,
  },
} as const;
