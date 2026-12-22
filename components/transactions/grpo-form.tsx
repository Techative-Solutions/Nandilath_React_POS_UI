"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormTabs } from "@/components/ui/form-tabs";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/hooks/use-toast";
import {
  handleDropdownKeyNavigation,
  useTransactionShortcuts,
} from "@/hooks/use-transaction-shortcuts";
import {
  fillGRPOAPShipFrom,
  fillGRPOShipFromList,
  fillGRPOShiptoAddress,
  fillGRPOTaxCodes,
  fillGRPOWarehouses,
  searchGRPOCustomer,
  type GRPOCustomerSearchItem,
  type GRPOShipToAddress,
} from "@/services/grpo";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GRPODetails,
  GRPORow,
} from "@/types/pos";

type GRPOFormProps = {
  currentDate: string;
  existingGRPOs: BusinessTransaction[];
  onCancel: () => void;
  onFindGRPO: (grpo: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

type SupplierOption = {
  code: string;
  name: string;
  phone: string;
  street: string;
  block: string;
  city: string;
  zipCode: string;
  gstNo: string;
  shipFrom: string;
};

type ProductOption = {
  code: string;
  name: string;
  cost: number;
  taxCode: string;
  branchStock: number;
  warehouseStock: number;
};

type AttachmentItem = {
  id: string;
  fileName: string;
  filePath: string;
  type: string;
};

type FreightRow = {
  id: string;
  freightName: string;
  remarks: string;
  netAmount: string;
  taxCode: string;
};

const defaultFreightRows: FreightRow[] = [
  {
    id: "freight-1",
    freightName: "TCS-0.075",
    remarks: "",
    netAmount: "0.00",
    taxCode: "SG+CG@0",
  },
];

const suppliers: SupplierOption[] = [
  {
    code: "BRAN00004",
    name: "NANDILATH G MART EKM",
    phone: "+91 98470 11223",
    street: "TOLL JUNCTION",
    block: "EDAPPALLY",
    city: "COCHIN",
    zipCode: "682024",
    gstNo: "32AAACN1234F1Z5",
    shipFrom: "Main",
  },
  {
    code: "SUP-1001",
    name: "Fresh Farms Supply",
    phone: "+91 98470 11223",
    street: "Market Road",
    block: "Central",
    city: "Kochi",
    zipCode: "682001",
    gstNo: "",
    shipFrom: "Main",
  },
  {
    code: "SUP-1002",
    name: "Green Valley Wholesale",
    phone: "+91 98470 22334",
    street: "Warehouse Lane",
    block: "South",
    city: "Ernakulam",
    zipCode: "682011",
    gstNo: "",
    shipFrom: "Branch",
  },
  {
    code: "SUP-1003",
    name: "Daily Goods Co.",
    phone: "+91 98470 33445",
    street: "Central Market",
    block: "East",
    city: "Thrissur",
    zipCode: "680001",
    gstNo: "",
    shipFrom: "Main",
  },
];

const products: ProductOption[] = [
  { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%", branchStock: 24, warehouseStock: 68 },
  { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%", branchStock: 15, warehouseStock: 42 },
  { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%", branchStock: 8, warehouseStock: 19 },
  { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%", branchStock: 30, warehouseStock: 55 },
  { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%", branchStock: 18, warehouseStock: 40 },
];

const purchaseOrderCopy: GRPORow[] = [
  {
    lineId: 1,
    itemCode: "ITM-001",
    itemName: "Grocery item",
    quantity: 12,
    unitCost: 1550,
    taxCode: "GST 5%",
    warehouse: "Main",
    taxPercent: 5,
    cashDiscount: 0,
    discount1: 0,
    discount2: 0,
    discount3: 0,
    discount4: 0,
    branchStock: 24,
    warehouseStock: 68,
  },
  {
    lineId: 2,
    itemCode: "ITM-002",
    itemName: "Household item",
    quantity: 5,
    unitCost: 480,
    taxCode: "GST 12%",
    warehouse: "Main",
    taxPercent: 12,
    cashDiscount: 0,
    discount1: 0,
    discount2: 0,
    discount3: 0,
    discount4: 0,
    branchStock: 15,
    warehouseStock: 42,
  },
];

const goodsReturnCopy: GRPORow[] = [
  {
    lineId: 1,
    itemCode: "ITM-003",
    itemName: "Kitchen item",
    quantity: 2,
    unitCost: 2490,
    taxCode: "GST 18%",
    warehouse: "Branch",
    taxPercent: 18,
    cashDiscount: 0,
    discount1: 0,
    discount2: 0,
    discount3: 0,
    discount4: 0,
    branchStock: 8,
    warehouseStock: 19,
  },
];

function parseAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getTaxRateFromCode(taxCode: string) {
  return Number(taxCode.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
}

function getRowTaxRate(row: GRPORow) {
  return Number.isFinite(row.taxPercent)
    ? Number(row.taxPercent)
    : getTaxRateFromCode(row.taxCode);
}

function getRowLineTotal(row: GRPORow) {
  const gross = (Number(row.quantity) || 0) * (Number(row.unitCost) || 0);
  const discounts = [
    row.cashDiscount ?? 0,
    row.discount1 ?? 0,
    row.discount2 ?? 0,
    row.discount3 ?? 0,
    row.discount4 ?? 0,
  ];
  const net = discounts.reduce((amount, pct) => {
    const safePct = Math.min(100, Math.max(0, Number(pct) || 0));
    return amount * (1 - safePct / 100);
  }, gross);
  return Math.round(net * 100) / 100;
}

function createRow(
  lineId: number,
  product: ProductOption,
  quantity: number
): GRPORow {
  return {
    lineId,
    itemCode: product.code,
    itemName: product.name,
    quantity,
    unitCost: product.cost,
    taxCode: product.taxCode,
    warehouse: "Main",
    taxPercent: getTaxRateFromCode(product.taxCode),
    cashDiscount: 0,
    discount1: 0,
    discount2: 0,
    discount3: 0,
    discount4: 0,
    branchStock: product.branchStock,
    warehouseStock: product.warehouseStock,
  };
}

export function GRPOForm({
  currentDate,
  existingGRPOs,
  onCancel,
  onFindGRPO,
  onSave,
}: GRPOFormProps) {
  const { notify } = useToast();

  const [screenMode, setScreenMode] = useState<"add" | "find">("add");

  const [supplierCode, setSupplierCode] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [supplierSearchType, setSupplierSearchType] = useState<
    "code" | "name" | "phone"
  >("name");
  const [supplierDropdownOpen, setSupplierDropdownOpen] = useState(false);
  const [activeSupplierIndex, setActiveSupplierIndex] = useState(0);
  const [supplierResults, setSupplierResults] = useState<
    GRPOCustomerSearchItem[]
  >([]);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const supplierSkipNextSearch = useRef(false);
  const supplierSelectedRef = useRef(false);
  const supplierDetailsRequestRef = useRef(0);
  const supplierBlurTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  // Additional supplier details displayed inside the Supplier Details popup
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [shipFrom, setShipFrom] = useState("");
  const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
  const [gstNumber, setGstNumber] = useState("");
  const [supplierPopupOpen, setSupplierPopupOpen] = useState(false);
  const [supplierDetailsLoading, setSupplierDetailsLoading] = useState(false);

  const [grnNumber, setGrnNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);

  const [chooseFrom, setChooseFrom] = useState("Item");
  const [itemQuery, setItemQuery] = useState("");
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);

  const [rows, setRows] = useState<GRPORow[]>([]);
  const [taxCodeOptions, setTaxCodeOptions] = useState<string[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<string[]>([]);
  const [vendorReference, setVendorReference] = useState("");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [summaryPopupOpen, setSummaryPopupOpen] = useState(false);

  const [freightRows, setFreightRows] =
    useState<FreightRow[]>(defaultFreightRows);
  const [draftFreightRows, setDraftFreightRows] =
    useState<FreightRow[]>(defaultFreightRows);
  const [freightPopupOpen, setFreightPopupOpen] = useState(false);

  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState("");
  const [attachmentPathInput, setAttachmentPathInput] = useState("");
  const [attachmentsPopupOpen, setAttachmentsPopupOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchNumber, setSearchNumber] = useState("");
  const [findPopupOpen, setFindPopupOpen] = useState(false);
  const [findSearchQuery, setFindSearchQuery] = useState("");
  const [selectedFindId, setSelectedFindId] = useState("");

  const [saving, setSaving] = useState(false);

  const supplierMatches = useMemo(() => {
    const seen = new Set<string>();
    const codeQuery = supplierCode.trim().toLowerCase();
    const nameQuery = supplierName.trim().toLowerCase();
    const phoneQuery = phone.trim().toLowerCase();

    const filtered = supplierResults.filter((item) => {
      if (!item.custId && !item.custName) return false;

      // Matches VB.NET: when Mobil.Length > 0, query filters strictly by County LIKE Mobil%
      if (!phoneQuery) {
        if (
          supplierSearchType === "code" &&
          codeQuery &&
          !item.custId.toLowerCase().includes(codeQuery)
        ) {
          return false;
        }
        if (
          supplierSearchType === "name" &&
          nameQuery &&
          !item.custName.toLowerCase().includes(nameQuery)
        ) {
          return false;
        }
      }

      const key = `${item.custId}|${item.custName}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (supplierSearchType === "code" && codeQuery && !phoneQuery) {
      return [...filtered].sort((a, b) => {
        const aStarts = a.custId.toLowerCase().startsWith(codeQuery) ? 0 : 1;
        const bStarts = b.custId.toLowerCase().startsWith(codeQuery) ? 0 : 1;
        return aStarts - bStarts;
      });
    }

    return filtered;
  }, [supplierResults, supplierSearchType, supplierCode, supplierName, phone]);

  const mobileMatches = useMemo(() => {
    const seen = new Set<string>();
    const query = phone.trim().toLowerCase();
    const filtered = supplierResults.filter((item) => {
      const num = item.phoneNo.trim();
      if (!num) return false;
      if (query && !num.toLowerCase().includes(query)) return false;
      const key = num.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (query) {
      return [...filtered].sort((a, b) => {
        const aStarts = a.phoneNo.toLowerCase().startsWith(query) ? 0 : 1;
        const bStarts = b.phoneNo.toLowerCase().startsWith(query) ? 0 : 1;
        return aStarts - bStarts;
      });
    }

    return filtered;
  }, [supplierResults, phone]);

  useEffect(() => {
    let cancelled = false;

    async function loadDropdownOptions() {
      const userId = 1;
      const [taxResult, whsResult] = await Promise.allSettled([
        fillGRPOTaxCodes(userId),
        fillGRPOWarehouses("GRPO", userId),
      ]);

      if (cancelled) return;

      if (taxResult.status === "fulfilled") {
        setTaxCodeOptions(taxResult.value);
      } else {
        console.error("GRPO FillAPTaxCode error:", taxResult.reason);
      }

      if (whsResult.status === "fulfilled") {
        setWarehouseOptions(whsResult.value);
      } else {
        console.error("GRPO FillAPWarehouse error:", whsResult.reason);
      }
    }

    void loadDropdownOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const trimmedCode = supplierCode.trim();
    const trimmedName = supplierName.trim();
    const trimmedPhone = phone.trim();

    if (supplierSkipNextSearch.current) {
      supplierSkipNextSearch.current = false;
      return;
    }

    // Exact VB.NET trigger condition: active field text length must be > 1
    const canSearch =
      supplierSearchType === "code"
        ? trimmedCode.length > 1
        : supplierSearchType === "name"
          ? trimmedName.length > 1
          : trimmedPhone.length > 1;

    if (!canSearch || screenMode === "find") {
      setSupplierResults([]);
      setSupplierDropdownOpen(false);
      setSupplierLoading(false);
      return;
    }

    const searchParams =
      supplierSearchType === "code"
        ? {
            searchType: "code" as const,
            searchText: trimmedCode || trimmedPhone,
            custCode: trimmedCode,
            custName: trimmedName,
            mobileNo: trimmedPhone,
          }
        : supplierSearchType === "name"
          ? {
              searchType: "name" as const,
              searchText: trimmedName || trimmedPhone,
              custCode: trimmedCode,
              custName: trimmedName,
              mobileNo: trimmedPhone,
            }
          : {
              searchType: "phone" as const,
              searchText: trimmedPhone || trimmedCode || trimmedName,
              custCode: trimmedCode,
              custName: trimmedName,
              mobileNo: trimmedPhone,
            };

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSupplierLoading(true);
        const list = await searchGRPOCustomer(searchParams, controller.signal);
        setSupplierResults(list);
        setActiveSupplierIndex(0);
        setSupplierDropdownOpen(list.length > 0);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("GRPO SearchCustomer error:", error);
        notify(
          error instanceof Error
            ? error.message
            : "Unable to search supplier details.",
          "error"
        );
        setSupplierResults([]);
        setSupplierDropdownOpen(false);
      } finally {
        if (!controller.signal.aborted) {
          setSupplierLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [supplierCode, supplierName, phone, supplierSearchType, screenMode, notify]);

  const itemMatches = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter((item) =>
      [item.code, item.name].some((value) =>
        value.toLowerCase().includes(query)
      )
    );
  }, [itemQuery]);

  const filteredFindResults = useMemo(() => {
    const query = findSearchQuery.trim().toLowerCase();
    const baseQuery = query || searchNumber.trim().toLowerCase();
    if (!baseQuery) return existingGRPOs;
    return existingGRPOs.filter((record) =>
      [
        record.id,
        record.party,
        record.reference,
        record.grpo?.grnNumber ?? "",
        record.grpo?.supplierCode ?? "",
      ].some((val) => val.toLowerCase().includes(baseQuery))
    );
  }, [existingGRPOs, findSearchQuery, searchNumber]);

  const totalQuantity = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0),
    [rows]
  );

  const subtotal = useMemo(
    () =>
      Math.round(
        rows.reduce((sum, row) => sum + getRowLineTotal(row), 0) * 100
      ) / 100,
    [rows]
  );

  const discountAmount = useMemo(
    () =>
      Math.round(
        ((subtotal * parseAmount(discountPercent)) / 100) * 100
      ) / 100,
    [subtotal, discountPercent]
  );

  const freightTax = useMemo(
    () =>
      Math.round(
        freightRows.reduce((sum, row) => {
          const amount = parseAmount(row.netAmount);
          const rate = getTaxRateFromCode(row.taxCode);
          return sum + (amount * rate) / 100;
        }, 0) * 100
      ) / 100,
    [freightRows]
  );

  const tax = useMemo(
    () =>
      Math.round(
        (rows.reduce((sum, row) => {
          const taxRate = getRowTaxRate(row);
          const lineSubtotal = getRowLineTotal(row);
          return (
            sum +
            ((lineSubtotal -
              (lineSubtotal * parseAmount(discountPercent)) / 100) *
              taxRate) /
              100
          );
        }, 0) +
          freightTax) *
          100
      ) / 100,
    [rows, discountPercent, freightTax]
  );

  const calculatedTotal = useMemo(
    () =>
      Math.round(
        (subtotal -
          discountAmount +
          parseAmount(freight) +
          parseAmount(rounding) +
          tax) *
          100
      ) / 100,
    [subtotal, discountAmount, freight, rounding, tax]
  );

  const hasSupplierDetails = Boolean(
    phone.trim() ||
      street.trim() ||
      block.trim() ||
      city.trim() ||
      zipCode.trim() ||
      gstNumber.trim()
  );

  const hasSummaryDetails = Boolean(
    vendorReference.trim() ||
      remarks.trim() ||
      parseAmount(freight) > 0 ||
      parseAmount(discountPercent) > 0 ||
      parseAmount(rounding) !== 0
  );

  function selectSupplier(supplier: SupplierOption) {
    supplierSkipNextSearch.current = true;
    supplierSelectedRef.current = true;
    setSupplierCode(supplier.code);
    setSupplierName(supplier.name);
    setPhone(supplier.phone);
    setStreet(supplier.street);
    setBlock(supplier.block);
    setCity(supplier.city);
    setZipCode(supplier.zipCode);
    setGstNumber(supplier.gstNo);
    setShipFrom(supplier.shipFrom || "Main");
    setSupplierDropdownOpen(false);
  }

  function applySupplierAddressDetail(
    detail: GRPOShipToAddress,
    currentCode: string,
    currentName: string,
    currentPhone: string,
    includeGst: boolean
  ) {
    const nextCode = detail.cardCode || currentCode;
    const nextName = detail.cardName || currentName;
    const nextPhone = detail.county.trim() || currentPhone;

    if (
      nextCode !== currentCode ||
      nextName !== currentName ||
      nextPhone !== currentPhone
    ) {
      supplierSkipNextSearch.current = true;
    }

    setSupplierCode(nextCode);
    setSupplierName(nextName);
    setPhone(nextPhone);
    setBlock(detail.block);
    setStreet(detail.street);
    setZipCode(detail.zipCode);
    setCity(detail.city);
    setGstNumber(includeGst ? detail.gstinNo : "");
    return { nextCode, nextName, nextPhone };
  }

  async function selectCustomerCodeName(item: GRPOCustomerSearchItem) {
    if (supplierBlurTimeout.current) {
      clearTimeout(supplierBlurTimeout.current);
    }

    const requestId = ++supplierDetailsRequestRef.current;
    const prevCode = supplierCode;
    const prevName = supplierName;
    const activeCode = item.custId;
    const activeName = item.custName;
    const activePhone = phone;

    if (item.custId !== prevCode || item.custName !== prevName) {
      supplierSkipNextSearch.current = true;
    }
    supplierSelectedRef.current = true;
    setSupplierCode(item.custId);
    setSupplierName(item.custName);
    setShipFrom("");
    setGstNumber("");
    setSupplierDropdownOpen(false);
    setSupplierResults([]);

    setSupplierDetailsLoading(true);
    try {
      const userId = 1;
      const [addressResult, shipFromResult] = await Promise.allSettled([
        fillGRPOShiptoAddress(item.custName, item.custId),
        fillGRPOShipFromList(userId, item.custId),
      ]);

      if (requestId !== supplierDetailsRequestRef.current) {
        return;
      }

      if (addressResult.status === "fulfilled") {
        const detail = addressResult.value[0];
        if (detail) {
          applySupplierAddressDetail(
            detail,
            activeCode,
            activeName,
            activePhone,
            false
          );
        }
      } else {
        notify(
          addressResult.reason instanceof Error
            ? addressResult.reason.message
            : "Unable to load supplier address details.",
          "error"
        );
      }

      if (shipFromResult.status === "fulfilled") {
        setShipFromOptions(shipFromResult.value);
        setShipFrom("");
      } else {
        setShipFromOptions([]);
        setShipFrom("");
        notify(
          shipFromResult.reason instanceof Error
            ? shipFromResult.reason.message
            : "Unable to load Ship From addresses.",
          "error"
        );
      }
    } finally {
      if (requestId === supplierDetailsRequestRef.current) {
        setSupplierDetailsLoading(false);
      }
    }
  }

  async function handleShipFromChange(nextShipFrom: string) {
    setShipFrom(nextShipFrom);
    setSupplierDropdownOpen(false);

    if (screenMode !== "add") {
      return;
    }

    const trimmedShipTo = nextShipFrom.trim();
    const trimmedCode = supplierCode.trim();
    if (!trimmedShipTo) {
      setGstNumber("");
      return;
    }
    if (!trimmedCode) {
      return;
    }

    const requestId = ++supplierDetailsRequestRef.current;
    const currentCode = supplierCode;
    const currentName = supplierName;
    const currentPhone = phone;

    setSupplierDetailsLoading(true);
    try {
      const list = await fillGRPOAPShipFrom(trimmedShipTo, trimmedCode);
      if (requestId !== supplierDetailsRequestRef.current) {
        return;
      }

      const detail = list[0];
      if (!detail) {
        setGstNumber("");
        notify("Supplier Ship From details not found.", "warning");
        return;
      }

      applySupplierAddressDetail(
        detail,
        currentCode,
        currentName,
        currentPhone,
        true
      );
    } catch (error) {
      if (requestId !== supplierDetailsRequestRef.current) {
        return;
      }
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load Supplier Ship From details.",
        "error"
      );
    } finally {
      if (requestId === supplierDetailsRequestRef.current) {
        setSupplierDetailsLoading(false);
      }
    }
  }

  function selectMobileNumber(item: GRPOCustomerSearchItem) {
    if (supplierBlurTimeout.current) {
      clearTimeout(supplierBlurTimeout.current);
    }
    supplierSkipNextSearch.current = true;
    setPhone(item.phoneNo);
    setSupplierDropdownOpen(false);
    setSupplierResults([]);
  }

  function addProductRow(product: ProductOption) {
    if (rows.length >= 50) {
      notify("A GRPO can contain at most 50 item rows.", "warning");
      return;
    }

    setRows((current) => {
      const existingIdx = current.findIndex(
        (row) => row.itemCode === product.code
      );
      if (existingIdx >= 0) {
        return current.map((row, idx) =>
          idx === existingIdx
            ? { ...row, quantity: Number((row.quantity + 1).toFixed(2)) }
            : row
        );
      }
      const nextLineId = Math.max(0, ...current.map((row) => row.lineId)) + 1;
      const baseRow = createRow(nextLineId, product, 1);
      const nextTaxCode =
        taxCodeOptions.length > 0 && !taxCodeOptions.includes(baseRow.taxCode)
          ? taxCodeOptions[0]
          : baseRow.taxCode;
      return [
        ...current,
        {
          ...baseRow,
          warehouse: warehouseOptions[0] ?? baseRow.warehouse,
          taxCode: nextTaxCode,
          taxPercent: getTaxRateFromCode(nextTaxCode),
        },
      ];
    });

    setItemQuery("");
    setItemDropdownOpen(false);
  }

  function updateRowField<K extends keyof GRPORow>(
    lineId: number,
    field: K,
    value: GRPORow[K]
  ) {
    setRows((current) =>
      current.map((item) =>
        item.lineId === lineId ? { ...item, [field]: value } : item
      )
    );
  }

  function copyFrom(source: "po" | "return") {
    const sourceRows = source === "po" ? purchaseOrderCopy : goodsReturnCopy;
    const copiedRows = sourceRows.map((row, index) => ({
      ...row,
      lineId: index + 1,
    }));
    setRows(copiedRows);
    if (!supplierName.trim()) {
      selectSupplier(source === "po" ? suppliers[0] : suppliers[1]);
    }
    setVendorReference(source === "po" ? "PO-2026-0012" : "GRET-2026-0004");
    notify(
      `Copied sample ${source === "po" ? "purchase order" : "goods return"} lines.`
    );
  }

  function createSerial() {
    setSerialNumber(
      `GRN-${currentDate.replace(/-/g, "")}-${String(
        existingGRPOs.length + 1
      ).padStart(3, "0")}`
    );
    notify("GRPO serial number generated.", "success");
  }

  function resetFormFields() {
    setScreenMode("add");
    supplierDetailsRequestRef.current += 1;
    setSupplierDetailsLoading(false);
    setSupplierResults([]);
    setSupplierDropdownOpen(false);
    setSupplierLoading(false);
    supplierSelectedRef.current = false;
    setSupplierCode("");
    setSupplierName("");
    setPhone("");
    setStreet("");
    setBlock("");
    setCity("");
    setZipCode("");
    setShipFrom("");
    setShipFromOptions([]);
    setGstNumber("");
    setGrnNumber("");
    setSerialNumber("");
    setReceivedDate(currentDate);
    setSupplierInvoiceDate(currentDate);
    setItemQuery("");
    setRows([]);
    setVendorReference("");
    setFreight("0");
    setDiscountPercent("0");
    setRounding("0");
    setRemarks("");
    setSummaryPopupOpen(false);
    setFreightRows(defaultFreightRows);
    setDraftFreightRows(defaultFreightRows);
    setFreightPopupOpen(false);
    setAttachments([]);
    setSelectedAttachmentId("");
    setAttachmentPathInput("");
    setSearchNumber("");
    setFindPopupOpen(false);
    setSupplierPopupOpen(false);
    setAttachmentsPopupOpen(false);
  }

  function openFreightPopup() {
    setDraftFreightRows(
      freightRows.length > 0
        ? freightRows.map((row) => ({ ...row }))
        : defaultFreightRows.map((row) => ({ ...row }))
    );
    setFreightPopupOpen(true);
  }

  function addFreightDraftRow() {
    setDraftFreightRows((current) => [
      ...current,
      {
        id: `freight-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        freightName: "",
        remarks: "",
        netAmount: "0.00",
        taxCode: "SG+CG@0",
      },
    ]);
  }

  function updateFreightDraftRow(
    id: string,
    field: keyof Omit<FreightRow, "id">,
    value: string
  ) {
    setDraftFreightRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function removeFreightDraftRow(id: string) {
    setDraftFreightRows((current) => {
      const next = current.filter((row) => row.id !== id);
      return next.length > 0
        ? next
        : [
            {
              id: `freight-${Date.now()}`,
              freightName: "",
              remarks: "",
              netAmount: "0.00",
              taxCode: "SG+CG@0",
            },
          ];
    });
  }

  function confirmFreightPopup() {
    const cleaned = draftFreightRows.map((row) => ({ ...row }));
    const netTotal =
      Math.round(
        cleaned.reduce((sum, row) => sum + parseAmount(row.netAmount), 0) * 100
      ) / 100;
    setFreightRows(cleaned);
    setFreight(String(netTotal));
    setFreightPopupOpen(false);
  }

  function enterFindMode() {
    resetFormFields();
    setScreenMode("find");
    requestAnimationFrame(() => {
      const docInput = document.getElementById("grpo-doc-no");
      if (docInput instanceof HTMLInputElement) {
        docInput.focus();
      }
    });
  }

  function openFindPopup() {
    setFindSearchQuery(searchNumber);
    setSelectedFindId(filteredFindResults[0]?.id ?? "");
    setFindPopupOpen(true);
  }

  function confirmFoundGRPO(targetId?: string) {
    const id = (targetId ?? selectedFindId).trim();
    const found = existingGRPOs.find((item) => item.id === id);
    if (!found) {
      notify("Select a GRPO record from the list.", "warning");
      return;
    }
    setFindPopupOpen(false);
    setScreenMode("add");
    onFindGRPO(found);
  }

  function handleBrowseFile(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    setAttachmentPathInput(file.name);
  }

  function handleUploadAttachment() {
    const trimmed = attachmentPathInput.trim();
    if (!trimmed) {
      notify("Browse or enter a file path first.", "warning");
      return;
    }
    const parts = trimmed.split(/[/\\]/);
    const fileName = parts[parts.length - 1] || trimmed;
    const ext = fileName.includes(".")
      ? fileName.split(".").pop()?.toUpperCase() || "FILE"
      : "FILE";

    const newItem: AttachmentItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fileName,
      filePath: trimmed,
      type: ext,
    };
    setAttachments((prev) => [...prev, newItem]);
    setSelectedAttachmentId(newItem.id);
    setAttachmentPathInput("");
    notify("Attachment added.", "success");
  }

  function handleDeleteAttachment() {
    if (!selectedAttachmentId) {
      notify("Select an attachment row to delete.", "warning");
      return;
    }
    setAttachments((prev) =>
      prev.filter((item) => item.id !== selectedAttachmentId)
    );
    setSelectedAttachmentId("");
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (screenMode === "find") {
      openFindPopup();
      return;
    }
    if (supplierName.trim().length < 2) {
      notify("Enter a supplier name.", "error");
      return;
    }
    if (rows.length === 0) {
      notify("Add at least one item to the goods receipt.", "error");
      return;
    }
    if (
      rows.some(
        (row) =>
          !row.itemCode.trim() ||
          !row.itemName.trim() ||
          !Number.isFinite(row.quantity) ||
          row.quantity <= 0 ||
          !Number.isFinite(row.unitCost) ||
          row.unitCost < 0
      )
    ) {
      notify("Check each item code, name, quantity, and unit cost.", "error");
      return;
    }
    if (calculatedTotal <= 0 || subtotal > 1_000_000_000) {
      notify("Enter valid item costs and receipt adjustments.", "error");
      return;
    }
    if (
      parseAmount(discountPercent) < 0 ||
      parseAmount(discountPercent) > 100 ||
      parseAmount(freight) < 0 ||
      Math.abs(parseAmount(rounding)) > 100_000
    ) {
      notify("Check the freight, discount, rounding, and tax values.", "error");
      return;
    }

    const grpo: GRPODetails = {
      supplierCode: supplierCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      shipFrom,
      grnNumber: grnNumber.trim(),
      serialNumber: serialNumber.trim(),
      gstNumber: gstNumber.trim(),
      receivedDate,
      supplierInvoiceDate,
      registerMode: "GRPO",
      rows,
      totalQuantity,
      vendorReference: vendorReference.trim(),
      totalBeforeDiscount: subtotal,
      freight: parseAmount(freight),
      discountPercent: parseAmount(discountPercent),
      discountAmount,
      rounding: parseAmount(rounding),
      tax,
      total: calculatedTotal,
      remarks: remarks.trim(),
    };

    const input: CreateBusinessTransactionInput = {
      party: supplierName.trim(),
      amount: calculatedTotal,
      date: receivedDate,
      reference: vendorReference.trim() || grnNumber.trim() || "GRPO",
      details: `${totalQuantity} units · ${rows.length} item${
        rows.length === 1 ? "" : "s"
      }`,
      grpo,
    };

    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  useTransactionShortcuts({
    hasOpenModal:
      supplierPopupOpen ||
      summaryPopupOpen ||
      freightPopupOpen ||
      attachmentsPopupOpen ||
      findPopupOpen,
    onEscape: () => {
      if (freightPopupOpen) {
        setFreightPopupOpen(false);
        return;
      }
      setSupplierPopupOpen(false);
      setSummaryPopupOpen(false);
      setAttachmentsPopupOpen(false);
      setFindPopupOpen(false);
    },
    onSearch: enterFindMode,
    onFind: () => {
      if (screenMode === "find") {
        openFindPopup();
      } else {
        enterFindMode();
      }
    },
    onCancel: () => {
      if (screenMode === "find") {
        resetFormFields();
      } else {
        onCancel();
      }
    },
    onSave: () => {
      if (screenMode === "add" && !saving) {
        void submit();
      }
    },
    onFocusItemSearch: () => {
      if (screenMode === "find") return;
      const input = document.getElementById("grpo-item-search");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
      }
    },
    onSerial: createSerial,
    onRemarks: () => setSupplierPopupOpen(true),
  });

  const isFindMode = screenMode === "find";

  return (
    <form
      noValidate
      className="grpo-form stock-transfer-form"
      onSubmit={submit}
    >
      <FormTabs>
        <div className="st-hero-bar">
          <div className="st-route-summary">
            <span className="st-route-label">MODE</span>
            <span className="st-route-chip">GRPO</span>
            {(supplierCode || supplierName) && (
              <span
                className="st-supplier-chip"
                title={[supplierCode, supplierName].filter(Boolean).join(" · ")}
              >
                {[supplierCode, supplierName].filter(Boolean).join(" · ")}
              </span>
            )}
            {city && <span className="st-route-chip">{city}</span>}
          </div>

          <div className="st-hero-metrics">
            <Button
              type="button"
              variant="primary"
              className={`st-hero-search-btn${isFindMode ? " is-active" : ""}`}
              onClick={enterFindMode}
            >
              <Icon name="search" size={13} /> Search{" "}
              <kbd className="st-kbd">F2</kbd>
            </Button>

            <div className="grpo-hero-doc-group">
              <label htmlFor="grpo-doc-no" className="sr-only">
                DocNum
              </label>
              <Input
                id="grpo-doc-no"
                className="grpo-hero-doc-input"
                value={searchNumber}
                readOnly={!isFindMode}
                tabIndex={isFindMode ? undefined : -1}
                placeholder={isFindMode ? "Enter DocNum" : "DocNum"}
                onChange={(event) => setSearchNumber(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && isFindMode) {
                    event.preventDefault();
                    openFindPopup();
                  }
                }}
              />
              <Button
                type="button"
                variant="primary"
                className="st-hero-search-btn"
                onClick={openFindPopup}
                disabled={!isFindMode}
              >
                <Icon name="search" size={13} /> Find{" "}
                <kbd className="st-kbd">F3</kbd>
              </Button>
            </div>
          </div>
        </div>

        <div className="st-main-split">
          <section className="st-card st-items-card">
            <div className="st-card-header">
              <div className="st-card-title-wrap">
                <span className="st-card-icon">
                  <Icon name="grid" size={17} />
                </span>
                <div>
                  <h3>GRPO items</h3>
                </div>
              </div>
              <div className="st-card-badges">
                <span className="st-metric-pill">
                  <span>Lines</span>
                  <strong>{rows.length}</strong>
                </span>
                <span className="st-metric-pill">
                  <span>Total Qty</span>
                  <strong>{totalQuantity}</strong>
                </span>
                <span className="st-metric-pill is-accent">
                  <span>Total</span>
                  <strong>{formatCurrency(calculatedTotal)}</strong>
                </span>
              </div>
            </div>

            <div className="st-item-toolbar">
              <label className="form-field st-field st-inline-field">
                <span>Choose From</span>
                <Select
                  value={chooseFrom}
                  disabled={isFindMode}
                  onChange={(event) => setChooseFrom(event.target.value)}
                >
                  <option value="Item">Item</option>
                  <option value="BarCode">BarCode</option>
                </Select>
              </label>

              <div className="form-field st-field st-inline-field st-autocomplete">
                <label htmlFor="grpo-item-search">
                  Find Item <kbd className="st-kbd">F6</kbd>
                </label>
                <div className="st-input-wrap">
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="grpo-item-search"
                    value={itemQuery}
                    disabled={isFindMode}
                    autoComplete="off"
                    placeholder="Search item code or name"
                    onChange={(event) => {
                      setItemQuery(event.target.value);
                      setActiveItemIndex(0);
                      setItemDropdownOpen(true);
                    }}
                    onFocus={() => setItemDropdownOpen(itemMatches.length > 0)}
                    onBlur={() =>
                      setTimeout(() => setItemDropdownOpen(false), 150)
                    }
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: itemDropdownOpen,
                        items: itemMatches,
                        activeIndex: activeItemIndex,
                        setActiveIndex: setActiveItemIndex,
                        onSelect: addProductRow,
                        onClose: () => setItemDropdownOpen(false),
                        onOpen: () => setItemDropdownOpen(true),
                      })
                    }
                  />
                </div>

                {itemDropdownOpen && itemMatches.length > 0 && !isFindMode && (
                  <div
                    className="st-dropdown st-dropdown-wide"
                    role="listbox"
                    aria-label="GRPO item suggestions"
                  >
                    <div className="st-dropdown-header" aria-hidden="true">
                      <span>Matching items (Enter to select)</span>
                      <span className="st-dropdown-count">
                        {itemMatches.length}
                      </span>
                    </div>
                    {itemMatches.map((item, idx) => (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={idx === activeItemIndex}
                        className={`st-dropdown-option${
                          idx === activeItemIndex ? " is-active" : ""
                        }`}
                        onMouseEnter={() => setActiveItemIndex(idx)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => addProductRow(item)}
                      >
                        <span className="st-dropdown-code">{item.code}</span>
                        <span className="st-dropdown-name">
                          {item.name} · {formatCurrency(item.cost)}
                        </span>
                        <Icon name="plus" size={14} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="st-table-wrap">
              <table className="data-table st-table grpo-items-table">
                <thead>
                  <tr>
                    <th className="grpo-col-delete">Delete</th>
                    <th className="grpo-col-line">LineId</th>
                    <th className="grpo-col-tax">Tax Code</th>
                    <th className="grpo-col-code">Product</th>
                    <th className="grpo-col-whs">Warehouse</th>
                    <th className="grpo-col-desc">Description</th>
                    <th className="grpo-col-tax-rate">Tax</th>
                    <th className="grpo-col-cost">Price</th>
                    <th className="grpo-col-total">Line Total</th>
                    <th className="grpo-col-cash-disc">Cash Discount</th>
                    <th className="grpo-col-disc">Discount1</th>
                    <th className="grpo-col-disc">Discount2</th>
                    <th className="grpo-col-disc">Discount3</th>
                    <th className="grpo-col-disc">Discount4</th>
                    <th className="grpo-col-qty">Quantity</th>
                    <th className="grpo-col-branch-stock">Branch Stock</th>
                    <th className="grpo-col-whs-stock">Warehouse Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={17} className="st-empty-cell">
                        <div className="st-empty-inner">
                          <span className="st-empty-icon">
                            <Icon name="package" size={18} />
                          </span>
                          <span>
                            Search items above or use Copy From PO / Copy From
                            GReturn.
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr key={row.lineId}>
                        <td className="grpo-col-delete">
                          <button
                            type="button"
                            tabIndex={-1}
                            className="st-remove-btn"
                            aria-label={`Delete item ${row.itemName}`}
                            disabled={isFindMode}
                            onClick={() =>
                              setRows((current) =>
                                current
                                  .filter((item) => item.lineId !== row.lineId)
                                  .map((item, idx) => ({
                                    ...item,
                                    lineId: idx + 1,
                                  }))
                              )
                            }
                          >
                            ×
                          </button>
                        </td>
                        <td className="grpo-col-line">
                          <span className="st-line-badge">{row.lineId}</span>
                        </td>
                        <td className="grpo-col-tax">
                          <Select
                            className="st-grid-select"
                            value={row.taxCode}
                            disabled={isFindMode}
                            onChange={(event) => {
                              const nextTaxCode = event.target.value;
                              setRows((current) =>
                                current.map((item) =>
                                  item.lineId === row.lineId
                                    ? {
                                        ...item,
                                        taxCode: nextTaxCode,
                                        taxPercent:
                                          getTaxRateFromCode(nextTaxCode),
                                      }
                                    : item
                                )
                              );
                            }}
                          >
                            {taxCodeOptions.length === 0 && !row.taxCode && (
                              <option value=""></option>
                            )}
                            {row.taxCode &&
                              !taxCodeOptions.includes(row.taxCode) && (
                                <option value={row.taxCode}>
                                  {row.taxCode}
                                </option>
                              )}
                            {taxCodeOptions.map((code) => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="grpo-col-code">
                          <span className="st-code-pill">{row.itemCode}</span>
                        </td>
                        <td className="grpo-col-whs">
                          <Select
                            className="st-grid-select"
                            value={row.warehouse}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "warehouse",
                                event.target.value
                              )
                            }
                          >
                            {warehouseOptions.length === 0 &&
                              !row.warehouse && <option value=""></option>}
                            {row.warehouse &&
                              !warehouseOptions.includes(row.warehouse) && (
                                <option value={row.warehouse}>
                                  {row.warehouse}
                                </option>
                              )}
                            {warehouseOptions.map((whs) => (
                              <option key={whs} value={whs}>
                                {whs}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="grpo-col-desc" title={row.itemName}>
                          {row.itemName}
                        </td>
                        <td className="grpo-col-tax-rate">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Tax % for ${row.itemName}`}
                            value={getRowTaxRate(row)}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "taxPercent",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-cost">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Price for ${row.itemName}`}
                            value={row.unitCost}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "unitCost",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-total">
                          {formatCurrency(getRowLineTotal(row))}
                        </td>
                        <td className="grpo-col-cash-disc">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`CashDiscount for ${row.itemName}`}
                            value={row.cashDiscount ?? 0}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "cashDiscount",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-disc">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount1 for ${row.itemName}`}
                            value={row.discount1 ?? 0}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "discount1",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-disc">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount2 for ${row.itemName}`}
                            value={row.discount2 ?? 0}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "discount2",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-disc">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount3 for ${row.itemName}`}
                            value={row.discount3 ?? 0}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "discount3",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-disc">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount4 for ${row.itemName}`}
                            value={row.discount4 ?? 0}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "discount4",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-qty">
                          <Input
                            type="number"
                            min="0.01"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Quantity for ${row.itemName}`}
                            value={row.quantity}
                            disabled={isFindMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "quantity",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
                        </td>
                        <td className="grpo-col-branch-stock">
                          <span className="st-stock-pill">
                            {(row.branchStock ?? 0).toFixed(2)}
                          </span>
                        </td>
                        <td className="grpo-col-whs-stock">
                          <span className="st-stock-pill">
                            {(row.warehouseStock ?? 0).toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="st-card st-details-card">
            <div className="st-card-header">
              <div className="st-card-title-wrap">
                <span className="st-card-icon">
                  <Icon name="package" size={17} />
                </span>
                <div>
                  <h3>GRPO details</h3>
                </div>
              </div>
            </div>

            <div className="stock-transfer-fields">
              <div className="form-field st-field st-autocomplete">
                <label htmlFor="grpo-supplier-code">Supplier code</label>
                <div
                  className={`st-input-wrap${
                    supplierLoading && supplierSearchType === "code"
                      ? " has-status"
                      : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="grpo-supplier-code"
                    value={supplierCode}
                    disabled={isFindMode}
                    autoComplete="off"
                    placeholder="Supplier code"
                    onChange={(event) => {
                      setSupplierSearchType("code");
                      setSupplierCode(event.target.value);
                      if (supplierSelectedRef.current) {
                        supplierSelectedRef.current = false;
                        setSupplierName("");
                      }
                      setActiveSupplierIndex(0);
                    }}
                    onFocus={() => {
                      const sameType = supplierSearchType === "code";
                      if (!sameType) {
                        supplierSkipNextSearch.current = false;
                      }
                      setSupplierSearchType("code");
                      if (sameType && supplierMatches.length > 0) {
                        setSupplierDropdownOpen(true);
                      } else {
                        setSupplierDropdownOpen(false);
                      }
                    }}
                    onBlur={() => {
                      supplierBlurTimeout.current = setTimeout(() => {
                        setSupplierDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen:
                          supplierSearchType === "code" && supplierDropdownOpen,
                        items: supplierMatches,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: selectCustomerCodeName,
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={50}
                  />
                  {supplierLoading && supplierSearchType === "code" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>
                {supplierSearchType === "code" &&
                  supplierDropdownOpen &&
                  supplierMatches.length > 0 && (
                    <div
                      className="st-dropdown"
                      role="listbox"
                      aria-label="Supplier code suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">
                          {supplierMatches.length}
                        </span>
                      </div>
                      {supplierMatches.map((sup, idx) => (
                        <button
                          key={`${sup.custId}-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={
                            supplierCode === sup.custId ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeSupplierIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => selectCustomerCodeName(sup)}
                        >
                          <span className="st-dropdown-code">{sup.custId}</span>
                          <span className="st-dropdown-name">
                            {sup.custName}
                          </span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="form-field st-field st-autocomplete">
                <label htmlFor="grpo-supplier-name">Name</label>
                <div
                  className={`st-input-wrap${
                    supplierLoading && supplierSearchType === "name"
                      ? " has-status"
                      : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="grpo-supplier-name"
                    value={supplierName}
                    disabled={isFindMode}
                    autoComplete="off"
                    placeholder="Supplier name"
                    onChange={(event) => {
                      setSupplierSearchType("name");
                      setSupplierName(event.target.value);
                      if (supplierSelectedRef.current) {
                        supplierSelectedRef.current = false;
                        setSupplierCode("");
                      }
                      setActiveSupplierIndex(0);
                    }}
                    onFocus={() => {
                      const sameType = supplierSearchType === "name";
                      if (!sameType) {
                        supplierSkipNextSearch.current = false;
                      }
                      setSupplierSearchType("name");
                      if (sameType && supplierMatches.length > 0) {
                        setSupplierDropdownOpen(true);
                      } else {
                        setSupplierDropdownOpen(false);
                      }
                    }}
                    onBlur={() => {
                      supplierBlurTimeout.current = setTimeout(() => {
                        setSupplierDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen:
                          supplierSearchType === "name" && supplierDropdownOpen,
                        items: supplierMatches,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: selectCustomerCodeName,
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={100}
                    required
                  />
                  {supplierLoading && supplierSearchType === "name" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>
                {supplierSearchType === "name" &&
                  supplierDropdownOpen &&
                  supplierMatches.length > 0 && (
                    <div
                      className="st-dropdown st-dropdown-right"
                      role="listbox"
                      aria-label="Supplier name suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">
                          {supplierMatches.length}
                        </span>
                      </div>
                      {supplierMatches.map((sup, idx) => (
                        <button
                          key={`${sup.custId}-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={
                            supplierName === sup.custName ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeSupplierIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => selectCustomerCodeName(sup)}
                        >
                          <span className="st-dropdown-code">{sup.custId}</span>
                          <span className="st-dropdown-name">
                            {sup.custName}
                          </span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="form-field st-field st-field-full st-autocomplete">
                <label htmlFor="grpo-mobile-no">Mobile No</label>
                <div
                  className={`st-input-wrap${
                    supplierLoading && supplierSearchType === "phone"
                      ? " has-status"
                      : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="grpo-mobile-no"
                    value={phone}
                    disabled={isFindMode}
                    autoComplete="off"
                    onChange={(event) => {
                      setSupplierSearchType("phone");
                      setPhone(event.target.value);
                      setActiveSupplierIndex(0);
                    }}
                    onFocus={() => {
                      const sameType = supplierSearchType === "phone";
                      if (!sameType) {
                        supplierSkipNextSearch.current = false;
                      }
                      setSupplierSearchType("phone");
                      if (sameType && mobileMatches.length > 0) {
                        setSupplierDropdownOpen(true);
                      } else {
                        setSupplierDropdownOpen(false);
                      }
                    }}
                    onBlur={() => {
                      supplierBlurTimeout.current = setTimeout(() => {
                        setSupplierDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen:
                          supplierSearchType === "phone" &&
                          supplierDropdownOpen,
                        items: mobileMatches,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: selectMobileNumber,
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={30}
                    placeholder="Search mobile number"
                  />
                  {supplierLoading && supplierSearchType === "phone" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>
                {supplierSearchType === "phone" &&
                  supplierDropdownOpen &&
                  mobileMatches.length > 0 && (
                    <div
                      className="st-dropdown st-dropdown-right"
                      role="listbox"
                      aria-label="Mobile number suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching mobile numbers</span>
                        <span className="st-dropdown-count">
                          {mobileMatches.length}
                        </span>
                      </div>
                      {mobileMatches.map((sup, idx) => (
                        <button
                          key={`${sup.phoneNo}-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={
                            phone === sup.phoneNo || idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeSupplierIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => selectMobileNumber(sup)}
                        >
                          <span className="st-dropdown-code">
                            {sup.phoneNo}
                          </span>
                          <span className="st-dropdown-name" aria-hidden="true" />
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="form-field st-field st-field-full">
                <div className="grpo-action-btn-row">
                  <Button
                    type="button"
                    variant="primary"
                    className={`st-transport-trigger st-panel-primary-btn ds-remarks-btn${
                      hasSupplierDetails ? " has-values" : ""
                    }`}
                    onClick={() => setSupplierPopupOpen(true)}
                  >
                    <Icon name="users" size={14} />
                    <span>Supplier details</span>
                    {hasSupplierDetails && (
                      <span className="st-trigger-dot" aria-hidden="true" />
                    )}
                    <kbd className="st-kbd">F8</kbd>
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    className="st-serial-btn st-panel-primary-btn ds-serial-btn"
                    onClick={createSerial}
                    disabled={isFindMode}
                  >
                    <Icon name="grid" size={14} />
                    <span>Serial</span>
                    <kbd className="st-kbd">F7</kbd>
                  </Button>
                </div>
              </div>

              <label className="form-field st-field">
                <span>GRN No</span>
                <Input
                  value={grnNumber}
                  disabled={isFindMode}
                  onChange={(event) => setGrnNumber(event.target.value)}
                  maxLength={50}
                  placeholder="Enter GRN No"
                />
              </label>

              <label className="form-field st-field">
                <span>Register Mode</span>
                <Input value="GRPO" readOnly tabIndex={-1} />
              </label>

              <label className="form-field st-field">
                <span>Received Date</span>
                <Input
                  type="date"
                  value={receivedDate}
                  disabled={isFindMode}
                  onChange={(event) => setReceivedDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field st-field">
                <span>Supplier Invoice Date</span>
                <Input
                  type="date"
                  value={supplierInvoiceDate}
                  disabled={isFindMode}
                  onChange={(event) =>
                    setSupplierInvoiceDate(event.target.value)
                  }
                  required
                />
              </label>

              <div className="form-field st-field st-field-full">
                <div className="grpo-copy-btn-row">
                  <Button
                    type="button"
                    variant="secondary"
                    className="st-panel-primary-btn"
                    onClick={() => copyFrom("po")}
                    disabled={isFindMode}
                  >
                    Copy From PO
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="st-panel-primary-btn"
                    onClick={() => copyFrom("return")}
                    disabled={isFindMode}
                  >
                    Copy From GReturn
                  </Button>
                </div>
              </div>

              <div className="form-field st-field st-field-full">
                <div className="grpo-copy-btn-row">
                  <Button
                    type="button"
                    variant="primary"
                    className={`st-transport-trigger st-panel-primary-btn${
                      hasSummaryDetails ? " has-values" : ""
                    }`}
                    onClick={() => setSummaryPopupOpen(true)}
                  >
                    <Icon name="receipt" size={14} />
                    <span>Tax &amp; Summary</span>
                    {hasSummaryDetails && (
                      <span className="st-trigger-dot" aria-hidden="true" />
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    className={`st-transport-trigger st-panel-primary-btn${
                      attachments.length > 0 ? " has-values" : ""
                    }`}
                    onClick={() => setAttachmentsPopupOpen(true)}
                  >
                    <Icon name="clipboard" size={14} />
                    <span>
                      Attachments
                      {attachments.length > 0 ? ` (${attachments.length})` : ""}
                    </span>
                    {attachments.length > 0 && (
                      <span className="st-trigger-dot" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="modal-actions st-modal-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={isFindMode ? resetFormFields : onCancel}
          >
            Cancel <kbd className="st-kbd">F4</kbd>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => window.print()}
          >
            <Icon name="receipt" size={15} /> Print
          </Button>
          <Button type="submit" disabled={saving}>
            <Icon name="check" size={16} />{" "}
            {saving
              ? "Saving..."
              : isFindMode
                ? "Find"
                : "Add GRPO"}{" "}
            <kbd className="st-kbd">{isFindMode ? "F3" : "F5"}</kbd>
          </Button>
        </div>
      </FormTabs>

      {/* SUPPLIER DETAILS POPUP */}
      {supplierPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Supplier Details"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSupplierPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="users" size={19} />
                </div>
                <div>
                  <h4>Supplier Details</h4>
                  <p>
                    {supplierCode || supplierName
                      ? `${supplierCode} ${supplierName}`.trim()
                      : "Address, GST, Mobile No and Ship From warehouse"}
                  </p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Supplier Details popup"
                  onClick={() => setSupplierPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="grpo-supplier-grid">
                <label className="form-field st-field">
                  <span>Mobile No</span>
                  <Input
                    value={phone}
                    disabled={isFindMode}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={30}
                    placeholder="Enter mobile number"
                  />
                </label>

                <label className="form-field st-field">
                  <span>GST No</span>
                  <Input
                    value={gstNumber}
                    disabled={isFindMode}
                    onChange={(event) => setGstNumber(event.target.value)}
                    maxLength={20}
                    placeholder="Enter GST number"
                  />
                </label>

                <label className="form-field st-field">
                  <span>Street</span>
                  <Input
                    value={street}
                    disabled={isFindMode}
                    onChange={(event) => setStreet(event.target.value)}
                    maxLength={100}
                    placeholder="Enter street"
                  />
                </label>

                <label className="form-field st-field">
                  <span>Block</span>
                  <Input
                    value={block}
                    disabled={isFindMode}
                    onChange={(event) => setBlock(event.target.value)}
                    maxLength={100}
                    placeholder="Enter block"
                  />
                </label>

                <label className="form-field st-field">
                  <span>City</span>
                  <Input
                    value={city}
                    disabled={isFindMode}
                    onChange={(event) => setCity(event.target.value)}
                    maxLength={100}
                    placeholder="Enter city"
                  />
                </label>

                <label className="form-field st-field">
                  <span>ZipCode</span>
                  <Input
                    value={zipCode}
                    disabled={isFindMode}
                    onChange={(event) => setZipCode(event.target.value)}
                    maxLength={20}
                    placeholder="Enter ZIP code"
                  />
                </label>

                <label className="form-field st-field st-field-full">
                  <span>Ship From</span>
                  <Select
                    value={shipFrom}
                    disabled={isFindMode || supplierDetailsLoading}
                    onChange={(event) =>
                      void handleShipFromChange(event.target.value)
                    }
                  >
                    <option value="">
                      {supplierDetailsLoading
                        ? "Loading Ship From..."
                        : shipFromOptions.length > 0
                          ? "Select Ship From"
                          : "No Ship From address"}
                    </option>
                    {shipFrom &&
                      !shipFromOptions.includes(shipFrom) && (
                        <option value={shipFrom}>{shipFrom}</option>
                      )}
                    {shipFromOptions.map((address) => (
                      <option key={address} value={address}>
                        {address}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
            </div>

            <div className="st-serial-footer">
             

              <div className="st-serial-actions">
                <Button
                  type="button"
                  onClick={() => setSupplierPopupOpen(false)}
                >
                  <Icon name="check" size={15} />
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ATTACHMENTS POPUP */}
      {attachmentsPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="GRPO Attachments"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAttachmentsPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="clipboard" size={18} />
                </div>
                <div>
                  <h4>Attachments</h4>
                  <p>Browse, upload, or remove GRPO supporting documents</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Attachments popup"
                  onClick={() => setAttachmentsPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="grpo-attach-toolbar">
                <Input
                  value={attachmentPathInput}
                  disabled={isFindMode}
                  placeholder="File path or browse a file..."
                  onChange={(event) =>
                    setAttachmentPathInput(event.target.value)
                  }
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  style={{ display: "none" }}
                  onChange={(event) => handleBrowseFile(event.target.files)}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isFindMode}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isFindMode}
                  onClick={handleUploadAttachment}
                >
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isFindMode || !selectedAttachmentId}
                  onClick={handleDeleteAttachment}
                >
                  Delete
                </Button>
              </div>

              <div className="st-serial-table-box" style={{ minHeight: "180px" }}>
                <table className="st-serial-table">
                  <thead>
                    <tr>
                      <th>File Name</th>
                      <th>File Path</th>
                      <th>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attachments.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="st-serial-empty">
                          No attachments added yet.
                        </td>
                      </tr>
                    ) : (
                      attachments.map((file) => (
                        <tr
                          key={file.id}
                          className={
                            selectedAttachmentId === file.id
                              ? "is-selected"
                              : undefined
                          }
                          onClick={() => setSelectedAttachmentId(file.id)}
                        >
                          <td>{file.fileName}</td>
                          <td title={file.filePath}>{file.filePath}</td>
                          <td>{file.type}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi">
                  <span>Files</span>
                  <strong>{attachments.length}</strong>
                </div>
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  onClick={() => setAttachmentsPopupOpen(false)}
                >
                  <Icon name="check" size={15} />
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FIND GRPO POPUP */}
      {findPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Find GRPO"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setFindPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-find-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="search" size={18} />
                </div>
                <div>
                  <h4>Find GRPO</h4>
                  <p>Select a GRPO record and click OK to open it</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Find GRPO popup"
                  onClick={() => setFindPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-serial-body">
              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>GRPO Documents</span>
                    <span className="st-dropdown-count">
                      {filteredFindResults.length}
                    </span>
                  </div>
                  <div className="st-serial-find-wrap">
                    <div className="st-input-wrap">
                      <span className="st-input-icon" aria-hidden="true">
                        <Icon name="search" size={14} />
                      </span>
                      <Input
                        placeholder="Search DocNum, supplier, GRN..."
                        value={findSearchQuery}
                        onChange={(event) =>
                          setFindSearchQuery(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (filteredFindResults.length === 0) return;
                          const idx = filteredFindResults.findIndex(
                            (r) => r.id === selectedFindId
                          );
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            const next =
                              filteredFindResults[
                                (idx + 1) % filteredFindResults.length
                              ];
                            if (next) setSelectedFindId(next.id);
                          } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            const prev =
                              filteredFindResults[
                                (idx - 1 + filteredFindResults.length) %
                                  filteredFindResults.length
                              ];
                            if (prev) setSelectedFindId(prev.id);
                          } else if (event.key === "Enter" && selectedFindId) {
                            event.preventDefault();
                            confirmFoundGRPO();
                          }
                        }}
                        autoFocus
                      />
                    </div>
                  </div>
                </div>

                <div className="st-serial-table-box">
                  <table className="st-serial-table st-find-table">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Doc No</th>
                        <th>Date</th>
                        <th>Supplier</th>
                        <th>GRN No</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFindResults.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="st-serial-empty">
                            No matching GRPO records found.
                          </td>
                        </tr>
                      ) : (
                        filteredFindResults.map((record) => {
                          const isSelected = selectedFindId === record.id;
                          return (
                            <tr
                              key={record.id}
                              className={isSelected ? "is-selected" : undefined}
                              onClick={() => setSelectedFindId(record.id)}
                              onDoubleClick={() => confirmFoundGRPO(record.id)}
                            >
                              <td>
                                <input
                                  type="radio"
                                  name="findGrpoSelection"
                                  className="st-serial-checkbox"
                                  checked={isSelected}
                                  onChange={() => setSelectedFindId(record.id)}
                                  onClick={(event) => event.stopPropagation()}
                                />
                              </td>
                              <td>
                                <strong>{record.id}</strong>
                              </td>
                              <td>{record.date}</td>
                              <td>{record.party}</td>
                              <td>{record.grpo?.grnNumber || "-"}</td>
                              <td>{formatCurrency(record.amount)}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi">
                  <span>Showing</span>
                  <strong>{filteredFindResults.length}</strong>
                </div>
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFindPopupOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={!selectedFindId}
                  onClick={() => confirmFoundGRPO()}
                >
                  <Icon name="check" size={15} />
                  OK
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VENDOR REF, REMARKS & TAX DETAILS POPUP */}
      {summaryPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Vendor Reference, Remarks and Tax Details"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSummaryPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="receipt" size={18} />
                </div>
                <div>
                  <h4>Vendor Ref, Remarks &amp; Tax Details</h4>
                  <p>
                    Enter vendor reference, remarks, freight, discount, rounding
                    and review totals
                  </p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Tax Details popup"
                  onClick={() => setSummaryPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="grpo-supplier-grid">
                <label className="form-field st-field">
                  <span>Vendor Ref.No</span>
                  <Input
                    value={vendorReference}
                    disabled={isFindMode}
                    onChange={(event) => setVendorReference(event.target.value)}
                    maxLength={100}
                    placeholder="Enter vendor ref no."
                  />
                </label>

                <label className="form-field st-field">
                  <span>Total Before Discount</span>
                  <Input
                    value={formatCurrency(subtotal)}
                    readOnly
                    tabIndex={-1}
                    className="grpo-num-readonly"
                  />
                </label>

                <div className="form-field st-field">
                  <label htmlFor="grpo-freight-input">Freight</label>
                  <div className="grpo-freight-wrap">
                    <Button
                      type="button"
                      variant="primary"
                      className="grpo-freight-more"
                      aria-label="Open Freight details"
                      title="Freight details"
                      disabled={isFindMode}
                      onClick={openFreightPopup}
                    >
                      ...
                    </Button>
                    <Input
                      id="grpo-freight-input"
                      type="number"
                      min="0"
                      step="0.01"
                      className="grpo-num-readonly"
                      value={freight}
                      disabled={isFindMode}
                      onChange={(event) => setFreight(event.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field st-field">
                  <label htmlFor="grpo-discount-pct">Discount</label>
                  <div className="grpo-discount-pair">
                    <Input
                      id="grpo-discount-pct"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      className="grpo-num-readonly"
                      value={discountPercent}
                      disabled={isFindMode}
                      onChange={(event) =>
                        setDiscountPercent(event.target.value)
                      }
                    />
                    <span className="grpo-discount-pct-sign">%</span>
                    <Input
                      value={formatCurrency(discountAmount)}
                      readOnly
                      tabIndex={-1}
                      className="grpo-num-readonly"
                      aria-label="Discount amount"
                    />
                  </div>
                </div>

                <label className="form-field st-field">
                  <span>Rounding</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="grpo-num-readonly"
                    value={rounding}
                    disabled={isFindMode}
                    onChange={(event) => setRounding(event.target.value)}
                  />
                </label>

                <label className="form-field st-field">
                  <span>Tax</span>
                  <Input
                    value={formatCurrency(tax)}
                    readOnly
                    tabIndex={-1}
                    className="grpo-num-readonly"
                  />
                </label>

                <label className="form-field st-field st-field-full">
                  <span>Remarks</span>
                  <Input
                    value={remarks}
                    disabled={isFindMode}
                    onChange={(event) => setRemarks(event.target.value)}
                    maxLength={500}
                    placeholder="Enter remarks..."
                  />
                </label>

                <label className="form-field st-field st-field-full">
                  <span>Total</span>
                  <Input
                    value={formatCurrency(calculatedTotal)}
                    readOnly
                    tabIndex={-1}
                    className="grpo-num-readonly grpo-total-highlight"
                  />
                </label>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi">
                  <span>Before Disc</span>
                  <strong>{formatCurrency(subtotal)}</strong>
                </div>
                <div className="st-serial-kpi">
                  <span>Tax</span>
                  <strong>{formatCurrency(tax)}</strong>
                </div>
                <div className="st-serial-kpi is-allocated">
                  <span>Total</span>
                  <strong>{formatCurrency(calculatedTotal)}</strong>
                </div>
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  onClick={() => setSummaryPopupOpen(false)}
                >
                  <Icon name="check" size={15} />
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FREIGHT DETAILS POPUP */}
      {freightPopupOpen && (
        <div
          className="st-serial-backdrop grpo-nested-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Freight"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setFreightPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog grpo-freight-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="receipt" size={18} />
                </div>
                <div>
                  <h4>Freight</h4>
                  <p>Add freight charges, tax codes, and amounts</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Freight popup"
                  onClick={() => setFreightPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>Freight Lines</span>
                    <span className="st-dropdown-count">
                      {draftFreightRows.length}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className="grpo-freight-add-row"
                    onClick={addFreightDraftRow}
                  >
                    <Icon name="plus" size={13} /> Add Row
                  </Button>
                </div>

                <div className="st-serial-table-box" style={{ minHeight: "200px" }}>
                  <table className="st-serial-table grpo-freight-table">
                    <thead>
                      <tr>
                        <th>Delete</th>
                        <th>FreightName</th>
                        <th>Remarks</th>
                        <th>NetAmount</th>
                        <th>TaxCode</th>
                        <th>TaxCode</th>
                        <th>TaxAmount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftFreightRows.map((row) => {
                        const taxAmt =
                          Math.round(
                            ((parseAmount(row.netAmount) *
                              getTaxRateFromCode(row.taxCode)) /
                              100) *
                              100
                          ) / 100;
                        return (
                          <tr key={row.id}>
                            <td>
                              <button
                                type="button"
                                tabIndex={-1}
                                className="st-remove-btn"
                                aria-label={`Delete freight row ${row.freightName || row.id}`}
                                onClick={() => removeFreightDraftRow(row.id)}
                              >
                                ×
                              </button>
                            </td>
                            <td>
                              <Input
                                className="st-grid-text-input"
                                value={row.freightName}
                                placeholder="e.g. TCS-0.075"
                                onChange={(event) =>
                                  updateFreightDraftRow(
                                    row.id,
                                    "freightName",
                                    event.target.value
                                  )
                                }
                              />
                            </td>
                            <td>
                              <Input
                                className="st-grid-text-input"
                                value={row.remarks}
                                placeholder="Remarks"
                                onChange={(event) =>
                                  updateFreightDraftRow(
                                    row.id,
                                    "remarks",
                                    event.target.value
                                  )
                                }
                              />
                            </td>
                            <td>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                className="st-grid-text-input grpo-grid-num-input"
                                value={row.netAmount}
                                onChange={(event) =>
                                  updateFreightDraftRow(
                                    row.id,
                                    "netAmount",
                                    event.target.value
                                  )
                                }
                              />
                            </td>
                            <td>
                              <Select
                                className="st-grid-select"
                                value={row.taxCode}
                                onChange={(event) =>
                                  updateFreightDraftRow(
                                    row.id,
                                    "taxCode",
                                    event.target.value
                                  )
                                }
                              >
                                {row.taxCode &&
                                  !taxCodeOptions.includes(row.taxCode) && (
                                    <option value={row.taxCode}>
                                      {row.taxCode}
                                    </option>
                                  )}
                                {taxCodeOptions.map((code) => (
                                  <option key={code} value={code}>
                                    {code}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td>{row.taxCode}</td>
                            <td className="grpo-freight-tax-amt">
                              {taxAmt.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi is-allocated">
                  <span>Net Freight</span>
                  <strong>
                    {formatCurrency(
                      draftFreightRows.reduce(
                        (sum, r) => sum + parseAmount(r.netAmount),
                        0
                      )
                    )}
                  </strong>
                </div>
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFreightPopupOpen(false)}
                >
                  CANCEL
                </Button>
                <Button type="button" onClick={confirmFreightPopup}>
                  <Icon name="check" size={15} />
                  ADD
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
