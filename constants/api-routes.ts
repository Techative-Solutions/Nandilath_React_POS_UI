export const API_ROUTES = {
  apiBaseUrl: "https://endeared-dugout-hydrant.ngrok-free.dev",
  auth: {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    session: "/api/auth/session",
  },
  customers: "/api/customers/codes",
  customerDetails: "/api/Customers/custCode",
  getSalesEmployee: "/api/Common/salesEmp",

  // Item search API
  searchItems: "/api/SalesOrder/ItemSearch",
  getItemDetails: "/api/Common/select",

  getGSTType: "/api/Common/GSTType",
  getPlaceOfSupply: "/api/Common/PlaceOfSupply",
  getDeliveryWarehouses: "/api/Common/delivery",
  getTypeOfCredit: "/api/Common/FillTypeOfCredit",
  getShippingTypes: "/api/Common/FillShipingType",
  getApproval: "/api/Common/FillApproval",
  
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
