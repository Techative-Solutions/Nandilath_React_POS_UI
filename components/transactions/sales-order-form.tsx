"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { Modal } from "@/components/ui/modal";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  Customer,
  CreateBusinessTransactionInput,
  SalesInvoiceDetails,
  SalesOrderItem,
  SalesOrderPayment,
  SalesOrderPaymentMode
} from "@/types/pos";
import { useToast } from "@/hooks/use-toast";
import { getCustomers, getTransactions } from "@/services/api";
import {
  searchCustomerCodes,
  getCustomerDetails,
  type CustomerCode,
} from "@/services/customer-api";
import { getSalesEmployees, type SalesEmployee, } from "@/services/salesOrder-api";
import { API_ROUTES } from "@/constants/api-routes";
import {
  getItemDetails,
  searchItems,
  type ItemDetailsRow,
  type ItemSearchResult,
} from "@/services/item-api";

import {
  getGSTTypes,
  getPlaceOfSupplyList,
  getTypesOfCredit,
  getShippingTypes,
  getApprovals,
  getDeliveryWarehouses,
  type GSTType,
  type PlaceOfSupply,
  type TypeOfCredit,
  type ShippingType,
  type Approval,
  type DeliveryWarehouse,
} from "@/services/common-api";

type SalesOrderFormProps = {
  kind: "invoice" | "sales-order" | "sales-quotation";
  currentDate: string;
  existingOrders: BusinessTransaction[];
  onCancel: () => void;
  onFindOrder: (order: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

function readItemValue(
  item: ItemDetailsRow | null,
  ...keys: string[]
): string | undefined {
  if (!item) return undefined;

  const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normalizedKeys = keys.map(normalizeKey);
  const entry = Object.entries(item).find(([key]) =>
    normalizedKeys.includes(normalizeKey(key)),
  )?.[1];

  if (entry === null || entry === undefined) return undefined;
  return typeof entry === "string" || typeof entry === "number"
    ? String(entry)
    : undefined;
}

function readItemNumber(
  item: ItemDetailsRow | null,
  ...keys: string[]
): number | undefined {
  const value = readItemValue(item, ...keys);
  if (value === undefined || value.trim() === "") return undefined;

  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : undefined;
}

const itemDetailFieldOrder = [
  "Product",
  "Description",
  "Barcode",
  "Donum",
  "MRP",
  "Warehouse",
  "DelWarehouse",
  "CostingCode",
  "TaxCode",
  "Tax",
  "Price",
  "AgeDays",
  "Discount",
  "Quantity",
  "Cumulative",
  "BaseProduct",
  "InStock",
  "BefWarehouse",
  "BranchStock",
  "ExchItem",
  "ExDisc",
  "Brand",
  "Category",
  "WorkType",
  "Size",
  "ExFlag",
  "InvoiceNumber",
  "SerialNo",
  "InvDE",
  "InsAmt",
  "Access",
] as const;

function normalizeItemFieldName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getItemDetailFields(
  item: ItemDetailsRow,
  itemCode: string,
  itemName: string,
) {
  const entries = Object.entries(item).filter(([, value]) =>
    (typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean") &&
    String(value).trim() !== "",
  );
  const usedKeys = new Set<string>();

  const fields = itemDetailFieldOrder.flatMap((field) => {
    const entry = entries.find(
      ([key]) =>
        normalizeItemFieldName(key) === normalizeItemFieldName(field),
    );
    if (!entry) return [];

    usedKeys.add(entry[0]);
    return [{ key: entry[0], label: field, value: String(entry[1]) }];
  });
  const additionalFields = entries
    .filter(([key]) => !usedKeys.has(key))
    .map(([key, value]) => ({ key, label: key, value: String(value) }));

  return [
    { key: "ItemCode", label: "Item code", value: itemCode },
    ...fields,
    { key: "SelectedItem", label: "Selected item", value: itemName },
    ...additionalFields,
  ].filter((field, index, allFields) =>
    field.value.trim() !== "" &&
    allFields.findIndex((candidate) => candidate.key === field.key) === index,
  );
}

export function SalesOrderForm({
  kind,
  currentDate,
  existingOrders,
  onCancel,
  onFindOrder,
  onSave,
}: SalesOrderFormProps) {
  const { notify } = useToast();
  const [items, setItems] = useState<SalesOrderItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [salesOrders, setSalesOrders] = useState<BusinessTransaction[]>([]);
  const [itemName, setItemName] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [searchBy, setSearchBy] = useState("Item");

  const [productSuggestions, setProductSuggestions] = useState<ItemSearchResult[]>([]);

  const [productLoading, setProductLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);
  const [selectedItemDetailsList, setSelectedItemDetailsList] =
    useState<Array<{
      itemCode: string;
      itemName: string;
      details: ItemDetailsRow;
      orderItemIndex: number;
      deliveryWarehouse: string;
      salesEmployee: string;
    }>>([]);
  const [itemDetailsError, setItemDetailsError] = useState("");
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [productSearchError, setProductSearchError] = useState("");
  // const [searchBy, setSearchBy] = useState("Item");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [taxPercent, setTaxPercent] = useState("0");
  const [exchange, setExchange] = useState(false);
  const [exchangeAmount, setExchangeAmount] = useState("0");
  const [financeDownPayment, setFinanceDownPayment] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [tcsPercent, setTcsPercent] = useState("0");
  const [payments, setPayments] = useState<SalesOrderPayment[]>([]);


  // const [paymentAmount, setPaymentAmount] = useState("");
  // const [paymentMode, setPaymentMode] = useState("Cash");
  // const [paymentReference, setPaymentReference] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");

  const [paymentMode, setPaymentMode] =
    useState<SalesOrderPaymentMode>("Cash");

  const [paymentReference, setPaymentReference] = useState("");

  // Bank Transfer
  const [transferDate, setTransferDate] = useState("");
  const [paymentGL, setPaymentGL] = useState("");
  const [paymentAccount, setPaymentAccount] = useState("");

  // Card
  const [cardExpiryDate, setCardExpiryDate] = useState("");
  const [cardNo, setCardNo] = useState("");
  const [cardName, setCardName] = useState("");
  const [voucherNo, setVoucherNo] = useState("");
  const [cardMachine, setCardMachine] = useState("");
  const [cardPymtType, setCardPymtType] = useState("");

  // Cheque
  const [chequeDate, setChequeDate] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeBankName, setChequeBankName] = useState("");

  // UPI
  const [upiTransId, setUpiTransId] = useState("");
  const [upiCardName, setUpiCardName] = useState("");
  const [upiMachine, setUpiMachine] = useState("");



  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedSalesOrderId, setSelectedSalesOrderId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedSalesOrder, setSelectedSalesOrder] = useState<BusinessTransaction | null>(null);
  const [invoiceType, setInvoiceType] = useState<SalesInvoiceDetails["invoiceType"]>("GST Tax Invoice");
  const [invoiceSearchNumber, setInvoiceSearchNumber] = useState("");
  const [showAdvancePayment, setShowAdvancePayment] = useState(false);
  const [invoiceAppliedAmount, setInvoiceAppliedAmount] = useState("0");



  const [customerCodeSearch, setCustomerCodeSearch] = useState("");
  const [customerCodeSuggestions, setCustomerCodeSuggestions] = useState<CustomerCode[]>([]);
  const [customerCodeLoading, setCustomerCodeLoading] = useState(false);
  const [showCustomerCodeSuggestions, setShowCustomerCodeSuggestions] = useState(false);
  const [selectedCustomerCode, setSelectedCustomerCode] = useState("");
  const [showCustomerDetailsModal, setShowCustomerDetailsModal] = useState(false);
  const [customerBalanceValue, setCustomerBalanceValue] = useState("0");
  const [customerDetailsLoading, setCustomerDetailsLoading] = useState(false);
  const [customerDetailsError, setCustomerDetailsError] = useState("");


  const [salesEmployeeSearch, setSalesEmployeeSearch] = useState("");
  const [salesEmployees, setSalesEmployees] = useState<SalesEmployee[]>([]);
  const [salesEmployeeLoading, setSalesEmployeeLoading] = useState(false);
  const [showSalesEmployeeSuggestions, setShowSalesEmployeeSuggestions] = useState(false);


  const formRef = useRef<HTMLFormElement>(null);
  const itemDetailsAbortRef = useRef<AbortController | null>(null);
  const customerDetailsAbortRef = useRef<AbortController | null>(null);
  const [saving, setSaving] = useState(false);

  const [gstTypes, setGstTypes] = useState<GSTType[]>([]);
  const [placeOfSupplyList, setPlaceOfSupplyList] = useState<PlaceOfSupply[]>([]);
  const [creditTypes, setCreditTypes] = useState<TypeOfCredit[]>([]);
  const [shippingTypes, setShippingTypes] = useState<ShippingType[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [dropdownsLoading, setDropdownsLoading] = useState<boolean>(true);
  const [dropdownError, setDropdownError] = useState<string>("");
  const [deliveryWarehouses, setDeliveryWarehouses] = useState<DeliveryWarehouse[]>([]);
  const [deliveryWarehousesLoading, setDeliveryWarehousesLoading] = useState(false);
  const [deliveryWarehousesError, setDeliveryWarehousesError] = useState("");

  useEffect(
    () => () => {
      itemDetailsAbortRef.current?.abort();
      customerDetailsAbortRef.current?.abort();
    },
    [],
  );

  useEffect(() => {
    const searchText = customerCodeSearch.trim();

    if (searchText.length < API_ROUTES.customerSearch.minCharacters) {
      setCustomerCodeSuggestions([]);
      setCustomerCodeLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setCustomerCodeLoading(true);

      try {
        const results = await searchCustomerCodes(
          searchText,
          API_ROUTES.documentModules.salesOrder,
          controller.signal,
        );

        setCustomerCodeSuggestions(results);
      } catch (error) {
        if (
          error instanceof Error &&
          error.name !== "AbortError"
        ) {
          console.error("Customer code search failed:", error);
          setCustomerCodeSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCustomerCodeLoading(false);
        }
      }
    }, API_ROUTES.customerSearch.debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [customerCodeSearch]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSalesEmployees() {
      setSalesEmployeeLoading(true);

      try {
        const employees = await getSalesEmployees(
          "1",
          "Retail",
          "ADD",
          "",
          controller.signal,
        );

        setSalesEmployees(employees);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Sales employee loading failed:", error);
          notify(error.message || "Unable to load sales employees.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setSalesEmployeeLoading(false);
        }
      }
    }

    void loadSalesEmployees();

    return () => {
      controller.abort();
    };
  }, [notify]);

  useEffect(() => {
    const controller = new AbortController();
    const documentType =
      kind === "invoice"
        ? API_ROUTES.documentModules.salesInvoice
        : kind === "sales-quotation"
          ? API_ROUTES.documentModules.salesQuotation
          : API_ROUTES.documentModules.salesOrder;

    async function loadDeliveryWarehouses() {
      setDeliveryWarehousesLoading(true);
      setDeliveryWarehousesError("");

      try {
        const warehouses = await getDeliveryWarehouses(
          documentType,
          "1",
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setDeliveryWarehouses(warehouses);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Delivery warehouse loading failed:", error);
          setDeliveryWarehousesError(error.message);
          notify(error.message || "Unable to load delivery warehouses.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setDeliveryWarehousesLoading(false);
        }
      }
    }

    void loadDeliveryWarehouses();

    return () => controller.abort();
  }, [kind, notify]);

  const filteredSalesEmployees = salesEmployees.filter((employee) =>
    employee.SlpName.toLowerCase().includes(
      salesEmployeeSearch.trim().toLowerCase(),
    ),
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getCustomers(),
      getTransactions("sales-order"),
    ])
      .then(([customerData, salesOrderData]) => {
        if (cancelled) return;
        setCustomers(customerData);
        setSalesOrders(salesOrderData);
      })
      .catch((error: Error) => {
        if (!cancelled) notify(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [notify]);


  useEffect(() => {
    const searchText = productSearch.trim();

    if (searchText.length < 2) {
      setProductSuggestions([]);
      setProductLoading(false);
      setProductSearchError("");
      setShowProductSuggestions(false);
      return;
    }

    const controller = new AbortController();
    setProductSearchError("");

    const timer = window.setTimeout(async () => {
      setProductLoading(true);

      try {
        const results = await searchItems(
          searchText,
          searchBy,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setProductSuggestions(results);
          setShowProductSuggestions(true);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name !== "AbortError"
        ) {
          console.error("Item search failed:", error);
          setProductSuggestions([]);
          setProductSearchError(
            error instanceof Error
              ? error.message
              : "Unable to search items. Please try again.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [productSearch, searchBy]);


  useEffect(() => {
    const controller = new AbortController();

    async function loadDropdowns() {
      setDropdownsLoading(true);
      setDropdownError("");

      try {
        const [gstData, placeData, creditData, shippingData, approvalData] =
          await Promise.all([
            getGSTTypes("1", controller.signal),
            getPlaceOfSupplyList("1", controller.signal),
            getTypesOfCredit(controller.signal),
            getShippingTypes(controller.signal),
            getApprovals("1", controller.signal),
          ]);

        if (controller.signal.aborted) return;

        setGstTypes(gstData);
        setPlaceOfSupplyList(placeData);
        setCreditTypes(creditData);
        setShippingTypes(shippingData);
        setApprovals(approvalData);
      } catch (error: unknown) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Dropdown loading failed:", error);
          setDropdownError(error.message);
          notify("Unable to load form dropdowns.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setDropdownsLoading(false);
        }
      }
    }

    void loadDropdowns();

    return () => controller.abort();
  }, [notify]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const discount = subtotal * (Number(discountPercent) || 0) / 100;
  const tax = (subtotal - discount) * (Number(taxPercent) || 0) / 100;
  const tcs = (subtotal - discount + tax) * (Number(tcsPercent) || 0) / 100;
  const total = Math.round(
    (subtotal - discount + tax + tcs + (Number(rounding) || 0) -
      (exchange ? Number(exchangeAmount) || 0 : 0)) * 100,
  ) / 100;
  const paidTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, total - paidTotal - (Number(financeDownPayment) || 0));
  const itemDetailRows = selectedItemDetailsList.map((item) => ({
    ...item,
    fields: getItemDetailFields(item.details, item.itemCode, item.itemName),
  }));
  const itemDetailColumns = itemDetailRows.reduce<
    Array<{ key: string; label: string }>
  >((columns, row) => {
    for (const field of row.fields) {
      const fieldName = normalizeItemFieldName(field.key);
      if (
        fieldName !== "delwarehouse" &&
        fieldName !== "deliverywarehouse" &&
        !columns.some(
          (column) =>
            normalizeItemFieldName(column.key) ===
            fieldName,
        )
      ) {
        columns.push({ key: field.key, label: field.label });
      }
    }
    return columns;
  }, []);

  function setFormValue(name: string, value: string) {
    const field = formRef.current?.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
      field.value = value;
    }
    if (name === "customerBalance") {
      setCustomerBalanceValue(value);
    }
  }

  function handlePaymentModeChange(mode: SalesOrderPaymentMode) {
    setPaymentMode(mode);

    // Reset payment entry fields
    setPaymentAmount("");
    setPaymentReference("");

    // Bank Transfer
    setTransferDate("");
    setPaymentGL("");
    setPaymentAccount("");

    // Card
    setCardExpiryDate("");
    setCardNo("");
    setCardName("");
    setVoucherNo("");
    setCardMachine("");
    setCardPymtType("");

    // Cheque
    setChequeDate("");
    setChequeNo("");
    setChequeBankName("");

    // UPI
    setUpiTransId("");
    setUpiCardName("");
    setUpiMachine("");

    // Open popup for selected payment mode
    setShowPaymentModal(true);
  }

  function chooseCustomer(customer: Customer) {
    setSelectedCustomer(customer);
    setSelectedCustomerCode(customer.id);
    setCustomerSearch(`${customer.id} · ${customer.name}`);
    setFormValue("customerCode", customer.id);
    setFormValue("customerName", customer.name);
    setFormValue("phone", customer.phone);
  }

  async function selectProduct(product: ItemSearchResult) {
    itemDetailsAbortRef.current?.abort();
    const controller = new AbortController();
    itemDetailsAbortRef.current = controller;
    setItemCode(product.code);
    setItemName(product.desc);
    setItemDetailsError("");
    setProductSearchError("");
    setProductLoading(false);
    setShowProductSuggestions(false);
    setProductSuggestions([]);
    setItemDetailsLoading(true);

    const formData = new FormData(formRef.current ?? undefined);

    try {
      const details = await getItemDetails(
        {
          itemCode: searchBy === "CmbiOff" ? product.code : product.desc,
          customerCode: String(formData.get("customerCode") ?? "").trim(),
          userId: "1",
          branchCode: "B001",
          documentType:
            kind === "invoice"
              ? API_ROUTES.documentModules.salesInvoice
              : kind === "sales-quotation"
                ? API_ROUTES.documentModules.salesQuotation
                : API_ROUTES.documentModules.salesOrder,
          searchType: searchBy,
          placeOfSupply: String(formData.get("placeOfSupply") ?? "").trim(),
          tin: String(formData.get("gstin") ?? "").trim(),
          customerName: String(formData.get("customerName") ?? "").trim(),
          mobileNumber: String(formData.get("phone") ?? "").trim(),
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;

      const itemDetails = details.items[0] ?? null;
      const price = readItemNumber(
        itemDetails,
        "UnitPrice",
        "Unit Price",
        "Price",
        "SellingPrice",
        "Selling Price",
        "SellPrice",
        "Rate",
        "PriceAfterVAT",
        "PriceBefDi",
      );

      if (itemDetails) {
        const orderItemIndex = items.length;
        const deliveryWarehouse = readItemValue(
          itemDetails,
          "DelWarehouse",
          "DeliveryWarehouse",
          "DeliveryWhsCode",
        ) ?? "";
        const itemSalesEmployee = readItemValue(
          itemDetails,
          "SalesEmployee",
          "SalesEmp",
          "SlpName",
        ) ?? "";
        const salesEmployee = salesEmployeeSearch || itemSalesEmployee;

        setSelectedItemDetailsList((current) => [
          ...current,
          {
            itemCode: product.code,
            itemName: product.desc,
            details: itemDetails,
            orderItemIndex,
            deliveryWarehouse,
            salesEmployee,
          },
        ]);
        setItemCode(product.code);
        setItemName(product.desc);
        setProductSearch("");
        setProductSuggestions([]);
        setShowProductSuggestions(false);
        setItems((current) => [
          ...current,
          {
            code: product.code,
            name: product.desc,
            action: "Add",
            quantity: 1,
            unitPrice: price ?? 0,
            salesEmployee,
            deliveryOrderNumber: "",
            chosenInvoiceNumber: "",
            warranty: false,
            invoiceType,
            deliveryWarehouse,
            salesEmployee,
            warehouse: readItemValue(
              itemDetails,
              "Warehouse",
              "WhsCode",
              "WarehouseCode",
            ),
            taxCode: readItemValue(
              itemDetails,
              "TaxCode",
              "VatGroup",
              "GSTCode",
            ),
            mrp: readItemNumber(itemDetails, "MRP"),
            cumulative: readItemNumber(itemDetails, "Cumulative"),
            branchStock: readItemNumber(
              itemDetails,
              "BranchStock",
              "BranchStockQuantity",
            ),
            inStock: readItemNumber(
              itemDetails,
              "InStock",
              "OnHand",
              "OnHandQty",
            ),
          },
        ]);
        if (price === undefined) {
          const warning =
            "The item was added with a zero price because no unit price was returned. Update its price in the order items list.";
          setItemDetailsError(warning);
          notify(warning);
        }
      } else {
        const message = details.message || "No item details were returned.";
        setItemDetailsError(message);
        notify(message);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Item details request failed:", error);
        setItemDetailsError(error.message || "Unable to retrieve item details.");
        notify(error.message || "Unable to retrieve item details.");
      }
    } finally {
      if (itemDetailsAbortRef.current === controller) {
        itemDetailsAbortRef.current = null;
        setItemDetailsLoading(false);
      }
    }
  }

  function updateItem<K extends keyof SalesOrderItem>(
    index: number,
    key: K,
    value: SalesOrderItem[K],
  ) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  }

  function updateSelectedItemDetail(
    rowIndex: number,
    key: "deliveryWarehouse" | "salesEmployee",
    value: string,
  ) {
    const row = selectedItemDetailsList[rowIndex];
    if (!row) return;

    setSelectedItemDetailsList((current) =>
      current.map((item, index) =>
        index === rowIndex ? { ...item, [key]: value } : item,
      ),
    );
    updateItem(row.orderItemIndex, key, value);
  }


  function chooseCustomerCode(customer: CustomerCode) {
    customerDetailsAbortRef.current?.abort();
    customerDetailsAbortRef.current = null;
    setCustomerCodeSearch(customer.custId);
    setSelectedCustomerCode(customer.custId);
    setFormValue("customerCode", customer.custId);
    setCustomerCodeSuggestions([]);
    setShowCustomerCodeSuggestions(false);
    void loadCustomerDetails(customer.custId);
    const existingCustomer = customers.find(
      (item) =>
        item.id.toLowerCase() === customer.custId.toLowerCase(),
    );

    if (existingCustomer) {
      chooseCustomer(existingCustomer);
      setCustomerCodeSearch(customer.custId);
    } else {
      setSelectedCustomer(null);
    }
  }

  async function loadCustomerDetails(custCode: string) {
    const code = custCode.trim();

    if (!code) return;

    customerDetailsAbortRef.current?.abort();
    const controller = new AbortController();
    customerDetailsAbortRef.current = controller;
    setCustomerDetailsLoading(true);
    setCustomerDetailsError("");

    try {
      const customer = await getCustomerDetails(code, controller.signal);
      if (controller.signal.aborted) return;

      setFormValue("customerCode", customer.cardCode);
      setFormValue("customerName", customer.cardName);
      setFormValue("phone", customer.county ?? "");
      setFormValue("street", customer.street ?? "");
      setFormValue("block", customer.block ?? "");
      setFormValue("zipCode", customer.zipCode ?? "");
      setFormValue("gstin", customer.gsTinNo ?? "");
      setFormValue("panNumber", customer.panNo ?? "");
      setFormValue("placeOfSupply", customer.placeSupply ?? "");
      setFormValue("gstType", customer.gstType ?? "");
      setFormValue("city", customer.city ?? "");

      // SAP B1 may return a negative balance.
      setFormValue("customerBalance", String(customer.balance ?? 0));

      setCustomerCodeSearch(customer.cardCode);
      setSelectedCustomerCode(customer.cardCode);
      setSelectedCustomer({
        id: customer.cardCode,
        name: customer.cardName,
        phone: customer.county ?? "",
      } as Customer);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;

      console.error("Customer details fetch failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load customer details.";
      setCustomerDetailsError(message);
      notify(message);
    } finally {
      if (customerDetailsAbortRef.current === controller) {
        customerDetailsAbortRef.current = null;
        setCustomerDetailsLoading(false);
      }
    }
  }



  function applySourceDocument(document: BusinessTransaction) {
    const source = document.salesOrder;
    if (!source || !formRef.current) return;
    setSelectedCustomer(customers.find((customer) => customer.id === source.customerCode) ?? null);
    setSelectedCustomerCode(source.customerCode);
    setItems(source.items.map((item) => ({ ...item })));
    setSelectedItemDetailsList([]);
    setDiscountPercent(String(source.discountPercent));
    setTaxPercent(String(source.taxPercent));
    setExchange(source.exchange);
    setExchangeAmount(String(source.exchangeAmount));
    setFinanceDownPayment(String(source.financeDownPayment));
    setRounding(String(source.rounding));
    setTcsPercent(String(source.tcsPercent));
    setPayments(source.payments.map((payment) => ({ ...payment })));
    setCustomerSearch(`${source.customerCode} · ${document.party}`);
    for (const [field, value] of Object.entries({
      customerCode: source.customerCode,
      customerName: document.party,
      phone: source.phone,
      street: source.street,
      block: source.block,
      city: source.city,
      zipCode: source.zipCode,
      gstin: source.gstin,
      panNumber: source.panNumber,
      placeOfSupply: source.placeOfSupply,
      gstType: source.gstType,
      salesEmployee: source.salesEmployee,
      deliveryDate: source.deliveryDate,
      deliveryAddress: source.deliveryAddress,
      deliveryPinCode: source.deliveryPinCode,
      paymentMode: source.paymentMode,
      financeType: source.financeType,
      financeNumber: source.financeNumber,
      creditType: source.creditType,
      approvedBy: source.approvedBy,
      customerBalance: String(source.customerBalance),
      documentDate: currentDate,
      quotationValidity: "7",
      salesOrderNumber: document.id,
    })) {
      setFormValue(field, value);
    }
    setInvoiceType("GST Tax Invoice");
  }

  function copySalesOrder() {
    const source = salesOrders.find((record) => record.id === selectedSalesOrderId);
    if (!source?.salesOrder) {
      notify("Select a saved sales order with line items.");
      return;
    }
    applySourceDocument(source);
    setSelectedSalesOrder(source);
    setFormValue("salesOrderNumber", source.id);
    notify(`Copied ${source.id} into this invoice.`);
  }

  function searchInvoice() {
    const query = invoiceSearchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter an invoice document number to search.");
      return;
    }
    const invoice = existingOrders.find((record) =>
      record.id.toLowerCase() === query ||
      record.salesInvoice?.chosenInvoiceNumber.toLowerCase() === query,
    );
    if (!invoice) {
      notify("No invoice was found with that document number.");
      return;
    }
    onFindOrder(invoice);
  }

  function generateSerial() {
    setFormValue("serialNumber", `SER-${Date.now().toString().slice(-8)}`);
  }


  function addPayment() {
    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a valid payment amount.");
      return;
    }

    if (amount > balance) {
      notify("Payment amount cannot be greater than the remaining balance.");
      return;
    }

    // Bank Transfer validation
    if (paymentMode === "Bank Transfer") {
      if (
        !transferDate ||
        !paymentGL.trim() ||
        !paymentAccount.trim() ||
        !paymentReference.trim()
      ) {
        notify(
          "Enter Transfer Date, GL, Account, and Reference.",
        );
        return;
      }
    }

    // Card validation
    if (paymentMode === "Card") {
      if (
        !cardExpiryDate ||
        !cardNo.trim() ||
        !cardName.trim() ||
        !voucherNo.trim() ||
        !cardMachine.trim() ||
        !cardPymtType.trim()
      ) {
        notify("Complete all required Card payment fields.");
        return;
      }
    }

    // Cheque validation
    if (paymentMode === "Cheque") {
      if (
        !chequeDate ||
        !chequeNo.trim() ||
        !chequeBankName.trim()
      ) {
        notify(
          "Enter Cheque Date, Cheque No, and Bank Name.",
        );
        return;
      }
    }

    // UPI validation
    if (paymentMode === "UPI") {
      if (
        !upiCardName.trim() ||
        !upiTransId.trim() ||
        !upiMachine.trim()
      ) {
        notify(
          "Enter Card Name, Transaction ID, and Machine.",
        );
        return;
      }
    }

    const newPayment: SalesOrderPayment = {
      mode: paymentMode,
      amount,
      reference: paymentReference.trim(),

      ...(paymentMode === "Bank Transfer"
        ? {
          transferDate,
          gl: paymentGL.trim(),
          account: paymentAccount.trim(),
        }
        : {}),

      ...(paymentMode === "Card"
        ? {
          expiryDate: cardExpiryDate,
          cardNo: cardNo.trim(),
          cardName: cardName.trim(),
          voucherNo: voucherNo.trim(),
          machine: cardMachine.trim(),
          pymtType: cardPymtType.trim(),
        }
        : {}),

      ...(paymentMode === "Cheque"
        ? {
          chequeDate,
          chequeNo: chequeNo.trim(),
          bankName: chequeBankName.trim(),
        }
        : {}),

      ...(paymentMode === "UPI"
        ? {
          cardName: upiCardName.trim(),
          transId: upiTransId.trim(),
          machine: upiMachine.trim(),
        }
        : {}),
    };

    setPayments((current) => [...current, newPayment]);

    // Close popup after payment is added
    setShowPaymentModal(false);

    // Reset payment entry fields
    handlePaymentModeChangeReset();
  }

  function handlePaymentModeChangeReset() {
    setPaymentAmount("");
    setPaymentReference("");

    setTransferDate("");
    setPaymentGL("");
    setPaymentAccount("");

    setCardExpiryDate("");
    setCardNo("");
    setCardName("");
    setVoucherNo("");
    setCardMachine("");
    setCardPymtType("");

    setChequeDate("");
    setChequeNo("");
    setChequeBankName("");

    setUpiTransId("");
    setUpiCardName("");
    setUpiMachine("");
  }


  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) {
      notify("Add at least one item to the sales order.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const party = String(form.get("customerName") ?? "").trim();
    const date = String(form.get("documentDate") ?? "");
    const deliveryDate = String(form.get("deliveryDate") ?? "");
    const discountRate = Number(discountPercent);
    const taxRate = Number(taxPercent);
    const tcsRate = Number(tcsPercent);
    const exchangeValue = exchange ? Number(exchangeAmount) : 0;
    const financeDp = Number(financeDownPayment);
    const roundingValue = Number(rounding);
    const customerBalance = Number(form.get("customerBalance") ?? 0);
    const quotationValidity = Number(form.get("quotationValidity") ?? 7);
    const appliedAmount = kind === "invoice" ? Number(invoiceAppliedAmount) : 0;

    if (
      !party ||
      !date ||
      !deliveryDate ||
      !Number.isFinite(discountRate) ||
      discountRate < 0 ||
      discountRate > 100 ||
      !Number.isFinite(taxRate) ||
      taxRate < 0 || taxRate > 100 ||
      !Number.isFinite(tcsRate) || tcsRate < 0 || tcsRate > 100 ||
      !Number.isFinite(exchangeValue) || exchangeValue < 0 ||
      !Number.isFinite(financeDp) || financeDp < 0 ||
      !Number.isFinite(roundingValue) ||
      !Number.isFinite(customerBalance) || customerBalance < 0 ||
      !Number.isFinite(appliedAmount) || appliedAmount < 0 ||
      (kind === "sales-quotation" &&
        (!Number.isInteger(quotationValidity) || quotationValidity < 1 || quotationValidity > 365))
    ) {
      notify("Complete the customer, dates, discount, and tax fields.");
      return;
    }

    const salesOrder = {
      customerCode: String(form.get("customerCode") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      customerBalance,
      street: String(form.get("street") ?? "").trim(),
      block: String(form.get("block") ?? "").trim(),
      city: String(form.get("city") ?? "").trim(),
      zipCode: String(form.get("zipCode") ?? "").trim(),
      gstin: String(form.get("gstin") ?? "").trim(),
      panNumber: String(form.get("panNumber") ?? "").trim(),
      placeOfSupply: String(form.get("placeOfSupply") ?? "").trim(),
      gstType: String(form.get("gstType") ?? ""),
      salesEmployee: String(form.get("salesEmployee") ?? "").trim(),
      deliveryDate,
      deliveryAddress: String(form.get("deliveryAddress") ?? "").trim(),
      deliveryPinCode: String(form.get("deliveryPinCode") ?? "").trim(),
      paymentMode: String(form.get("paymentMode") ?? ""),
      exchange,
      exchangeAmount: exchangeValue,
      financeType: String(form.get("financeType") ?? ""),
      financeNumber: String(form.get("financeNumber") ?? "").trim(),
      creditType: String(form.get("creditType") ?? ""),
      approvedBy: String(form.get("approvedBy") ?? "").trim(),
      financeDownPayment: financeDp,
      rounding: roundingValue,
      tcsPercent: tcsRate,
      discountPercent: discountRate,
      taxPercent: taxRate,
      payments,
      remarks: String(form.get("remarks") ?? "").trim(),
      items,
    };

    if (financeDp + paidTotal + appliedAmount > total || total <= 0) {
      notify("The total, payments, advance applied, and finance down payment do not balance.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        party,
        amount: total,
        date,
        reference: kind === "sales-quotation"
          ? `Quotation · ${quotationValidity} days`
          : kind === "invoice"
            ? `${String(form.get("transactionType") ?? "Sales Invoice")} · ${invoiceType}`
            : `Delivery · ${deliveryDate} · ${salesOrder.paymentMode}`,
        details: `${items.length} items${salesOrder.remarks ? ` · ${salesOrder.remarks}` : ""}`,
        salesOrder,
        ...(kind === "invoice"
          ? {
            salesInvoice: {
              salesOrderNumber: String(form.get("salesOrderNumber") ?? "").trim(),
              transactionType: String(form.get("transactionType") ?? "Sales Invoice") as SalesInvoiceDetails["transactionType"],
              invoiceType,
              serialNumber: String(form.get("serialNumber") ?? "").trim(),
              chosenInvoiceNumber: String(form.get("chosenInvoiceNumber") ?? "").trim(),
              appliedAmount,
              refBy: String(form.get("refBy") ?? "").trim(),
              warrantyIncluded: items.some((item) => item.warranty),
              export: form.get("export") === "on",
              delivery: form.get("delivery") === "on",
            },
          }
          : {}),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form ref={formRef} noValidate className={`sales-order-form${kind === "invoice" ? " sales-invoice-form" : ""}`} onSubmit={submitOrder}>
      <FormTabs>
        <div className="sales-order-layout">
          <div className="sales-order-main-column">
            <section className="sales-order-section">
              <div className="sales-order-section-heading">
                <h3>{kind === "invoice" ? "Sales invoice" : "Customer details"}</h3>
              </div>
              {kind !== "sales-order" && (
                <div className="sales-order-tools">
                  <label className="form-field sales-order-customer-search">
                    <span>Search customer</span>
                    <Input
                      value={customerSearch}
                      list="sales-order-customers"
                      onChange={(event) => {
                        const value = event.target.value;
                        setCustomerSearch(value);
                        const customer = customers.find((candidate) =>
                          `${candidate.id} · ${candidate.name}`.toLowerCase() === value.toLowerCase() ||
                          candidate.id.toLowerCase() === value.toLowerCase() ||
                          candidate.name.toLowerCase() === value.toLowerCase() ||
                          candidate.phone === value,
                        );
                        if (customer) chooseCustomer(customer);
                      }}
                      placeholder="Search by code, name, or mobile"
                    />
                    <datalist id="sales-order-customers">
                      {customers.map((customer) => (
                        <option key={customer.id} value={`${customer.id} · ${customer.name}`}>
                          {customer.phone}
                        </option>
                      ))}
                    </datalist>
                  </label>
                  {kind === "invoice" && (
                    <>
                      <div className="sales-order-copy-control">
                        <label className="form-field">
                          <span>Copy from SO</span>
                          <Select value={selectedSalesOrderId} onChange={(event) => setSelectedSalesOrderId(event.target.value)}>
                            <option value="">Select sales order</option>
                            {salesOrders.filter((order) => order.salesOrder).map((order) => (
                              <option key={order.id} value={order.id}>{order.id} · {order.party}</option>
                            ))}
                          </Select>
                        </label>
                        <Button type="button" variant="secondary" disabled={!selectedSalesOrderId} onClick={copySalesOrder}>Copy from SO</Button>
                      </div>
                      <div className="sales-order-copy-control">
                        <label className="form-field">
                          <span>Search invoice</span>
                          <Input value={invoiceSearchNumber} onChange={(event) => setInvoiceSearchNumber(event.target.value)} placeholder="Invoice document number" />
                        </label>
                        <Button type="button" variant="secondary" onClick={searchInvoice}>Search</Button>
                      </div>
                    </>
                  )}
                </div>
              )}
              {kind === "invoice" && selectedSalesOrder && (
                <p className="sales-order-copy-notice">
                  Invoice copied from {selectedSalesOrder.id}. The sales order remains unchanged.
                </p>
              )}
              {kind === "invoice" && (
                <>
                  <Input type="hidden" name="salesOrderNumber" />
                  <Input type="hidden" name="transactionType" value="Sales Invoice" />
                  <Input type="hidden" name="invoiceType" value={invoiceType} />
                  <Input type="hidden" name="serialNumber" />
                  <Input type="hidden" name="chosenInvoiceNumber" />
                  <Input type="hidden" name="refBy" />
                </>
              )}
              <div className="sales-order-grid sales-order-grid-four">
                <div className="form-field customer-code-autocomplete">
                  <label htmlFor="sales-order-customer-code">Customer code</label>

                  <Input
                    id="sales-order-customer-code"
                    name="customerCode"
                    className="autocomplete-input"
                    value={customerCodeSearch}
                    maxLength={40}
                    autoComplete="off"
                    placeholder="Search customer code..."
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={
                      showCustomerCodeSuggestions &&
                      customerCodeSearch.trim().length >=
                      API_ROUTES.customerSearch.minCharacters
                    }
                    aria-controls="customer-code-suggestions"
                    onFocus={() => setShowCustomerCodeSuggestions(true)}
                    onChange={(event) => {
                      const value = event.target.value;

                      customerDetailsAbortRef.current?.abort();
                      customerDetailsAbortRef.current = null;
                      setCustomerCodeSearch(value);
                      setSelectedCustomerCode("");
                      setShowCustomerCodeSuggestions(true);
                      setCustomerCodeSuggestions([]);
                      setSelectedCustomer(null);
                      setCustomerDetailsLoading(false);
                      setCustomerDetailsError("");
                      setShowCustomerDetailsModal(false);

                      setFormValue("customerCode", value);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setShowCustomerCodeSuggestions(false);
                      }
                    }}
                    onBlur={() => setShowCustomerCodeSuggestions(false)}
                  />

                  {showCustomerCodeSuggestions &&
                    customerCodeSearch.trim().length >=
                    API_ROUTES.customerSearch.minCharacters && (
                      <div
                        id="customer-code-suggestions"
                        className="customer-code-suggestions"
                        role="listbox"
                        aria-label="Customer code suggestions"
                      >
                        {customerCodeLoading ? (
                          <div className="customer-code-message" role="status">
                            Searching customers...
                          </div>
                        ) : customerCodeSuggestions.length === 0 ? (
                          <div className="customer-code-message" role="status">
                            No matching customers found.
                          </div>
                        ) : (
                          <>
                            <div className="customer-code-suggestions-heading" aria-hidden="true">
                              <span>Matching customer codes</span>
                              <span>{customerCodeSuggestions.length}</span>
                            </div>
                            {customerCodeSuggestions.map((customer) => (
                              <button
                                key={customer.custId}
                                type="button"
                                role="option"
                                aria-selected={
                                  customerCodeSearch === customer.custId
                                }
                                className="customer-code-option"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => chooseCustomerCode(customer)}
                              >
                                <span className="customer-code-option-value">
                                  {customer.custId}
                                </span>
                                <span className="customer-code-option-action">
                                  Select customer
                                </span>
                                <Icon name="chevron-right" size={14} />
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                </div>
                <div className="customer-details-trigger">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!selectedCustomerCode}
                    onClick={() => {
                      setShowCustomerCodeSuggestions(false);
                      setShowCustomerDetailsModal(true);
                    }}
                  >
                    {customerDetailsLoading ? "Loading customer..." : "Customer details"}
                  </Button>
                </div>
                {/* <label className="form-field"><span>Sales employee</span><Input name="salesEmployee" placeholder="Employee name" maxLength={80} /></label> */}
                <label className="form-field sales-employee-autocomplete">
                  <span>Sales employee</span>

                  <Input
                    name="salesEmployee"
                    value={salesEmployeeSearch}
                    placeholder={
                      salesEmployeeLoading
                        ? "Loading employees..."
                        : "Search sales employee..."
                    }
                    maxLength={80}
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showSalesEmployeeSuggestions}
                    aria-controls="sales-employee-suggestions"
                    onFocus={() => setShowSalesEmployeeSuggestions(true)}
                    onChange={(event) => {
                      setSalesEmployeeSearch(event.target.value);
                      setShowSalesEmployeeSuggestions(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setShowSalesEmployeeSuggestions(false);
                      }
                    }}
                    onBlur={() => {
                      setShowSalesEmployeeSuggestions(false);
                    }}
                  />

                  {showSalesEmployeeSuggestions && (
                    <div
                      id="sales-employee-suggestions"
                      className="customer-code-suggestions sales-employee-suggestions"
                      role="listbox"
                      aria-label="Sales employee suggestions"
                    >
                      {salesEmployeeLoading ? (
                        <div className="customer-code-message" role="status">
                          Loading employees...
                        </div>
                      ) : filteredSalesEmployees.length > 0 ? (
                        <>
                          <div
                            className="customer-code-suggestions-heading"
                            aria-hidden="true"
                          >
                            <span>Matching sales employees</span>
                            <span>{filteredSalesEmployees.length}</span>
                          </div>
                          {filteredSalesEmployees.map((employee) => (
                            <button
                              key={employee.SlpName}
                              type="button"
                              role="option"
                              aria-selected={salesEmployeeSearch === employee.SlpName}
                              className="customer-code-option"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                setSalesEmployeeSearch(employee.SlpName);
                                setFormValue("salesEmployee", employee.SlpName);
                                setSelectedItemDetailsList((current) =>
                                  current.map((item) => ({
                                    ...item,
                                    salesEmployee: employee.SlpName,
                                  })),
                                );
                                setItems((current) =>
                                  current.map((item) => ({
                                    ...item,
                                    salesEmployee: employee.SlpName,
                                  })),
                                );
                                setShowSalesEmployeeSuggestions(false);
                              }}
                            >
                              <span className="customer-code-option-value">
                                {employee.SlpName}
                              </span>
                              <span className="customer-code-option-action">
                                Select employee
                              </span>
                              <Icon name="arrow-right" size={14} />
                            </button>
                          ))}
                        </>
                      ) : (
                        <div className="customer-code-message" role="status">
                          No matching employees found.
                        </div>
                      )}
                    </div>
                  )}
                </label>
              </div>
            </section>

            <section className="sales-order-section">
              <div className="sales-order-section-heading">
                <h3>Order items</h3>
                <span>{items.length} items</span>
              </div>
              {kind === "invoice" && (
                <div className="sales-invoice-toolbar">
                  <Button type="button" variant="secondary" onClick={() => setShowAdvancePayment((visible) => !visible)}>
                    <Icon name="wallet" size={15} /> Advance Payment
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => window.print()}>
                    <Icon name="receipt" size={15} /> Print
                  </Button>
                </div>
              )}
              <div className="sales-order-item-entry">
                <label className="form-field sales-order-search-by">
                  <span>Search by</span>
                  <Select value={searchBy} onChange={(event) => setSearchBy(event.target.value)}>
                    <option>BarCode</option><option>Item</option>
                    <option>DONum</option><option>CmbiOff</option>
                  </Select>
                </label>
                <div className="form-field sales-order-item-name">
                  <label htmlFor="sales-order-item-search">Search / item name</label>
                  <div className="item-autocomplete-control">
                    <Input
                      id="sales-order-item-search"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={
                        showProductSuggestions && productSearch.trim().length >= 2
                      }
                      aria-controls="sales-order-item-suggestions"
                      value={productSearch}
                      autoComplete="off"
                      placeholder="Search item name or code..."
                      onChange={(event) => {
                        const value = event.target.value;

                        itemDetailsAbortRef.current?.abort();
                        itemDetailsAbortRef.current = null;
                        setItemDetailsLoading(false);
                        setItemDetailsError("");
                        setProductSearch(value);
                        setItemCode("");
                        setItemName("");
                        setProductSuggestions([]);
                        setProductSearchError("");
                        setProductLoading(value.trim().length >= 2);
                        setShowProductSuggestions(value.trim().length >= 2);
                      }}
                      onFocus={() => {
                        if (productSearch.trim().length >= 2) {
                          setShowProductSuggestions(true);
                        }
                      }}
                      onBlur={() => {
                        setShowProductSuggestions(false);
                      }}
                    />

                    {showProductSuggestions &&
                      productSearch.trim().length >= 2 && (
                        <div
                          id="sales-order-item-suggestions"
                          className="item-autocomplete-dropdown"
                          role="listbox"
                          aria-label="Item suggestions"
                        >
                          {productLoading ? (
                            <div className="item-autocomplete-message" role="status">
                              Searching items...
                            </div>
                          ) : productSearchError ? (
                            <div className="item-autocomplete-message item-autocomplete-error" role="alert">
                              {productSearchError}
                            </div>
                          ) : productSuggestions.length > 0 ? (
                            <>
                              <div className="item-autocomplete-heading" aria-hidden="true">
                                <span>Matching items</span>
                                <span>{productSuggestions.length}</span>
                              </div>
                              {productSuggestions.map((product) => (
                                <button
                                  key={product.code}
                                  type="button"
                                  role="option"
                                  aria-selected={itemCode === product.code}
                                  className="item-autocomplete-option"
                                  onMouseDown={(event) => event.preventDefault()}
                                  onClick={() => {
                                    void selectProduct(product);
                                  }}
                                >
                                  <span className="item-autocomplete-copy">
                                    <span className="item-autocomplete-name">
                                      {product.desc}
                                    </span>
                                    <span className="item-autocomplete-code">
                                      {product.code}
                                    </span>
                                  </span>
                                  <span className="item-autocomplete-action">
                                    Select item
                                  </span>
                                  <Icon name="chevron-right" size={14} />
                                </button>
                              ))}
                            </>
                          ) : (
                            <div className="item-autocomplete-message" role="status">
                              No matching items found.
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                </div>
              </div>
              {itemDetailsLoading && (
                <p className="sales-item-details-status" role="status">
                  Loading details for {itemName}...
                </p>
              )}
              {itemDetailsError && (
                <p className="sales-item-details-status is-error" role="alert">
                  {itemDetailsError}
                </p>
              )}
              {deliveryWarehousesError && (
                <p className="sales-item-details-status is-error" role="alert">
                  Unable to load delivery warehouses: {deliveryWarehousesError}
                </p>
              )}
              {selectedItemDetailsList.length > 0 && (
                <section
                  className="sales-item-details"
                  aria-label="Selected item details"
                  tabIndex={0}
                >
                  <table className="sales-item-details-table">
                    <thead>
                      <tr>
                        <th scope="col">Delete</th>
                        <th scope="col">LineID</th>
                        {itemDetailColumns.map((column) => (
                          <th scope="col" key={column.key}>{column.label}</th>
                        ))}
                        <th scope="col">Delivery Warehouse</th>
                        <th scope="col">Sales Employee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemDetailRows.map((row, rowIndex) => (
                        <tr key={`${row.itemCode}-${rowIndex}`}>
                          <td>
                            <Button
                              type="button"
                              variant="plain"
                              className="sales-order-remove"
                              aria-label={`Delete ${row.itemName}`}
                              onClick={() => {
                                setSelectedItemDetailsList((current) =>
                                  current
                                    .filter((_, index) => index !== rowIndex)
                                    .map((item) => ({
                                      ...item,
                                      orderItemIndex:
                                        item.orderItemIndex > row.orderItemIndex
                                          ? item.orderItemIndex - 1
                                          : item.orderItemIndex,
                                    })),
                                );
                                setItems((current) => {
                                  return row.orderItemIndex < 0 ||
                                    row.orderItemIndex >= current.length
                                    ? current
                                    : current.filter(
                                      (_, index) => index !== row.orderItemIndex,
                                    );
                                });
                                if (itemCode === row.itemCode) {
                                  setItemCode("");
                                  setItemName("");
                                }
                              }}
                            >
                              <Icon name="close" size={15} />
                            </Button>
                          </td>
                          <td>{rowIndex + 1}</td>
                          {itemDetailColumns.map((column) => {
                            const field = row.fields.find(
                              (entry) =>
                                normalizeItemFieldName(entry.key) ===
                                normalizeItemFieldName(column.key),
                            );
                            return (
                              <td key={column.key}>{field?.value ?? "—"}</td>
                            );
                          })}
                          <td>
                            <Select
                              className="sales-item-details-select"
                              aria-label={`Delivery warehouse for ${row.itemName}`}
                              value={row.deliveryWarehouse}
                              disabled={deliveryWarehousesLoading || deliveryWarehouses.length === 0}
                              onChange={(event) =>
                                updateSelectedItemDetail(
                                  rowIndex,
                                  "deliveryWarehouse",
                                  event.target.value,
                                )
                              }
                            >
                              <option value="">
                                {deliveryWarehousesLoading
                                  ? "Loading warehouses..."
                                  : "Select warehouse"}
                              </option>
                              {deliveryWarehouses.map((warehouse) => (
                                <option key={warehouse.code} value={warehouse.code}>
                                  {warehouse.name} ({warehouse.code})
                                </option>
                              ))}
                            </Select>
                          </td>
                          <td>
                            <Select
                              className="sales-item-details-select"
                              aria-label={`Sales employee for ${row.itemName}`}
                              value={row.salesEmployee}
                              disabled={salesEmployeeLoading || salesEmployees.length === 0}
                              onChange={(event) =>
                                updateSelectedItemDetail(
                                  rowIndex,
                                  "salesEmployee",
                                  event.target.value,
                                )
                              }
                            >
                              <option value="">
                                {salesEmployeeLoading
                                  ? "Loading employees..."
                                  : "Select employee"}
                              </option>
                              {salesEmployees.map((employee) => (
                                <option key={employee.SlpName} value={employee.SlpName}>
                                  {employee.SlpName}
                                </option>
                              ))}
                            </Select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
              {kind === "invoice" && <p className="sales-invoice-order-note">Invoice type: {invoiceType}. When copied from an SO, the source order is not changed.</p>}
            </section>

            <section className="sales-order-section sales-order-details-section">
              <div className="sales-order-section-heading">
                <h3>Order details &amp; totals</h3>
                <Icon name="receipt" size={16} />
              </div>
              <div className="sales-order-details-content">
                <section className="sales-order-details-card">
                  <h3>Document and delivery</h3>
                  <div className="sales-order-details-meta">
                    <div><span>DocNum</span><strong>Auto on save</strong></div>
                    <div><span>Register mode</span><strong>{kind === "invoice" ? "SalesInvoice" : kind === "sales-quotation" ? "SalesQuotation" : "SalesOrder"}</strong></div>
                  </div>
                  <div className="sales-order-details-fields">
                    <label className="form-field"><span>Document date</span><Input name="documentDate" type="date" defaultValue={currentDate} required /></label>
                    <label className="form-field"><span>Delivery date</span><Input name="deliveryDate" type="date" defaultValue={currentDate} required /></label>
                    <label className="form-field"><span>Delivery address</span><Input name="deliveryAddress" maxLength={150} /></label>
                    <label className="form-field"><span>Delivery PIN code</span><Input name="deliveryPinCode" maxLength={12} inputMode="numeric" /></label>
                    <label className="form-field">
                      <span>Payment mode</span>
                      <Select name="paymentMode" defaultValue="Cash"><option>Cash</option><option>UPI</option><option>Card</option><option>Cheque</option><option>Bank Transfer</option></Select>
                    </label>
                    {kind === "sales-quotation" && <label className="form-field"><span>Quotation validity (days)</span><Input name="quotationValidity" type="number" min="1" max="365" defaultValue="7" /></label>}
                    {kind === "invoice" && <label className="sales-invoice-check"><Input name="delivery" type="checkbox" /> Delivery</label>}
                  </div>
                </section>

                <section className="sales-order-details-card">
                  <h3>Exchange and finance</h3>
                  <div className="sales-order-details-fields">
                    <label className="form-field">
                      <span>Exchange</span>
                      <Select value={exchange ? "yes" : "no"} onChange={(event) => setExchange(event.target.value === "yes")}><option value="no">No</option><option value="yes">Yes</option></Select>
                    </label>
                    {exchange && <label className="form-field"><span>Exchange amount</span><Input type="number" min="0" step="0.01" value={exchangeAmount} onChange={(event) => setExchangeAmount(event.target.value)} /></label>}
                    <label className="form-field">
                      <span>Finance type</span>
                      <Select name="financeType" defaultValue="" disabled={dropdownsLoading}>
                        <option value="">{dropdownsLoading ? "Loading finance types..." : "Select finance type"}</option>
                        {shippingTypes.map((item) => <option key={item.TrnspCode} value={item.TrnspCode}>{item.TrnspName || item.TrnspCode}</option>)}
                      </Select>
                    </label>
                    <label className="form-field"><span>Finance number</span><Input name="financeNumber" maxLength={80} /></label>
                    <label className="form-field">
                      <span>Type of credit</span>
                      <Select name="creditType" defaultValue="" disabled={dropdownsLoading}>
                        <option value="">{dropdownsLoading ? "Loading credit types..." : "Select type of credit"}</option>
                        {creditTypes.map((item, index) => <option key={`${item.Descr}-${index}`} value={item.Descr}>{item.Descr}</option>)}
                      </Select>
                    </label>
                    <label className="form-field">
                      <span>Approved by</span>
                      <Select name="approvedBy" defaultValue="" disabled={dropdownsLoading}>
                        <option value="">{dropdownsLoading ? "Loading approvers..." : "Select approver"}</option>
                        {approvals.map((item, index) => <option key={`${item.Descr}-${index}`} value={item.Descr}>{item.Descr}</option>)}
                      </Select>
                    </label>
                    <label className="form-field"><span>Finance down payment</span><Input type="number" min="0" step="0.01" value={financeDownPayment} onChange={(event) => setFinanceDownPayment(event.target.value)} /></label>
                    {kind === "invoice" && <label className="sales-order-details-export"><Input name="export" type="checkbox" /> Export</label>}
                    <label className="form-field sales-order-remarks"><span>Remarks</span><Input name="remarks" maxLength={500} placeholder="Optional order notes" /></label>
                  </div>
                </section>

                <section className="sales-order-details-card sales-order-details-total-section">
                  <h3>Totals and balance</h3>
                  <div className="sales-order-details-fields">
                    <label className="sales-order-rate"><span>Discount (%)</span><Input aria-label="Discount percent" type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} /></label>
                    <label className="sales-order-rate"><span>Tax (%)</span><Input aria-label="Tax percent" type="number" min="0" max="100" step="0.01" value={taxPercent} onChange={(event) => setTaxPercent(event.target.value)} /></label>
                    <label className="sales-order-rate"><span>TCS (%)</span><Input aria-label="TCS percent" type="number" min="0" max="100" step="0.01" value={tcsPercent} onChange={(event) => setTcsPercent(event.target.value)} /></label>
                    <label className="sales-order-rate"><span>Rounding</span><Input aria-label="Rounding amount" type="number" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} /></label>
                  </div>
                  <div className="sales-order-details-total-grid">
                    <div className="sales-order-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
                    <div className="sales-order-total-row"><span>Discount</span><strong>−{formatCurrency(discount)}</strong></div>
                    <div className="sales-order-total-row"><span>Tax</span><strong>{formatCurrency(tax)}</strong></div>
                    <div className="sales-order-total-row"><span>TCS</span><strong>{formatCurrency(tcs)}</strong></div>
                    <div className="sales-order-total-row"><span>Exchange amount</span><strong>{formatCurrency(exchange ? Number(exchangeAmount) || 0 : 0)}</strong></div>
                    <div className="sales-order-total-row"><span>Rounding</span><strong>{formatCurrency(Number(rounding) || 0)}</strong></div>
                    <div className="sales-order-total-row sales-order-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
                    <div className="sales-order-total-row"><span>Payments received</span><strong>{formatCurrency(paidTotal)}</strong></div>
                    {kind === "invoice" && <div className="sales-order-total-row"><span>Advance applied</span><strong>{formatCurrency(Number(invoiceAppliedAmount) || 0)}</strong></div>}
                    <div className="sales-order-total-row"><span>Total finance DP</span><strong>{formatCurrency(Number(financeDownPayment) || 0)}</strong></div>
                    <div className="sales-order-total-row"><span>Customer balance</span><strong>{formatCurrency(Number(customerBalanceValue) || 0)}</strong></div>
                    <div className="sales-order-total-row sales-order-balance"><span>Balance due</span><strong>{formatCurrency(Math.max(0, balance - (kind === "invoice" ? Number(invoiceAppliedAmount) || 0 : 0)))}</strong></div>
                  </div>
                  {selectedCustomer && <small className="sales-order-customer-selected">Customer selected: {selectedCustomer.name}</small>}
                </section>
              </div>
            </section>
          </div>

          <section className="sales-order-section sales-order-payment-section">
            <div className="sales-order-payment-heading">
              <span className="sales-order-payment-icon"><Icon name="wallet" size={18} /></span>
              <div>
                <h3>Payments</h3>
                <p>Record payments received for this order.</p>
              </div>
            </div>
            <div className="sales-order-payment-entry">
              <label className="form-field">
                <span className="sales-order-payment-label">
                  <Icon name="wallet" size={13} />
                  Received payment mode
                </span>

                <Select
                  value={paymentMode}
                  onChange={(event) =>
                    handlePaymentModeChange(
                      event.target.value as SalesOrderPaymentMode,
                    )
                  }
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </Select>
              </label>

              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowPaymentModal(true)}
              >
                <Icon name="plus" size={14} />
                Add Payment
              </Button>
            </div>
            <Modal
              title={`${paymentMode} Payment`}
              description={`Enter ${paymentMode} payment details.`}
              icon="wallet"
              className="sales-payment-dialog"
              hidden={!showPaymentModal}
              onClose={() => setShowPaymentModal(false)}
            >
              <div className="sales-payment-modal-content">

                {/* Payment Amount */}
                <label className="form-field">
                  <span>Payment Amount *</span>

                  <Input
                    type="number"
                    min="0.01"
                    max={balance}
                    step="0.01"
                    value={paymentAmount}
                    onChange={(event) =>
                      setPaymentAmount(event.target.value)
                    }
                    required
                  />
                </label>

                {/* CASH */}
                {paymentMode === "Cash" && (
                  <div className="sales-payment-mode-message">
                    <Icon name="wallet" size={18} />
                    <span>Cash payment selected.</span>
                  </div>
                )}

                {/* BANK TRANSFER */}
                {paymentMode === "Bank Transfer" && (
                  <>
                    <label className="form-field">
                      <span>Transfer Date *</span>

                      <Input
                        type="date"
                        value={transferDate}
                        onChange={(event) =>
                          setTransferDate(event.target.value)
                        }
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>GL *</span>

                      <Input
                        value={paymentGL}
                        onChange={(event) =>
                          setPaymentGL(event.target.value)
                        }
                        placeholder="Enter GL"
                        maxLength={50}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Account *</span>

                      <Input
                        value={paymentAccount}
                        onChange={(event) =>
                          setPaymentAccount(event.target.value)
                        }
                        placeholder="Enter account"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Reference *</span>

                      <Input
                        value={paymentReference}
                        onChange={(event) =>
                          setPaymentReference(event.target.value)
                        }
                        placeholder="Enter transfer reference"
                        maxLength={100}
                        required
                      />
                    </label>
                  </>
                )}

                {/* CARD */}
                {paymentMode === "Card" && (
                  <>
                    <label className="form-field">
                      <span>Expiry Date *</span>

                      <Input
                        type="month"
                        value={cardExpiryDate}
                        onChange={(event) =>
                          setCardExpiryDate(event.target.value)
                        }
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Card No *</span>

                      <Input
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        value={cardNo}
                        onChange={(event) =>
                          setCardNo(
                            event.target.value
                              .replace(/\D/g, "")
                              .slice(0, 19),
                          )
                        }
                        placeholder="Enter card number"
                        maxLength={19}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Card Name *</span>

                      <Input
                        value={cardName}
                        onChange={(event) =>
                          setCardName(event.target.value)
                        }
                        placeholder="Enter card name"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Voucher No *</span>

                      <Input
                        value={voucherNo}
                        onChange={(event) =>
                          setVoucherNo(event.target.value)
                        }
                        placeholder="Enter voucher number"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Machine *</span>

                      <Input
                        value={cardMachine}
                        onChange={(event) =>
                          setCardMachine(event.target.value)
                        }
                        placeholder="Enter machine"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>PymtType *</span>

                      <Select
                        value={cardPymtType}
                        onChange={(event) =>
                          setCardPymtType(event.target.value)
                        }
                        required
                      >
                        <option value="">Select payment type</option>
                        <option value="Credit">Credit</option>
                        <option value="Debit">Debit</option>
                      </Select>
                    </label>
                  </>
                )}

                {/* CHEQUE */}
                {paymentMode === "Cheque" && (
                  <>
                    <label className="form-field">
                      <span>Cheque Date *</span>

                      <Input
                        type="date"
                        value={chequeDate}
                        onChange={(event) =>
                          setChequeDate(event.target.value)
                        }
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Cheque No *</span>

                      <Input
                        value={chequeNo}
                        onChange={(event) =>
                          setChequeNo(event.target.value)
                        }
                        placeholder="Enter cheque number"
                        maxLength={50}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Bank Name *</span>

                      <Input
                        value={chequeBankName}
                        onChange={(event) =>
                          setChequeBankName(event.target.value)
                        }
                        placeholder="Enter bank name"
                        maxLength={100}
                        required
                      />
                    </label>
                  </>
                )}

                {/* UPI */}
                {paymentMode === "UPI" && (
                  <>
                    <label className="form-field">
                      <span>Card Name *</span>

                      <Input
                        value={upiCardName}
                        onChange={(event) =>
                          setUpiCardName(event.target.value)
                        }
                        placeholder="Enter card name"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Trans ID *</span>

                      <Input
                        value={upiTransId}
                        onChange={(event) =>
                          setUpiTransId(event.target.value)
                        }
                        placeholder="Enter transaction ID"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Machine *</span>

                      <Input
                        value={upiMachine}
                        onChange={(event) =>
                          setUpiMachine(event.target.value)
                        }
                        placeholder="Enter machine"
                        maxLength={100}
                        required
                      />
                    </label>
                  </>
                )}

                {/* Cash / UPI / Card / Cheque reference */}
                {paymentMode !== "Bank Transfer" && (
                  <label className="form-field">
                    <span>Payment Reference</span>

                    <Input
                      value={paymentReference}
                      onChange={(event) =>
                        setPaymentReference(event.target.value)
                      }
                      placeholder="Enter payment reference"
                      maxLength={100}
                    />
                  </label>
                )}

              </div>

              <div className="modal-actions sales-payment-modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  onClick={addPayment}
                >
                  <Icon name="check" size={15} />
                  Save Payment
                </Button>
              </div>
            </Modal>
            {kind === "invoice" && showAdvancePayment && (
              <div className="sales-invoice-advance">
                <label className="form-field">
                  <span className="sales-order-payment-label"><Icon name="wallet" size={13} /> Advance applied to this invoice</span>
                  <Input
                    type="number"
                    min="0"
                    max={Math.max(0, total - paidTotal - (Number(financeDownPayment) || 0))}
                    step="0.01"
                    value={invoiceAppliedAmount}
                    onChange={(event) => setInvoiceAppliedAmount(event.target.value)}
                  />
                </label>
                <span>Apply an existing customer advance without adding it as a new payment.</span>
              </div>
            )}
            <div className="sales-order-payments">
              {payments.length > 0 ? (
                payments.map((payment, index) => (
                  <div
                    key={`${payment.mode}-${index}`}
                    className="sales-order-payment-item"
                  >
                    <div className="sales-order-payment-info">
                      <div className="sales-order-payment-method">
                        <span className="sales-order-payment-method-icon">
                          <Icon name="wallet" size={14} />
                        </span>

                        <span>{payment.mode}</span>
                      </div>

                      {/* Bank Transfer Details */}
                      {payment.mode === "Bank Transfer" && (
                        <div className="sales-payment-saved-details">
                          <span>Transfer Date: {payment.transferDate}</span>
                          <span>GL: {payment.gl}</span>
                          <span>Account: {payment.account}</span>
                          <span>Reference: {payment.reference}</span>
                        </div>
                      )}

                      {/* Card Details */}
                      {payment.mode === "Card" && (
                        <div className="sales-payment-saved-details">
                          <span>Expiry: {payment.expiryDate}</span>

                          <span>
                            Card: **** {payment.cardNo?.slice(-4)}
                          </span>

                          <span>Card Name: {payment.cardName}</span>
                          <span>Voucher: {payment.voucherNo}</span>
                          <span>Machine: {payment.machine}</span>
                          <span>Payment Type: {payment.pymtType}</span>
                        </div>
                      )}

                      {/* Cheque Details */}
                      {payment.mode === "Cheque" && (
                        <div className="sales-payment-saved-details">
                          <span>Cheque Date: {payment.chequeDate}</span>
                          <span>Cheque No: {payment.chequeNo}</span>
                          <span>Bank: {payment.bankName}</span>
                        </div>
                      )}

                      {/* UPI Details */}
                      {payment.mode === "UPI" && (
                        <div className="sales-payment-saved-details">
                          <span>Card Name: {payment.cardName}</span>
                          <span>Transaction ID: {payment.transId}</span>
                          <span>Machine: {payment.machine}</span>
                        </div>
                      )}

                      {/* Cash Details */}
                      {payment.mode === "Cash" && payment.reference && (
                        <div className="sales-payment-saved-details">
                          <span>Reference: {payment.reference}</span>
                        </div>
                      )}
                    </div>

                    {/* Payment Amount */}
                    <strong className="sales-order-payment-amount">
                      {formatCurrency(payment.amount)}
                    </strong>

                    {/* Remove Payment */}
                    <Button
                      type="button"
                      variant="plain"
                      className="sales-order-remove"
                      aria-label={`Remove payment ${index + 1}`}
                      onClick={() =>
                        setPayments((current) =>
                          current.filter(
                            (_, paymentIndex) => paymentIndex !== index,
                          ),
                        )
                      }
                    >
                      <Icon name="close" size={14} />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="sales-order-payments-empty">
                  Added payments will appear here.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="modal-actions sales-order-actions">
          <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>Cancel</Button>
          <Button type="button" variant="secondary" disabled={saving} onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
          <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : kind === "invoice" ? "Add invoice" : kind === "sales-quotation" ? "Add quotation" : "Add sales order"}</Button>
        </div>
      </FormTabs>
      <Modal
        title="Customer details"
        description={`Customer information for ${customerCodeSearch || "the selected customer"}.`}
        icon="users"
        className="customer-details-dialog"
        hidden={!showCustomerDetailsModal}
        onClose={() => setShowCustomerDetailsModal(false)}
      >
        {customerDetailsLoading && (
          <p className="customer-details-status" role="status">
            Loading customer details...
          </p>
        )}
        {customerDetailsError && (
          <p className="customer-details-error" role="alert">
            {customerDetailsError}
          </p>
        )}
        <div className="customer-details-fields">
          <label className="form-field">
            <span>Name *</span>
            <Input
              name="customerName"
              minLength={2}
              maxLength={100}
              placeholder="Customer name"
              required
            />
          </label>
          <label className="form-field">
            <span>Mobile number</span>
            <Input name="phone" type="tel" maxLength={20} placeholder="+91" />
          </label>
          <label className="form-field">
            <span>Customer balance</span>
            <Input
              name="customerBalance"
              type="number"
              step="0.01"
              value={customerBalanceValue}
              onChange={(event) => setCustomerBalanceValue(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>GSTIN</span>
            <Input name="gstin" maxLength={20} />
          </label>
          <label className="form-field">
            <span>ZIP code</span>
            <Input name="zipCode" maxLength={12} inputMode="numeric" />
          </label>
          <label className="form-field">
            <span>Street</span>
            <Input name="street" maxLength={100} />
          </label>
          <label className="form-field">
            <span>Block</span>
            <Input name="block" maxLength={60} />
          </label>
          <label className="form-field">
            <span>City</span>
            <Input name="city" maxLength={60} />
          </label>
          <label className="form-field">
            <span>PAN number</span>
            <Input name="panNumber" maxLength={20} />
          </label>
          <label className="form-field">
            <span>Place of supply</span>
            <Select name="placeOfSupply" defaultValue="" disabled={dropdownsLoading}>
              <option value="">
                {dropdownsLoading
                  ? "Loading places..."
                  : "Select place of supply"}
              </option>
              {placeOfSupplyList.map((item) => (
                <option key={item.Code || item.Name} value={item.Name}>
                  {item.Name}
                </option>
              ))}
            </Select>
          </label>
          <label className="form-field">
            <span>GST type</span>
            <Select name="gstType" defaultValue="" disabled={dropdownsLoading}>
              <option value="">
                {dropdownsLoading ? "Loading GST types..." : "Select GST type"}
              </option>
              {gstTypes.map((item) => (
                <option key={item.Code || item.Name} value={item.Name}>
                  {item.Name}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="modal-actions customer-details-actions">
          <Button
            type="button"
            onClick={() => setShowCustomerDetailsModal(false)}
          >
            Done
          </Button>
        </div>
      </Modal>
    </form>
  );
}