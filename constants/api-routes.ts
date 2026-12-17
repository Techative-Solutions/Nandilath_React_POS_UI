const apiBaseUrl = "https://localhost:7130";
export const API_ROUTES = {
  apiBaseUrl: "https://localhost:7130",
  auth: {
    login: `${apiBaseUrl}/api/login`,
    logout: "/api/auth/logout",
    session: "/api/auth/session",
  },
  SalesInvoice:{
    GetInvoiceList: `${apiBaseUrl}/api/SalesInvoice/GetInvoiceList`
  },
  customers: "/api/customers/codes",
  customerDetails: "/api/Customers/custCode",
  getSalesEmployee: `${apiBaseUrl}/api/Common/salesEmp`,

  // Item search API
  searchItems: `${apiBaseUrl}/api/SalesOrder/ItemSearch`,
  getItemDetails: `${apiBaseUrl}/api/SalesOrder/GetItemDetails`,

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
