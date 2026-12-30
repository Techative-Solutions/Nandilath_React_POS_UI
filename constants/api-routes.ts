


const apiBaseUrl = "https://localhost:7139";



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
    warehouseUpdate: `${apiBaseUrl}/api/DamageStock/FillDStockWarehouseUpdate`,
    findPopup: `${apiBaseUrl}/api/DamageStock/FindPoup`,
    findResponse: `${apiBaseUrl}/api/DamageStock/FindStockTransferResponse`,
    batchDetails: `${apiBaseUrl}/api/DamageStock/GetStockTransferSerialDetails`,
    batchNumbers: `${apiBaseUrl}/api/DamageStock/GetStockTransferBatchDetails`,
    save: `${apiBaseUrl}/api/DamageStock/DamageStockCreation`,
    update: `${apiBaseUrl}/api/DamageStock/DamageStockUpdate`,
    brand: `${apiBaseUrl}/api/DamageStock/FillDStockBrand`,
  },
  GoodsReceipt: {
    Whs: `${apiBaseUrl}/api/GoodsReceipt/FillStockWarehouse`,
    itemSearch: `${apiBaseUrl}/api/GoodsReceipt/SearchGoodsReceiptItems`,
    itemDetails: `${apiBaseUrl}/api/GoodsReceipt/GoodsReceiptItemDetails`,
    findPopup: `${apiBaseUrl}/api/GoodsReceipt/GetGoodsReceiptlist`,
    findResponse: `${apiBaseUrl}/api/GoodsReceipt/FillGoodsReceiptTransfer`,
    batchDetails: `${apiBaseUrl}/api/GoodsReceipt/GetStockTransferSerialDetails`,
    batchDetails1: `${apiBaseUrl}/api/GoodsReceipt/GetStockTransferSerialDetails1`,
    batchNumbers: `${apiBaseUrl}/api/GoodsReceipt/GetGoodsReceiptBatchDetails`,
    save: `${apiBaseUrl}/api/GoodsReceipt/Save`,
  },
  GRPO: {
    searchCustomer: `${apiBaseUrl}/api/GRPO/SearchCustomer`,
    fillShiptoAddress: `${apiBaseUrl}/api/GRPO/FillShiptoAddress`,
    fillAPShipFromList: `${apiBaseUrl}/api/GRPO/FillAPShipFromList`,
    fillAPShipFrom: `${apiBaseUrl}/api/GRPO/FillAPShipFrom`,
    fillAPTaxCode: `${apiBaseUrl}/api/GRPO/FillAPTaxCode`,
    fillAPWarehouse: `${apiBaseUrl}/api/GRPO/FillAPWarehouse`,
    searchStockItems: `${apiBaseUrl}/api/GRPO/SearchStockItems`,
    getStockItemDetails: `${apiBaseUrl}/api/GRPO/GetStockItemDetails`,
    getAPFreightDetails: `${apiBaseUrl}/api/GRPO/GetAPFreightDetails`,
    getAPFreightTaxTotal: `${apiBaseUrl}/api/GRPO/GetAPFreightTaxTotal`,
    getCopyFromFreightTax: `${apiBaseUrl}/api/GRPO/GetCopyFromFreightTax`,
    callFreight: `${apiBaseUrl}/api/GRPO/CallFreight`,
    getTaxRate: `${apiBaseUrl}/api/GRPO/GetTaxRate`,
    saveFreight: `${apiBaseUrl}/api/GRPO/SaveFreight`,
    fillAPFreightTaxCode: `${apiBaseUrl}/api/GRPO/FillAPFreightTaxCode`,
    findPopup: `${apiBaseUrl}/api/GRPO/FindPoup`,
    findGRPOResponse: `${apiBaseUrl}/api/GRPO/FindGRPOResponse`,
    getGRPOBatchDetails: `${apiBaseUrl}/api/GRPO/GetGRPOBatchDetails`,
    create: `${apiBaseUrl}/api/GRPO/GRPOCreation`,
  },
  serial: {
    getSerialDetails: `${apiBaseUrl}/api/StockTransfer/IsSerialManagedItem`,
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

  
  APCreditNote: {
    searchSupplier: `${apiBaseUrl}/api/APCreditNote/SearchSupplierByCode`,

    supplierDetails: `${apiBaseUrl}/api/APCreditNote/GetSupplierDetails`,

    shipFromList: `${apiBaseUrl}/api/APCreditNote/GetAPShipFromList`,
  },

} as const;
