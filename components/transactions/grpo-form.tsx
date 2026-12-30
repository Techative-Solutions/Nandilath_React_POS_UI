"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormTabs } from "@/components/ui/form-tabs";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { API_ROUTES } from "@/constants/api-routes";
import { useToast } from "@/hooks/use-toast";
import {
  handleDropdownKeyNavigation,
  useTransactionShortcuts,
} from "@/hooks/use-transaction-shortcuts";
import { createSerialManagedChecker, getAuthCredentials } from "@/services/api";
import {
  getGoodsReceiptSeries,
  getGoodsReceiptSeries1,
  type GetGoodsReceiptSeriesDetailItem,
  type GetGoodsReceiptSeriesItem,
} from "@/services/goods-receipt";
import {
  calculateGRPOTotals,
  callGRPOFreight,
  createGRPO,
  fillGRPOAPShipFrom,
  fillGRPOFreightTaxCodes,
  fillGRPOShipFromList,
  fillGRPOShiptoAddress,
  fillGRPOTaxCodes,
  fillGRPOWarehouses,
  findGRPOPopup,
  findGRPOResponse,
  formatGRPOApiDateForInput,
  formatGRPOPopupDate,
  getAPFreightDetails,
  getAPFreightTaxTotal,
  getCopyFromFreightTax,
  getGRPOBatchDetails,
  getGRPORowLineTotal,
  getGRPORowTaxRate,
  getGRPOStockItemDetails,
  getGRPOTaxRate,
  getTaxRateFromCode,
  roundToDecimals,
  saveGRPOFreight,
  searchGRPOCustomer,
  searchGRPOStockItems,
  type GRPOAttachmnetDto,
  type GRPOCustomerSearchItem,
  type GRPOFindPopupItem,
  type GRPOLineRequestDto,
  type GRPOResponseType,
  type GRPOShipToAddress,
  type GRPOStockItem,
  type GRPOStockItemDetail,
} from "@/services/grpo";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GRPORow,
  StockTransferSerialAllocation,
  StockTransferSerialNumber,
} from "@/types/pos";

type GRPOFormProps = {
  currentDate: string;
  existingGRPOs: BusinessTransaction[];
  onCancel: () => void;
  onFindGRPO: (grpo: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

type AttachmentItem = {
  id: string;
  fileName: string;
  filePath: string;
  type: string;
  downloadFileName?: string;
  objectUrl?: string;
};

const VALID_ATTACHMENT_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"] as const;

type FreightRow = {
  id: string;
  freightName: string;
  remarks: string;
  netAmount: string;
  taxCode: string;
  taxAmount?: number;
};

type CopyFromSourceKind = "po" | "return";

const defaultFreightRows: FreightRow[] = [
  {
    id: "freight-1",
    freightName: "TCS-0.075",
    remarks: "",
    netAmount: "0.00",
    taxCode: "SG+CG@0",
    taxAmount: 0,
  },
];

function parseAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatExactCurrency(amount: number) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

function createRow(
  lineId: number,
  item: GRPOStockItem,
  detail?: GRPOStockItemDetail,
  defaults?: { warehouse?: string; taxCode?: string }
): GRPORow {
  const taxCode = detail?.taxCode || defaults?.taxCode || "";
  const taxPercent =
    detail && Number.isFinite(detail.tax) && detail.tax >= 0
      ? detail.tax
      : getTaxRateFromCode(taxCode);
  const warehouse = detail?.warehouse || defaults?.warehouse || "";
  const quantity = detail && detail.quantity > 0 ? detail.quantity : 1;

  return {
    lineId,
    itemCode: detail?.product || item.code,
    itemName: detail?.description || item.desc,
    quantity,
    unitCost: detail?.price ?? 0,
    taxCode,
    warehouse,
    taxPercent,
    cashDiscount: detail?.cashDiscount ?? 0,
    discount1: detail?.discount1 ?? 0,
    discount2: detail?.discount2 ?? 0,
    discount3: detail?.discount3 ?? 0,
    discount4: detail?.discount4 ?? 0,
    branchStock: detail?.branchStock ?? 0,
    warehouseStock: detail?.warehouseStock ?? 0,
  };
}

export function GRPOForm({
  currentDate,
  existingGRPOs: _existingGRPOs,
  onCancel,
  onFindGRPO: _onFindGRPO,
  onSave: _onSave,
}: GRPOFormProps) {
  const { notify } = useToast();

  const [screenMode, setScreenMode] = useState<"add" | "find" | "view">("add");
  const [foundDocEntry, setFoundDocEntry] = useState("");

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
  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);

  const [chooseFrom, setChooseFrom] = useState("Item");
  const [itemQuery, setItemQuery] = useState("");
  const [itemSuggestions, setItemSuggestions] = useState<GRPOStockItem[]>([]);
  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const itemDetailsRequestRef = useRef(0);

  const [rows, setRows] = useState<GRPORow[]>([]);
  const [taxCodeOptions, setTaxCodeOptions] = useState<string[]>([]);
  const [freightTaxCodeOptions, setFreightTaxCodeOptions] = useState<string[]>(
    []
  );
  const [warehouseOptions, setWarehouseOptions] = useState<string[]>([]);
  const [vendorReference, setVendorReference] = useState("");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [discountValue, setDiscountValue] = useState("0");
  const [discountSource, setDiscountSource] = useState<"percent" | "value">(
    "percent"
  );
  const [manualRounding, setManualRounding] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [summaryPopupOpen, setSummaryPopupOpen] = useState(false);

  const [freightRows, setFreightRows] =
    useState<FreightRow[]>(defaultFreightRows);
  const [draftFreightRows, setDraftFreightRows] =
    useState<FreightRow[]>(defaultFreightRows);
  const [freightPopupOpen, setFreightPopupOpen] = useState(false);
  const [freightPopupMode, setFreightPopupMode] = useState<"ADD" | "UPDATE">(
    "ADD"
  );
  const [freightLoading, setFreightLoading] = useState(false);
  const [freightSaving, setFreightSaving] = useState(false);
  const [dbFreightTax, setDbFreightTax] = useState<number | null>(null);
  const [copyFromType, setCopyFromType] = useState<string>("");
  const [copyFromSource, setCopyFromSource] = useState<string>("");
  const [copyFromDocEntry, setCopyFromDocEntry] = useState<string>("");
  const freightEditedLocallyRef = useRef(false);
  const freightPopupLoadedDocRef = useRef("");
  const taxRateCacheRef = useRef<Record<string, number>>({});
  const freightTaxRequestRef = useRef<Record<string, number>>({});

  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState("");
  const [attachmentPathInput, setAttachmentPathInput] = useState("");
  const [attachmentsPopupOpen, setAttachmentsPopupOpen] = useState(false);
  const [deleteConfirmAttachment, setDeleteConfirmAttachment] =
    useState<AttachmentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingAttachmentFileRef = useRef<File | null>(null);

  const [searchNumber, setSearchNumber] = useState("");
  const [findPopupOpen, setFindPopupOpen] = useState(false);
  const [findLoading, setFindLoading] = useState(false);
  const [findResponseLoading, setFindResponseLoading] = useState(false);
  const [findResults, setFindResults] = useState<GRPOFindPopupItem[]>([]);
  const [findSearchQuery, setFindSearchQuery] = useState("");
  const [selectedFindDocEntry, setSelectedFindDocEntry] = useState("");

  const [copyPopupOpen, setCopyPopupOpen] = useState(false);
  const [copyPopupKind, setCopyPopupKind] = useState<CopyFromSourceKind>("po");
  const [copyLoadingKind, setCopyLoadingKind] =
    useState<CopyFromSourceKind | null>(null);
  const [copyResults, setCopyResults] = useState<GRPOFindPopupItem[]>([]);
  const [copySearchQuery, setCopySearchQuery] = useState("");
  const [selectedCopyDocEntry, setSelectedCopyDocEntry] = useState("");
  const findResponseRequestRef = useRef(0);

  const [serialPopupOpen, setSerialPopupOpen] = useState(false);
  const [serialItemData, setSerialItemData] = useState<
    GetGoodsReceiptSeriesItem[]
  >([]);
  const [serialNumberData, setSerialNumberData] = useState<
    GetGoodsReceiptSeriesDetailItem[]
  >([]);
  const [selectedSerialItem, setSelectedSerialItem] =
    useState<GetGoodsReceiptSeriesItem | null>(null);
  const [selectedSerialNumbers, setSelectedSerialNumbers] = useState<
    StockTransferSerialNumber[]
  >([]);
  const [serialFind, setSerialFind] = useState("");
  const [serialNumberSearch, setSerialNumberSearch] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState("0");
  const [serialGridLoading, setSerialGridLoading] = useState(false);
  const [serialDetailsLoading, setSerialDetailsLoading] = useState(false);
  const [serialLoadType, setSerialLoadType] = useState("Load");
  const [allocatedSerialItems, setAllocatedSerialItems] = useState<
    StockTransferSerialAllocation[]
  >([]);
  const allocatedSerialItemsRef = useRef<StockTransferSerialAllocation[]>([]);
  const serialRequestId = useRef(0);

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
      const [taxResult, freightTaxResult, whsResult] = await Promise.allSettled([
        fillGRPOTaxCodes(userId),
        fillGRPOFreightTaxCodes(userId),
        fillGRPOWarehouses("GRPO", userId),
      ]);

      if (cancelled) return;

      if (taxResult.status === "fulfilled") {
        setTaxCodeOptions(taxResult.value);
      } else {
        console.error("GRPO FillAPTaxCode error:", taxResult.reason);
      }

      if (freightTaxResult.status === "fulfilled") {
        setFreightTaxCodeOptions(freightTaxResult.value);
      } else {
        console.error("GRPO FillAPFreightTaxCode error:", freightTaxResult.reason);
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

    if (!canSearch || screenMode !== "add") {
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

  useEffect(() => {
    if (screenMode !== "add") {
      setItemSuggestions([]);
      setItemDropdownOpen(false);
      setItemSearchLoading(false);
      return;
    }

    const searchText = itemQuery.trim();
    if (searchText.length <= 1) {
      setItemSuggestions([]);
      setItemDropdownOpen(false);
      setItemSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setItemSearchLoading(true);
        const result = await searchGRPOStockItems(
          searchText,
          chooseFrom,
          controller.signal
        );
        setItemSuggestions(result);
        setActiveItemIndex(0);
        setItemDropdownOpen(result.length > 0);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("GRPO SearchStockItems error:", error);
        setItemSuggestions([]);
        setItemDropdownOpen(false);
        notify(
          error instanceof Error
            ? error.message
            : "Unable to search stock items.",
          "error"
        );
      } finally {
        if (!controller.signal.aborted) {
          setItemSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [itemQuery, chooseFrom, screenMode, notify]);

  const filteredFindResults = useMemo(() => {
    const query = findSearchQuery.trim().toLowerCase();
    if (!query) return findResults;
    return findResults.filter((item) =>
      [
        item.docEntry,
        item.docNum,
        item.docDate,
        item.customerCode,
        item.customerName,
        item.salesEmployee,
        item.docTotal,
        item.seriesName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [findResults, findSearchQuery]);

  const filteredCopyResults = useMemo(() => {
    const query = copySearchQuery.trim().toLowerCase();
    if (!query) return copyResults;
    return copyResults.filter((item) =>
      [
        item.docEntry,
        item.docNum,
        item.docDate,
        item.customerCode,
        item.customerName,
        item.salesEmployee,
        item.docTotal,
        item.seriesName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [copyResults, copySearchQuery]);

  useEffect(() => {
    const freightNet = parseAmount(freight);
    const hasDiscount =
      parseAmount(discountPercent) > 0 || parseAmount(discountValue) > 0;

    if (screenMode !== "add" || (freightNet === 0 && !hasDiscount)) {
      if (freightNet === 0) {
        setDbFreightTax(null);
      }
      return;
    }

    const controller = new AbortController();

    async function syncFreightFromBackend() {
      if (freightEditedLocallyRef.current) {
        return;
      }
      const userId = 1;
      try {
        if (freightNet !== 0) {
          const rowsFromDb = await getAPFreightDetails(userId, controller.signal);
          if (controller.signal.aborted) return;

          if (rowsFromDb.length > 0) {
            const taxSum = rowsFromDb.reduce((sum, r) => sum + r.taxAmount, 0);
            setDbFreightTax(taxSum);
            setFreightRows(
              rowsFromDb.map((r, idx) => ({
                id: `db-freight-${idx + 1}`,
                freightName: r.freightName,
                remarks: r.remarks,
                netAmount: r.netAmount.toFixed(2),
                taxCode: r.taxCode,
              }))
            );
            return;
          }

          if (copyFromType && copyFromDocEntry) {
            const vatSum = await getCopyFromFreightTax(
              {
                regMode: "GRPO",
                copyFromSource,
                docEntry: copyFromDocEntry,
              },
              controller.signal
            );
            if (!controller.signal.aborted && vatSum !== null) {
              setDbFreightTax(vatSum);
            }
            return;
          }
        }

        if (hasDiscount) {
          const txtxt = await getAPFreightTaxTotal(userId, controller.signal);
          if (!controller.signal.aborted && txtxt !== null && txtxt > 0) {
            setDbFreightTax(txtxt);
          }
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("GRPO Freight sync error:", error);
      }
    }

    void syncFreightFromBackend();
    return () => controller.abort();
  }, [
    freight,
    discountPercent,
    discountValue,
    copyFromType,
    copyFromSource,
    copyFromDocEntry,
    screenMode,
  ]);

  const parsedManualRounding =
    manualRounding !== null && manualRounding.trim() !== ""
      ? Number(manualRounding)
      : null;

  const totals = useMemo(
    () =>
      calculateGRPOTotals({
        rows,
        freightAmount: parseAmount(freight),
        freightRows: freightRows.map((row) => ({
          netAmount: parseAmount(row.netAmount),
          taxRate: getTaxRateFromCode(row.taxCode),
        })),
        dbFreightTax,
        discountPercent: parseAmount(discountPercent),
        discountValue: parseAmount(discountValue),
        discountSource,
        manualRounding:
          parsedManualRounding !== null && Number.isFinite(parsedManualRounding)
            ? parsedManualRounding
            : null,
      }),
    [
      rows,
      freight,
      freightRows,
      dbFreightTax,
      discountPercent,
      discountValue,
      discountSource,
      parsedManualRounding,
    ]
  );

  const totalQuantity = totals.totalQuantity;
  const subtotal = totals.totalBeforeDiscount;
  const effectiveDiscountPercent = totals.discountPercent;
  const discountAmount = totals.discountAmount;
  const effectiveRounding = totals.rounding;
  const tax = totals.tax;
  const calculatedTotal = totals.total;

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
      effectiveDiscountPercent > 0 ||
      effectiveRounding !== 0
  );

  function applySupplierAddressDetail(
    detail: GRPOShipToAddress,
    currentCode: string,
    currentName: string,
    currentPhone: string,
    includeGst: boolean
  ) {
    const nextCode = detail.cardCode || currentCode;
    const nextName = detail.cardName || currentName;
    const nextPhone = includeGst
      ? detail.county.trim()
      : detail.county.trim() || currentPhone;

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

  async function handleSelectItem(item: GRPOStockItem) {
    const trimmedSupplierCode = supplierCode.trim();
    if (!trimmedSupplierCode) {
      setItemQuery("");
      setItemSuggestions([]);
      setItemDropdownOpen(false);
      notify("Must Select Supplier Code", "error");
      const supplierInput = document.getElementById("grpo-supplier-code");
      if (supplierInput instanceof HTMLInputElement) {
        supplierInput.focus();
      }
      return;
    }

    if (rows.length >= 50) {
      notify("A GRPO can contain at most 50 item rows.", "warning");
      return;
    }

    setItemDropdownOpen(false);
    setItemSuggestions([]);
    setItemQuery("");

    const requestId = ++itemDetailsRequestRef.current;
    const defaultWhs = warehouseOptions[0] ?? "";
    const branch = defaultWhs
      ? defaultWhs.includes("-")
        ? defaultWhs.split("-")[0]
        : defaultWhs
      : API_ROUTES.userDefaults;

    try {
      setItemDetailsLoading(true);
      const details = await getGRPOStockItemDetails({
        supplierCode: trimmedSupplierCode,
        searchText: item.desc || item.code,
        userId: 1,
        branch,
      });

      if (requestId !== itemDetailsRequestRef.current) {
        return;
      }

      if (!details || details.length === 0) {
        notify("No item details found.", "warning");
        return;
      }

      const detail = details[0];
      const resolvedCode = detail.product || item.code;
      const resolvedWhs = detail.warehouse || defaultWhs;
      const qtyToAdd = detail.quantity > 0 ? detail.quantity : 1;

      setRows((current) => {
        const existingIdx = current.findIndex(
          (row) => row.itemCode === resolvedCode && row.warehouse === resolvedWhs
        );
        if (existingIdx >= 0) {
          return current.map((row, idx) =>
            idx === existingIdx
              ? { ...row, quantity: Number((row.quantity + qtyToAdd).toFixed(2)) }
              : row
          );
        }
        const nextLineId = Math.max(0, ...current.map((row) => row.lineId)) + 1;
        return [
          ...current,
          createRow(nextLineId, item, detail, {
            warehouse: defaultWhs,
            taxCode: taxCodeOptions[0] ?? "",
          }),
        ];
      });
      setManualRounding(null);
    } catch (error) {
      if (requestId === itemDetailsRequestRef.current) {
        console.error("GRPO GetStockItemDetails error:", error);
        notify(
          error instanceof Error
            ? error.message
            : "Unable to load item details.",
          "error"
        );
      }
    } finally {
      if (requestId === itemDetailsRequestRef.current) {
        setItemDetailsLoading(false);
      }
    }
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
    setManualRounding(null);
  }

  async function openCopyFromPopup(kind: CopyFromSourceKind) {
    if (isFindOrViewMode || copyLoadingKind || findResponseLoading) {
      return;
    }

    const mode = kind === "po" ? "PO" : "GoodsReturn";

    if (!supplierCode.trim() && !supplierName.trim() && !phone.trim()) {
      notify(`Please Select Vendor to Find ${mode} Document`, "error");
      const supplierInput = document.getElementById("grpo-supplier-code");
      if (supplierInput instanceof HTMLInputElement) {
        supplierInput.focus();
      }
      return;
    }

    try {
      setCopyPopupKind(kind);
      setCopyLoadingKind(kind);
      const items = await findGRPOPopup({
        docNum: "Null",
        userId: "1",
        custCode: supplierCode,
        custName: supplierName,
        mode,
        mobile: phone,
      });

      setCopyResults(items);
      setCopySearchQuery("");
      setSelectedCopyDocEntry(items[0]?.docEntry ?? "");
      setCopyPopupOpen(true);
    } catch (error) {
      console.error(`GRPO FindPoup (${mode}) error:`, error);
      notify(
        error instanceof Error
          ? error.message
          : `Unable to load ${kind === "po" ? "Purchase Order" : "Goods Return"} list.`,
        "error"
      );
    } finally {
      setCopyLoadingKind(null);
    }
  }

  async function loadGRPOResponseDocument(
    docEntry: string,
    type: GRPOResponseType
  ) {
    const trimmedEntry = docEntry.trim();
    if (!trimmedEntry || findResponseLoading) {
      return;
    }

    const requestId = ++findResponseRequestRef.current;
    const defaultWhs = warehouseOptions[0] ?? "";
    const branch = defaultWhs
      ? defaultWhs.includes("-")
        ? defaultWhs.split("-")[0]
        : defaultWhs
      : API_ROUTES.userDefaults;

    try {
      setFindResponseLoading(true);
      const result = await findGRPOResponse({
        docEntry: trimmedEntry,
        type,
        userId: "1",
        branch,
      });

      if (requestId !== findResponseRequestRef.current) {
        return;
      }

      if (result.status.toLowerCase() !== "success" || !result.header) {
        notify(result.message || "GRPO details not found.", "error");
        return;
      }

      const { header, items } = result;
      const supplierReqId = ++supplierDetailsRequestRef.current;

      supplierSkipNextSearch.current = true;
      supplierSelectedRef.current = Boolean(header.cardCode.trim());

      setSupplierCode(header.cardCode);
      setSupplierName(header.cardName);
      setVendorReference(header.numAtCard);
      setPhone(header.mobile);
      setBlock(header.address1);
      setStreet(header.address2);
      setZipCode(header.zipCode);
      setCity(header.city);
      setGstNumber(header.tinNo);
      setRemarks(header.comments);
      setShipFrom(header.shipToCode);
      setReceivedDate(formatGRPOApiDateForInput(header.docDate, currentDate));
      setSupplierInvoiceDate(
        formatGRPOApiDateForInput(header.dueDate || header.docDate, currentDate)
      );

      const loadedRows: GRPORow[] = items.map((item, index) => {
        const taxCode = item.taxCode || taxCodeOptions[0] || "";
        const parsedTax = Number(item.tax);
        const taxPercent = Number.isFinite(parsedTax)
          ? parsedTax
          : getTaxRateFromCode(taxCode);
        const parsedUnitCost = Number(item.unitPrice || item.price);
        return {
          lineId: Number(item.lineId) || index + 1,
          itemCode: item.itemCode,
          itemName: item.description,
          warehouse: item.warehouse || warehouseOptions[0] || "",
          taxCode,
          taxPercent,
          unitCost: Number.isFinite(parsedUnitCost) ? parsedUnitCost : 0,
          cashDiscount: Number(item.cashDiscount) || 0,
          discount1: Number(item.discount1) || 0,
          discount2: Number(item.discount2) || 0,
          discount3: Number(item.discount3) || 0,
          discount4: Number(item.discount4) || 0,
          quantity: Number(item.quantity) || 0,
          branchStock: Number(item.branchStock) || 0,
          warehouseStock: Number(item.warehouseStock) || 0,
          baseKey: item.baseKey,
          baseLine: item.baseLine,
          baseType: item.baseType,
        };
      });

      setRows(loadedRows);
      allocatedSerialItemsRef.current = [];
      setAllocatedSerialItems([]);
      setSerialPopupOpen(false);
      setSerialItemData([]);
      setSerialNumberData([]);
      setSelectedSerialItem(null);
      setSelectedSerialNumbers([]);

      const headerFreight = parseAmount(header.freight);
      const headerDiscPer = parseAmount(header.discPer);
      const headerDiscSum = parseAmount(header.discSum);
      setFreight(String(headerFreight));
      setDiscountSource("percent");
      setDiscountPercent(String(headerDiscPer));
      setDiscountValue(String(headerDiscSum));
      freightEditedLocallyRef.current = false;

      if (type === "Find") {
        setFoundDocEntry(header.docEntry || trimmedEntry);
        setSearchNumber(header.docNum || "");
        setCopyFromType("");
        setCopyFromSource("");
        setCopyFromDocEntry("");
        setManualRounding(
          header.roundOf.trim() !== "" ? String(parseAmount(header.roundOf)) : null
        );

        const headerTax = parseAmount(header.tax);
        if (headerFreight !== 0 && headerTax > 0) {
          let itemTaxSum = 0;
          for (const row of loadedRows) {
            const baseTax =
              (getGRPORowLineTotal(row) * getGRPORowTaxRate(row)) / 100;
            itemTaxSum += baseTax - (baseTax * headerDiscPer) / 100;
          }
          const inferredFreightTax = roundToDecimals(
            Math.max(0, headerTax - roundToDecimals(itemTaxSum, 2)),
            2
          );
          setDbFreightTax(inferredFreightTax);
        } else {
          setDbFreightTax(null);
        }

        setFindPopupOpen(false);
        setScreenMode("view");
      } else {
        setFoundDocEntry("");
        setSearchNumber("");
        setCopyFromType(type === "PO" ? "PO" : "GR");
        setCopyFromSource(type === "GoodsReturn" ? "Copy" : "");
        setCopyFromDocEntry(header.docEntry || trimmedEntry);
        setManualRounding(null);
        setDbFreightTax(null);
        setCopyPopupOpen(false);
        setScreenMode("add");
      }

      if (header.cardCode.trim()) {
        setSupplierDetailsLoading(true);
        try {
          const shipFromList = await fillGRPOShipFromList(1, header.cardCode);
          if (supplierReqId !== supplierDetailsRequestRef.current) {
            return;
          }
          setShipFromOptions(shipFromList);
          setShipFrom(header.shipToCode);

          if (header.shipToCode.trim()) {
            try {
              const shipDetails = await fillGRPOAPShipFrom(
                header.shipToCode,
                header.cardCode
              );
              if (supplierReqId !== supplierDetailsRequestRef.current) {
                return;
              }
              const detail = shipDetails[0];
              if (detail) {
                supplierSkipNextSearch.current = true;
                setSupplierCode(detail.cardCode || header.cardCode);
                setSupplierName(detail.cardName || header.cardName);
                setPhone(detail.county.trim() || header.mobile);
                setBlock(detail.block || header.address1);
                setStreet(detail.street || header.address2);
                setZipCode(detail.zipCode || header.zipCode);
                setCity(detail.city || header.city);
                setGstNumber(detail.gstinNo || header.tinNo);
              }
            } catch (shipErr) {
              console.warn("GRPO FillAPShipFrom on load:", shipErr);
            }
          }
        } catch (shipListErr) {
          console.warn("GRPO FillAPShipFromList on load:", shipListErr);
          if (supplierReqId === supplierDetailsRequestRef.current) {
            setShipFromOptions([]);
          }
        } finally {
          if (supplierReqId === supplierDetailsRequestRef.current) {
            setSupplierDetailsLoading(false);
          }
        }
      } else {
        setShipFromOptions([]);
      }

      notify(
        type === "Find"
          ? `Loaded GRPO #${header.docNum || trimmedEntry}.`
          : `Copied ${type === "PO" ? "PO" : "Goods Return"} #${header.docNum || trimmedEntry}.`,
        "success"
      );
    } catch (error) {
      if (requestId === findResponseRequestRef.current) {
        console.error(`GRPO FindGRPOResponse (${type}) error:`, error);
        notify(
          error instanceof Error
            ? error.message
            : "Unable to load GRPO details.",
          "error"
        );
      }
    } finally {
      if (requestId === findResponseRequestRef.current) {
        setFindResponseLoading(false);
      }
    }
  }

  function confirmCopyFromDocument(targetDocEntry?: string) {
    const docEntry = (targetDocEntry ?? selectedCopyDocEntry).trim();
    if (!docEntry) {
      notify(
        `Please select a ${copyPopupKind === "po" ? "Purchase Order" : "Goods Return"} row.`,
        "error"
      );
      return;
    }

    const responseType: GRPOResponseType =
      copyPopupKind === "po" ? "PO" : "GoodsReturn";
    void loadGRPOResponseDocument(docEntry, responseType);
  }

  async function openSerialPopup() {
    if (rows.length === 0) {
      notify("Please add at least one item.", "warning");
      return;
    }

    const missingWhsRow = rows.find((row) => !row.warehouse.trim());
    if (missingWhsRow) {
      notify(
        `Please select WhsCode in LineId : ${missingWhsRow.lineId}`,
        "warning"
      );
      return;
    }

    const activeWhs = rows[0]?.warehouse || warehouseOptions[0] || "";
    const gridPayload = rows.map((row, idx) => ({
      LineId: row.lineId || idx + 1,
      BaseEntry: Number(row.baseKey) || 0,
      ItemCode: row.itemCode,
      Quantity: Number(row.quantity) || 0,
      WhsCode: row.warehouse || activeWhs,
      BaseLine:
        row.baseLine !== undefined &&
        row.baseLine !== "" &&
        !Number.isNaN(Number(row.baseLine))
          ? Number(row.baseLine)
          : -1,
    }));

    const baseEntry =
      rows.find((row) => row.baseKey?.trim())?.baseKey?.trim() || "";

    try {
      setSerialGridLoading(true);
      setSerialPopupOpen(false);
      setSerialItemData([]);
      setSerialNumberData([]);
      setSelectedSerialItem(null);
      setSelectedSerialNumbers([]);
      setSerialFind("");
      setSerialNumberSearch("");

      const response = await getGoodsReceiptSeries(
        "",
        supplierCode.trim(),
        activeWhs,
        activeWhs,
        "1",
        baseEntry,
        gridPayload
      );

      const items = Array.isArray(response?.data) ? response.data : [];
      if (items.length === 0) {
        notify(response?.message || "No serial item details found.", "warning");
        return;
      }

      const syncedAllocations = allocatedSerialItemsRef.current.filter((entry) =>
        items.some(
          (item) =>
            item.RowNo === entry.rowNo &&
            item.ItemCode === entry.itemCode &&
            item.WhsCode === entry.whsCode
        )
      );
      allocatedSerialItemsRef.current = syncedAllocations;
      setAllocatedSerialItems(syncedAllocations);

      setSerialItemData(items);
      setSerialPopupOpen(true);

      await handleSelectSerialItem(items[0]);
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load serial item details.",
        "error"
      );
    } finally {
      setSerialGridLoading(false);
    }
  }

  async function handleSelectSerialItem(item: GetGoodsReceiptSeriesItem) {
    const reqId = ++serialRequestId.current;
    setSelectedSerialItem(item);

    const existingAllocation = allocatedSerialItemsRef.current.find(
      (entry) =>
        entry.rowNo === item.RowNo &&
        entry.itemCode === item.ItemCode &&
        entry.whsCode === item.WhsCode
    );
    setRequiredQuantity(
      String(
        existingAllocation
          ? existingAllocation.requiredQuantity
          : item.Quantity || "0"
      )
    );
    setSelectedSerialNumbers(existingAllocation?.serialNumbers ?? []);

    const matchedRow =
      rows.find(
        (row) =>
          row.itemCode === item.ItemCode &&
          String(row.lineId) === String(item.LineNo)
      ) ?? rows.find((row) => row.itemCode === item.ItemCode);

    try {
      setSerialDetailsLoading(true);
      setSerialNumberData([]);

      const result = await getGoodsReceiptSeries1(
        item.ItemCode,
        String(item.LineNo),
        item.WhsCode,
        String(item.BinEntry ?? "0"),
        String(item.BaseLineNo === "-1" ? "" : item.BaseLineNo ?? "0"),
        String(item.DSDocEntry ?? "0"),
        matchedRow?.baseType?.trim() || "67"
      );

      if (reqId !== serialRequestId.current) return;

      if (!result?.status) {
        setSerialNumberData([]);
        setSelectedSerialNumbers([]);
        notify(result?.message || "No serial details found.", "error");
        return;
      }

      const serialItems = Array.isArray(result?.data) ? result.data : [];
      setSerialNumberData(serialItems);

      const storedSerials = existingAllocation?.serialNumbers ?? [];
      setSelectedSerialNumbers(
        storedSerials.filter((stored) =>
          serialItems.some((row) => row.DistNumber === stored.DistNumber)
        )
      );

      if (serialItems.length === 0) {
        notify("No serial numbers found.", "error");
      }
    } catch (error) {
      if (reqId === serialRequestId.current) {
        setSerialNumberData([]);
        setSelectedSerialNumbers([]);
        notify(
          error instanceof Error
            ? error.message
            : "Unable to load serial details.",
          "error"
        );
      }
    } finally {
      if (reqId === serialRequestId.current) {
        setSerialDetailsLoading(false);
      }
    }
  }

  function toggleSerialNumberSelection(serial: GetGoodsReceiptSeriesDetailItem) {
    if (!selectedSerialItem) return;
    const maxQty = Number(requiredQuantity) || 0;

    setSelectedSerialNumbers((prev) => {
      const exists = prev.some((item) => item.DistNumber === serial.DistNumber);
      if (exists) {
        return prev.filter((item) => item.DistNumber !== serial.DistNumber);
      }
      if (maxQty > 0 && prev.length >= maxQty) {
        notify(
          `Maximum ${maxQty} serial number(s) allowed for this line.`,
          "error"
        );
        return prev;
      }
      return [...prev, serial];
    });
  }

  function saveCurrentSerialAllocation() {
    if (!selectedSerialItem) {
      setSerialPopupOpen(false);
      return;
    }

    const updatedEntry: StockTransferSerialAllocation = {
      rowNo: selectedSerialItem.RowNo,
      lineNo: String(selectedSerialItem.LineNo),
      itemCode: selectedSerialItem.ItemCode,
      itemName: selectedSerialItem.ItemName,
      whsCode: selectedSerialItem.WhsCode,
      requiredQuantity: Number(selectedSerialItem.Quantity) || 0,
      allocatedQuantity: selectedSerialNumbers.length,
      manageMethod: selectedSerialItem.ManageMethod ?? 1,
      baseLineNo:
        selectedSerialItem.BaseLineNo || String(selectedSerialItem.LineNo),
      dsDocEntry:
        selectedSerialItem.DSDocEntry || copyFromDocEntry || foundDocEntry || "",
      binEntry: selectedSerialItem.BinEntry,
      serialNumbers: [...selectedSerialNumbers],
    };

    const nextList = allocatedSerialItemsRef.current.filter(
      (entry) =>
        !(
          entry.itemCode === updatedEntry.itemCode &&
          entry.lineNo === updatedEntry.lineNo &&
          entry.whsCode === updatedEntry.whsCode
        )
    );
    if (updatedEntry.serialNumbers.length > 0) {
      nextList.push(updatedEntry);
    }
    allocatedSerialItemsRef.current = nextList;
    setAllocatedSerialItems(nextList);

    setSerialPopupOpen(false);
    notify("Serial allocation updated.", "success");
  }

  function resetFormFields() {
    setScreenMode("add");
    setFoundDocEntry("");
    findResponseRequestRef.current += 1;
    setFindResponseLoading(false);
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
    setReceivedDate(currentDate);
    setSupplierInvoiceDate(currentDate);
    setChooseFrom("Item");
    itemDetailsRequestRef.current += 1;
    setItemQuery("");
    setItemSuggestions([]);
    setItemDropdownOpen(false);
    setItemSearchLoading(false);
    setItemDetailsLoading(false);
    setRows([]);
    setVendorReference("");
    setFreight("0");
    setDiscountPercent("0");
    setDiscountValue("0");
    setDiscountSource("percent");
    setManualRounding(null);
    setRemarks("");
    setSummaryPopupOpen(false);
    setFreightRows(defaultFreightRows);
    setDraftFreightRows(defaultFreightRows);
    setFreightPopupOpen(false);
    setFreightPopupMode("ADD");
    setFreightLoading(false);
    setFreightSaving(false);
    setDbFreightTax(null);
    setCopyFromType("");
    setCopyFromSource("");
    setCopyFromDocEntry("");
    freightEditedLocallyRef.current = false;
    freightPopupLoadedDocRef.current = "";
    setAttachments((prev) => {
      prev.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      });
      return [];
    });
    setSelectedAttachmentId("");
    setAttachmentPathInput("");
    setDeleteConfirmAttachment(null);
    pendingAttachmentFileRef.current = null;
    setSearchNumber("");
    setFindPopupOpen(false);
    setFindLoading(false);
    setFindResults([]);
    setFindSearchQuery("");
    setSelectedFindDocEntry("");
    setCopyPopupOpen(false);
    setCopyLoadingKind(null);
    setCopyResults([]);
    setCopySearchQuery("");
    setSelectedCopyDocEntry("");
    setSupplierPopupOpen(false);
    setAttachmentsPopupOpen(false);
    setSerialPopupOpen(false);
    setSerialItemData([]);
    setSerialNumberData([]);
    setSelectedSerialItem(null);
    setSelectedSerialNumbers([]);
    setSerialFind("");
    setSerialNumberSearch("");
    setRequiredQuantity("0");
    setSerialLoadType("Load");
    allocatedSerialItemsRef.current = [];
    setAllocatedSerialItems([]);
    serialRequestId.current += 1;
  }

  async function openFreightPopup() {
    const trimmedVendorRef = vendorReference.trim();
    if (!trimmedVendorRef) {
      notify("Must Enter Vendor Ref.No", "error");
      const vendorRefInput = document.getElementById("grpo-vendor-ref");
      if (vendorRefInput instanceof HTMLInputElement) {
        vendorRefInput.focus();
      }
      return;
    }

    if (
      freightEditedLocallyRef.current &&
      freightPopupLoadedDocRef.current === trimmedVendorRef
    ) {
      setDraftFreightRows(
        freightRows.length > 0
          ? freightRows.map((row) => ({ ...row }))
          : defaultFreightRows.map((row) => ({ ...row }))
      );
      setFreightPopupOpen(true);
      return;
    }

    try {
      setFreightLoading(true);
      const result = await callGRPOFreight(trimmedVendorRef, 1);

      if (result) {
        setFreightPopupMode(result.mode);
        freightPopupLoadedDocRef.current = trimmedVendorRef;
        if (result.rows.length > 0) {
          setDraftFreightRows(
            result.rows.map((row, idx) => ({
              id: `db-freight-${idx + 1}`,
              freightName: row.freightName,
              remarks: row.remarks,
              netAmount: row.netAmount.toFixed(2),
              taxCode: row.taxCode,
              taxAmount: row.taxAmount,
            }))
          );
        } else {
          setDraftFreightRows(
            freightRows.length > 0
              ? freightRows.map((row) => ({ ...row }))
              : defaultFreightRows.map((row) => ({ ...row }))
          );
        }
      } else {
        setFreightPopupMode("ADD");
        setDraftFreightRows(
          freightRows.length > 0
            ? freightRows.map((row) => ({ ...row }))
            : defaultFreightRows.map((row) => ({ ...row }))
        );
      }

      setFreightPopupOpen(true);
    } catch (error) {
      console.error("GRPO CallFreight error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load Freight details.",
        "error"
      );
    } finally {
      setFreightLoading(false);
    }
  }

  function updateFreightDraftRow(
    id: string,
    field: keyof Omit<FreightRow, "id" | "freightName" | "taxAmount">,
    value: string
  ) {
    let targetTaxCode = "";
    let shouldLookupRate = false;

    setDraftFreightRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        const nextRow = { ...row, [field]: value };
        if (field === "netAmount" || field === "taxCode") {
          const amount = parseAmount(nextRow.netAmount);
          const codeKey = nextRow.taxCode.trim();
          const cachedRate =
            codeKey && Object.prototype.hasOwnProperty.call(taxRateCacheRef.current, codeKey)
              ? taxRateCacheRef.current[codeKey]
              : undefined;
          const rate = cachedRate ?? getTaxRateFromCode(nextRow.taxCode);
          nextRow.taxAmount = Math.round(((amount * rate) / 100) * 100) / 100;

          if (codeKey && cachedRate === undefined && (field === "taxCode" || amount > 0)) {
            targetTaxCode = codeKey;
            shouldLookupRate = true;
          }
        }
        return nextRow;
      })
    );

    if (shouldLookupRate && targetTaxCode) {
      const requestId = (freightTaxRequestRef.current[id] ?? 0) + 1;
      freightTaxRequestRef.current[id] = requestId;

      void getGRPOTaxRate(targetTaxCode)
        .then((rate) => {
          taxRateCacheRef.current[targetTaxCode] = rate;
          if (freightTaxRequestRef.current[id] !== requestId) {
            return;
          }
          setDraftFreightRows((current) =>
            current.map((row) => {
              if (row.id !== id || row.taxCode.trim() !== targetTaxCode) {
                return row;
              }
              const latestAmount = parseAmount(row.netAmount);
              const nextTax = Math.round(((latestAmount * rate) / 100) * 100) / 100;
              return { ...row, taxAmount: nextTax };
            })
          );
        })
        .catch((error) => {
          console.error("GRPO GetTaxRate error:", error);
        });
    }
  }

  async function confirmFreightPopup() {
    const cleaned = draftFreightRows.map((row) => {
      const rate = getTaxRateFromCode(row.taxCode);
      const computedTax =
        Math.round(((parseAmount(row.netAmount) * rate) / 100) * 100) / 100;
      return {
        ...row,
        taxAmount:
          row.taxAmount !== undefined && Number.isFinite(row.taxAmount)
            ? row.taxAmount
            : computedTax,
      };
    });

    const netTotal =
      Math.round(
        cleaned.reduce((sum, row) => sum + parseAmount(row.netAmount), 0) * 100
      ) / 100;
    const taxTotal =
      Math.round(
        cleaned.reduce((sum, row) => sum + (row.taxAmount ?? 0), 0) * 100
      ) / 100;

    const apiRows = cleaned
      .filter((row) => row.freightName.trim().length > 0)
      .map((row) => ({
        freightName: row.freightName.trim(),
        remarks: row.remarks.trim(),
        netAmount: parseAmount(row.netAmount),
        taxCode: row.taxCode.trim(),
        taxAmount: row.taxAmount ?? 0,
      }));

    try {
      setFreightSaving(true);
      const result = await saveGRPOFreight({
        docNum: vendorReference.trim(),
        userId: 1,
        mode: freightPopupMode,
        rows: apiRows,
      });

      if (result) {
        freightEditedLocallyRef.current = false;
        freightPopupLoadedDocRef.current = vendorReference.trim();
        setFreightRows(cleaned);
        setFreight(String(result.totalNetAmount));
        setDbFreightTax(result.totalTaxAmount);
        setFreightPopupMode(result.totalNetAmount > 0 ? "UPDATE" : "ADD");
        setManualRounding(null);
        setFreightPopupOpen(false);
        notify(
          result.message ||
            (freightPopupMode === "UPDATE"
              ? "Freight updated Successfully in SAP"
              : "Freight Completed Successfully in SAP"),
          "success"
        );
      } else {
        freightEditedLocallyRef.current = true;
        freightPopupLoadedDocRef.current = vendorReference.trim();
        setFreightRows(cleaned);
        setFreight(String(netTotal));
        setDbFreightTax(taxTotal);
        setManualRounding(null);
        setFreightPopupOpen(false);
      }
    } catch (error) {
      console.error("GRPO SaveFreight error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to save Freight details.",
        "error"
      );
    } finally {
      setFreightSaving(false);
    }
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

  async function openFindPopup() {
    if (screenMode !== "find" || findLoading) {
      return;
    }

    try {
      setFindLoading(true);
      const items = await findGRPOPopup({
        docNum: searchNumber,
        userId: "1",
        custCode: supplierCode,
        custName: supplierName,
        mode: "GRPO",
        mobile: phone,
      });

      setFindResults(items);
      setFindSearchQuery("");
      setSelectedFindDocEntry(items[0]?.docEntry ?? "");
      setFindPopupOpen(true);
    } catch (error) {
      console.error("GRPO FindPoup error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load GRPO list.",
        "error"
      );
    } finally {
      setFindLoading(false);
    }
  }

  function confirmFoundGRPO(targetDocEntry?: string) {
    const docEntry = (targetDocEntry ?? selectedFindDocEntry).trim();
    if (!docEntry) {
      notify("Please select a GRPO row.", "error");
      return;
    }

    void loadGRPOResponseDocument(docEntry, "Find");
  }

  function handleBrowseFile(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    pendingAttachmentFileRef.current = file;
    setAttachmentPathInput(file.name);
  }

  function handleUploadAttachment() {
    const trimmed = attachmentPathInput.trim();
    if (!trimmed) {
      notify("Please select the document.", "error");
      return;
    }

    const pendingFile = pendingAttachmentFileRef.current;
    if (!pendingFile || pendingFile.name !== trimmed) {
      notify("Selected file does not exist.", "error");
      return;
    }

    const lastDot = trimmed.lastIndexOf(".");
    const sOriginalFileName =
      lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
    const sFileExtension =
      lastDot >= 0 ? trimmed.slice(lastDot).toLowerCase() : "";

    if (
      !VALID_ATTACHMENT_EXTENSIONS.includes(
        sFileExtension as (typeof VALID_ATTACHMENT_EXTENSIONS)[number]
      )
    ) {
      notify(
        "Please select the document for pdf or jpg file format.",
        "error"
      );
      return;
    }

    const iCount = attachments.length;
    let sNewFileName = `GRPO_Doc-${sOriginalFileName}-${iCount}${sFileExtension}`;
    let iFileNo = 1;
    while (
      attachments.some(
        (item) =>
          item.downloadFileName === sNewFileName ||
          item.filePath === sNewFileName
      )
    ) {
      sNewFileName = `GRPO_Doc-${sOriginalFileName}-${iCount}_${iFileNo}${sFileExtension}`;
      iFileNo += 1;
    }

    const sDisplayFileName = `${sOriginalFileName}-${iCount}`;
    const sFileType = sFileExtension.replace(".", "").trim();
    const objectUrl = URL.createObjectURL(pendingFile);

    const newItem: AttachmentItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: sDisplayFileName,
      filePath: sNewFileName,
      downloadFileName: sNewFileName,
      type: sFileType,
      objectUrl,
    };

    setAttachments((prev) => [...prev, newItem]);
    setSelectedAttachmentId(newItem.id);
    setAttachmentPathInput("");
    pendingAttachmentFileRef.current = null;
    notify("Attachment uploaded.", "success");
  }

  function handleDownloadAttachment() {
    const selected = attachments.find(
      (item) => item.id === selectedAttachmentId
    );
    if (!selected) {
      notify("Please select an attachment.", "error");
      return;
    }

    if (!selected.objectUrl) {
      notify(`File not found: ${selected.filePath}`, "error");
      return;
    }

    const link = document.createElement("a");
    link.href = selected.objectUrl;
    link.download = selected.downloadFileName || selected.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleDeleteAttachment() {
    const selected = attachments.find(
      (item) => item.id === selectedAttachmentId
    );
    if (!selected) {
      notify("Please select an attachment.", "error");
      return;
    }
    setDeleteConfirmAttachment(selected);
  }

  function confirmDeleteAttachment() {
    if (!deleteConfirmAttachment) return;
    if (deleteConfirmAttachment.objectUrl) {
      URL.revokeObjectURL(deleteConfirmAttachment.objectUrl);
    }
    const targetId = deleteConfirmAttachment.id;
    setAttachments((prev) => prev.filter((item) => item.id !== targetId));
    if (selectedAttachmentId === targetId) {
      setSelectedAttachmentId("");
    }
    setDeleteConfirmAttachment(null);
    notify("Attachment deleted.", "success");
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (screenMode === "find") {
      await openFindPopup();
      return;
    }
    if (screenMode === "view") {
      notify(
        `GRPO #${searchNumber || foundDocEntry || ""} is in view mode. Click Cancel (F4) or Search (F2) to start a new GRPO.`,
        "warning"
      );
      return;
    }
    if (!supplierCode.trim()) {
      notify("Must Select Supplier Code", "error");
      const supplierInput = document.getElementById("grpo-supplier-code");
      if (supplierInput instanceof HTMLInputElement) {
        supplierInput.focus();
      }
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
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.warehouse.trim()) {
        notify(`Must select WhsCode in LineId : ${row.lineId}`, "error");
        return;
      }
      if (!Number.isFinite(row.quantity) || row.quantity <= 0) {
        notify(`Must give Qty > 0 in LineId : ${row.lineId}`, "error");
        return;
      }
    }
    if (
      rows.some(
        (row) =>
          !row.itemCode.trim() ||
          !row.itemName.trim() ||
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
      effectiveDiscountPercent < 0 ||
      effectiveDiscountPercent > 100 ||
      parseAmount(freight) < 0 ||
      Math.abs(effectiveRounding) > 100_000
    ) {
      notify("Check the freight, discount, rounding, and tax values.", "error");
      return;
    }

    const cleanedRows = rows
      .filter((row) => row.itemCode.trim().length > 0)
      .map((row, index) => ({
        ...row,
        lineId: index + 1,
      }));

    try {
      setSaving(true);
      const { userName, password } = getAuthCredentials();
      const usedAllocationIndices = new Set<number>();

      const matchedLines = cleanedRows.map((row, index) => {
        const lineNumber = index + 1;
        let allocationIndex = allocatedSerialItemsRef.current.findIndex(
          (entry, entryIdx) =>
            !usedAllocationIndices.has(entryIdx) &&
            entry.itemCode === row.itemCode &&
            (entry.rowNo === lineNumber || Number(entry.lineNo) === lineNumber)
        );

        if (allocationIndex === -1) {
          allocationIndex = allocatedSerialItemsRef.current.findIndex(
            (entry, entryIdx) =>
              !usedAllocationIndices.has(entryIdx) &&
              entry.itemCode === row.itemCode
          );
        }

        if (allocationIndex !== -1) {
          usedAllocationIndices.add(allocationIndex);
        }

        return {
          row,
          matchedAllocation:
            allocationIndex !== -1
              ? allocatedSerialItemsRef.current[allocationIndex]
              : undefined,
        };
      });

      const checkSerialManaged = createSerialManagedChecker();

      const goodsReceiptLines: GRPOLineRequestDto[] = await Promise.all(
        matchedLines.map(async ({ row, matchedAllocation }, index) => {
          const [batches, serialManaged] = await Promise.all([
            getGRPOBatchDetails({
              ItemCode: row.itemCode,
              PostingDate: receivedDate || currentDate,
              LineId: String(row.lineId || index + 1),
              Quantity: Number(row.quantity) || 0,
            }).catch(() => []),
            checkSerialManaged(row.itemCode),
          ]);

          const serialNumbers = serialManaged
            ? (matchedAllocation?.serialNumbers ?? []).map((serial) => ({
                InternalSerialNumber: String(serial.DistNumber ?? ""),
                ManufacturerSerialNumber: String(
                  serial.SysNumber || serial.DistNumber || ""
                ),
                Quantity: "1",
              }))
            : [];

          return {
            ItemCode: row.itemCode,
            Quantity: String(row.quantity ?? 0),
            LineID: String(row.lineId || index + 1),
            Price: String(row.unitCost ?? 0),
            CashDiscount: String(row.cashDiscount ?? 0),
            Discount1: String(row.discount1 ?? 0),
            Discount2: String(row.discount2 ?? 0),
            Discount3: String(row.discount3 ?? 0),
            Discount4: String(row.discount4 ?? 0),
            U_Ref_DS: row.baseKey || "",
            TaxCode: row.taxCode || null,
            WarehouseCode: row.warehouse.trim(),
            DSRefLineId: row.baseLine || "0",
            DocEntry: copyFromDocEntry || row.baseKey || "",
            BaseKey: row.baseKey || "",
            BaseType: row.baseType || "",
            BaseLine: row.baseLine || "",
            Tax: String(getGRPORowTaxRate(row)),
            LineTotal: String(roundToDecimals(getGRPORowLineTotal(row), 2)),
            BatchNumbers: batches,
            SerialNumbers: serialNumbers,
          };
        })
      );

      const attachmentPayload: GRPOAttachmnetDto[] = attachments.map((att) => ({
        FileExtension: att.type.replace(/^\./, "").trim(),
        FileName: att.fileName,
        FilePath: att.filePath,
      }));

      const result = await createGRPO({
        DueDate: supplierInvoiceDate || "",
        PostingDate: receivedDate || "",
        DiscountValue: String(discountAmount),
        CardCode: supplierCode.trim(),
        VendorRef: vendorReference.trim(),
        Freight: String(parseAmount(freight)),
        DiscPerc: String(effectiveDiscountPercent),
        Rounding: String(effectiveRounding),
        ShipFrom: shipFrom.trim(),
        Comments: remarks.trim(),
        GRNno: grnNumber.trim(),
        userId: "1",
        userName: userName || "manager",
        password: password || "Gain@916",
        GoodsReceiptLines: goodsReceiptLines,
        Attachment: attachmentPayload,
      });

      if (!result.success) {
        notify(result.message || "Failed to save GRPO.", "error");
        return;
      }

      notify(
        `${result.message || "GRPO saved successfully."}${
          result.docNum ? ` (DocNum: ${result.docNum})` : ""
        }`,
        "success"
      );

      resetFormFields();
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Failed to save GRPO.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredSerialItems = useMemo(() => {
    const query = serialFind.trim().toLowerCase();
    if (!query) return serialItemData;
    return serialItemData.filter((item) =>
      [item.ItemCode, item.ItemName, item.WhsCode].some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(query)
      )
    );
  }, [serialItemData, serialFind]);

  const filteredSerialNumbers = useMemo(() => {
    const query = serialNumberSearch.trim().toLowerCase();
    if (!query) return serialNumberData;
    return serialNumberData.filter((item) =>
      String(item.DistNumber ?? "")
        .toLowerCase()
        .includes(query)
    );
  }, [serialNumberData, serialNumberSearch]);

  useTransactionShortcuts({
    hasOpenModal:
      supplierPopupOpen ||
      summaryPopupOpen ||
      freightPopupOpen ||
      attachmentsPopupOpen ||
      Boolean(deleteConfirmAttachment) ||
      findPopupOpen ||
      copyPopupOpen ||
      serialPopupOpen,
    onEscape: () => {
      if (deleteConfirmAttachment) {
        setDeleteConfirmAttachment(null);
        return;
      }
      if (freightPopupOpen) {
        setFreightPopupOpen(false);
        return;
      }
      setSupplierPopupOpen(false);
      setSummaryPopupOpen(false);
      setAttachmentsPopupOpen(false);
      setFindPopupOpen(false);
      setCopyPopupOpen(false);
      setSerialPopupOpen(false);
    },
    onSearch: enterFindMode,
    onFind: () => {
      if (screenMode === "find") {
        if (!findLoading) void openFindPopup();
      } else {
        enterFindMode();
      }
    },
    onCancel: () => {
      if (isFindOrViewMode) {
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
      if (isFindOrViewMode) return;
      const input = document.getElementById("grpo-item-search");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
      }
    },
    onSerial: () => {
      if (!isFindOrViewMode && !serialGridLoading) {
        void openSerialPopup();
      }
    },
    onRemarks: () => setSupplierPopupOpen(true),
  });

  const isFindMode = screenMode === "find";
  const isViewMode = screenMode === "view";
  const isFindOrViewMode = isFindMode || isViewMode;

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
              className={`st-hero-search-btn${isFindOrViewMode ? " is-active" : ""}`}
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
                    void openFindPopup();
                  }
                }}
              />
              <Button
                type="button"
                variant="primary"
                className="st-hero-search-btn"
                onClick={() => void openFindPopup()}
                disabled={!isFindMode || findLoading}
              >
                <Icon name="search" size={13} />{" "}
                {findLoading ? "Loading..." : "Find"}{" "}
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
                  <strong>{formatExactCurrency(calculatedTotal)}</strong>
                </span>
              </div>
            </div>

            <div className="st-item-toolbar">
              <label className="form-field st-field st-inline-field">
                <span>Choose From</span>
                <Select
                  value={chooseFrom}
                  disabled={isFindOrViewMode}
                  onChange={(event) => {
                    setChooseFrom(event.target.value);
                    setItemQuery("");
                    setItemSuggestions([]);
                    setItemDropdownOpen(false);
                  }}
                >
                  <option value="Item">Item</option>
                  <option value="BarCode">BarCode</option>
                </Select>
              </label>

              <div className="form-field st-field st-inline-field st-autocomplete">
                <label htmlFor="grpo-item-search">
                  Find Item <kbd className="st-kbd">F6</kbd>
                </label>
                <div
                  className={`st-input-wrap${
                    itemSearchLoading || itemDetailsLoading ? " has-status" : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="grpo-item-search"
                    value={itemQuery}
                    disabled={isFindOrViewMode}
                    autoComplete="off"
                    placeholder={
                      chooseFrom === "BarCode"
                        ? "Scan or enter barcode"
                        : "Search item code or name"
                    }
                    onChange={(event) => {
                      setItemQuery(event.target.value);
                      setActiveItemIndex(0);
                    }}
                    onFocus={() =>
                      setItemDropdownOpen(itemSuggestions.length > 0)
                    }
                    onBlur={() =>
                      setTimeout(() => setItemDropdownOpen(false), 150)
                    }
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: itemDropdownOpen,
                        items: itemSuggestions,
                        activeIndex: activeItemIndex,
                        setActiveIndex: setActiveItemIndex,
                        onSelect: (selected) => void handleSelectItem(selected),
                        onClose: () => setItemDropdownOpen(false),
                        onOpen: () => setItemDropdownOpen(true),
                      })
                    }
                  />
                  {(itemSearchLoading || itemDetailsLoading) && (
                    <span className="st-input-status">
                      {itemDetailsLoading ? "Adding..." : "Searching..."}
                    </span>
                  )}
                </div>

                {itemDropdownOpen &&
                  itemSuggestions.length > 0 &&
                  !isFindOrViewMode && (
                  <div
                    className="st-dropdown st-dropdown-wide"
                    role="listbox"
                    aria-label="GRPO item suggestions"
                  >
                    <div className="st-dropdown-header" aria-hidden="true">
                      <span>Matching items (Enter to select)</span>
                      <span className="st-dropdown-count">
                        {itemSuggestions.length}
                      </span>
                    </div>
                    {itemSuggestions.map((item, idx) => (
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
                        onClick={() => void handleSelectItem(item)}
                      >
                        <span className="st-dropdown-code">{item.code}</span>
                        <span className="st-dropdown-name">{item.desc}</span>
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
                            disabled={isFindOrViewMode}
                            onClick={() => {
                              setRows((current) =>
                                current
                                  .filter((item) => item.lineId !== row.lineId)
                                  .map((item, idx) => ({
                                    ...item,
                                    lineId: idx + 1,
                                  }))
                              );
                              allocatedSerialItemsRef.current =
                                allocatedSerialItemsRef.current.filter(
                                  (entry) =>
                                    !(
                                      entry.itemCode === row.itemCode &&
                                      (entry.rowNo === row.lineId ||
                                        entry.lineNo === String(row.lineId))
                                    )
                                );
                              setAllocatedSerialItems(
                                allocatedSerialItemsRef.current
                              );
                              setManualRounding(null);
                            }}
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
                            disabled={isFindOrViewMode}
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
                              setManualRounding(null);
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
                            disabled={isFindOrViewMode}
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
                          <span className="st-stock-pill">
                            {getGRPORowTaxRate(row).toFixed(2)}
                          </span>
                        </td>
                        <td className="grpo-col-cost">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Price for ${row.itemName}`}
                            value={row.unitCost}
                            disabled={isFindOrViewMode}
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
                          {formatExactCurrency(getGRPORowLineTotal(row))}
                        </td>
                        <td className="grpo-col-cash-disc">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`CashDiscount for ${row.itemName}`}
                            value={row.cashDiscount ?? 0}
                            disabled={isFindOrViewMode}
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
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount1 for ${row.itemName}`}
                            value={row.discount1 ?? 0}
                            disabled={isFindOrViewMode}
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
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount2 for ${row.itemName}`}
                            value={row.discount2 ?? 0}
                            disabled={isFindOrViewMode}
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
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount3 for ${row.itemName}`}
                            value={row.discount3 ?? 0}
                            disabled={isFindOrViewMode}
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
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`Discount4 for ${row.itemName}`}
                            value={row.discount4 ?? 0}
                            disabled={isFindOrViewMode}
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
                            disabled={isFindOrViewMode}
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
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            className="st-grid-text-input grpo-grid-num-input"
                            aria-label={`WarehouseStock for ${row.itemName}`}
                            value={row.warehouseStock ?? 0}
                            disabled={isFindOrViewMode}
                            onChange={(event) =>
                              updateRowField(
                                row.lineId,
                                "warehouseStock",
                                Math.max(0, Number(event.target.value) || 0)
                              )
                            }
                          />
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
                    disabled={isFindOrViewMode}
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
                    disabled={isFindOrViewMode}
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
                    disabled={isFindOrViewMode}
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
                    onClick={() => void openSerialPopup()}
                    disabled={isFindOrViewMode || serialGridLoading}
                  >
                    <Icon name="grid" size={14} />
                    <span>{serialGridLoading ? "Loading..." : "Serial"}</span>
                    <kbd className="st-kbd">F7</kbd>
                  </Button>
                </div>
              </div>

              <label className="form-field st-field">
                <span>GRN No</span>
                <Input
                  value={grnNumber}
                  disabled={isFindOrViewMode}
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
                  disabled={isFindOrViewMode}
                  onChange={(event) => setReceivedDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field st-field">
                <span>Supplier Invoice Date</span>
                <Input
                  type="date"
                  value={supplierInvoiceDate}
                  disabled={isFindOrViewMode}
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

              <div className="form-field st-field st-field-full">
                <div className="grpo-copy-btn-row">
                  <Button
                    type="button"
                    variant="secondary"
                    className="st-panel-primary-btn"
                    onClick={() => void openCopyFromPopup("po")}
                    disabled={
                      isFindOrViewMode ||
                      copyLoadingKind !== null ||
                      findResponseLoading
                    }
                  >
                    {copyLoadingKind === "po" ? "Loading..." : "Copy From PO"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="st-panel-primary-btn"
                    onClick={() => void openCopyFromPopup("return")}
                    disabled={
                      isFindOrViewMode ||
                      copyLoadingKind !== null ||
                      findResponseLoading
                    }
                  >
                    {copyLoadingKind === "return"
                      ? "Loading..."
                      : "Copy From GReturn"}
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
            onClick={isFindOrViewMode ? resetFormFields : onCancel}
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
          <Button type="submit" disabled={saving || isViewMode}>
            <Icon name="check" size={16} />{" "}
            {saving
              ? "Saving..."
              : isFindMode
                ? findLoading
                  ? "Loading..."
                  : "Find"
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
                    disabled={isFindOrViewMode}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={30}
                    placeholder="Enter mobile number"
                  />
                </label>

                <label className="form-field st-field">
                  <span>GST No</span>
                  <Input
                    value={gstNumber}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setGstNumber(event.target.value)}
                    maxLength={20}
                    placeholder="Enter GST number"
                  />
                </label>

                <label className="form-field st-field">
                  <span>Street</span>
                  <Input
                    value={street}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setStreet(event.target.value)}
                    maxLength={100}
                    placeholder="Enter street"
                  />
                </label>

                <label className="form-field st-field">
                  <span>Block</span>
                  <Input
                    value={block}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setBlock(event.target.value)}
                    maxLength={100}
                    placeholder="Enter block"
                  />
                </label>

                <label className="form-field st-field">
                  <span>City</span>
                  <Input
                    value={city}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setCity(event.target.value)}
                    maxLength={100}
                    placeholder="Enter city"
                  />
                </label>

                <label className="form-field st-field">
                  <span>ZipCode</span>
                  <Input
                    value={zipCode}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setZipCode(event.target.value)}
                    maxLength={20}
                    placeholder="Enter ZIP code"
                  />
                </label>

                <label className="form-field st-field st-field-full">
                  <span>Ship From</span>
                  <Select
                    value={shipFrom}
                    disabled={isFindOrViewMode || supplierDetailsLoading}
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
                  disabled={isFindOrViewMode}
                  placeholder="Select PDF or Image file (.pdf, .png, .jpg, .jpeg)..."
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setAttachmentPathInput(nextVal);
                    if (
                      pendingAttachmentFileRef.current &&
                      pendingAttachmentFileRef.current.name !== nextVal.trim()
                    ) {
                      pendingAttachmentFileRef.current = null;
                    }
                  }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  style={{ display: "none" }}
                  onChange={(event) => {
                    handleBrowseFile(event.target.files);
                    event.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isFindOrViewMode}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isFindOrViewMode}
                  onClick={handleUploadAttachment}
                >
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDownloadAttachment}
                >
                  Download
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isFindOrViewMode}
                  onClick={handleDeleteAttachment}
                >
                  Delete
                </Button>
              </div>

              <div className="st-serial-table-box" style={{ minHeight: "180px" }}>
                <table className="st-serial-table">
                  <thead>
                    <tr>
                      <th style={{ width: "40%" }}>File Name</th>
                      <th style={{ width: "40%" }}>File Path</th>
                      <th style={{ width: "20%" }}>Type</th>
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

      {/* DELETE ATTACHMENT CONFIRMATION POPUP */}
      {deleteConfirmAttachment && (
        <div
          className="st-serial-backdrop grpo-nested-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-label="Delete Attachment Confirmation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDeleteConfirmAttachment(null);
            }
          }}
        >
          <div
            className="st-serial-dialog st-transport-dialog"
            style={{ maxWidth: "460px" }}
          >
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="clipboard" size={18} />
                </div>
                <div>
                  <h4>Delete Attachment</h4>
                  <p>Confirm removal of the selected file</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close delete confirmation"
                  onClick={() => setDeleteConfirmAttachment(null)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--foreground)",
                }}
              >
                Do you want to delete this attachment?
              </p>
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "12px",
                  color: "var(--muted-dark)",
                }}
              >
                {deleteConfirmAttachment.fileName} (
                {deleteConfirmAttachment.filePath})
              </p>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis" />
              <div className="st-serial-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDeleteConfirmAttachment(null)}
                >
                  No
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={confirmDeleteAttachment}
                >
                  <Icon name="check" size={15} />
                  Yes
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
          <div className="st-serial-dialog st-find-dialog ds-find-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="search" size={18} />
                </div>
                <div>
                  <h4>Find GRPO</h4>
                  <p>
                    Search and select a document, then click OK to load details
                  </p>
                </div>
              </div>

              <div className="st-serial-header-right">
                {selectedFindDocEntry && (
                  <span className="st-serial-active-pill">
                    DocEntry: {selectedFindDocEntry}
                  </span>
                )}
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
                    <span>Documents</span>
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
                        placeholder="Search DocNum, DocEntry, supplier, series..."
                        value={findSearchQuery}
                        onChange={(event) =>
                          setFindSearchQuery(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (filteredFindResults.length === 0) return;
                          const idx = filteredFindResults.findIndex(
                            (r) => r.docEntry === selectedFindDocEntry
                          );
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            const next =
                              filteredFindResults[
                                (idx + 1) % filteredFindResults.length
                              ];
                            if (next) setSelectedFindDocEntry(next.docEntry);
                          } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            const prev =
                              filteredFindResults[
                                (idx - 1 + filteredFindResults.length) %
                                  filteredFindResults.length
                              ];
                            if (prev) setSelectedFindDocEntry(prev.docEntry);
                          } else if (
                            event.key === "Enter" &&
                            selectedFindDocEntry &&
                            !findResponseLoading
                          ) {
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
                  <table className="st-serial-table st-find-table ds-find-table">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Doc Entry</th>
                        <th>Doc Num</th>
                        <th>Doc Date</th>
                        <th>Customer Code</th>
                        <th>Customer Name</th>
                        <th>Sales Employee</th>
                        <th>Doc Total</th>
                        <th>Series</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFindResults.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="st-serial-empty">
                            No GRPO records found.
                          </td>
                        </tr>
                      ) : (
                        filteredFindResults.map((item) => {
                          const isSelected =
                            selectedFindDocEntry === item.docEntry;
                          return (
                            <tr
                              key={`${item.docEntry}-${item.docNum}`}
                              className={isSelected ? "is-selected" : undefined}
                              onClick={() =>
                                setSelectedFindDocEntry(item.docEntry)
                              }
                              onDoubleClick={() =>
                                confirmFoundGRPO(item.docEntry)
                              }
                            >
                              <td>
                                <input
                                  type="radio"
                                  name="findGrpoSelection"
                                  className="st-serial-checkbox"
                                  checked={isSelected}
                                  onChange={() =>
                                    setSelectedFindDocEntry(item.docEntry)
                                  }
                                  onClick={(event) => event.stopPropagation()}
                                />
                              </td>
                              <td>{item.docEntry}</td>
                              <td>
                                <strong>{item.docNum}</strong>
                              </td>
                              <td>{formatGRPOPopupDate(item.docDate)}</td>
                              <td title={item.customerCode}>
                                {item.customerCode || "-"}
                              </td>
                              <td title={item.customerName}>
                                {item.customerName || "-"}
                              </td>
                              <td>{item.salesEmployee || "-"}</td>
                              <td>
                                {item.docTotal
                                  ? formatExactCurrency(
                                      parseAmount(item.docTotal)
                                    )
                                  : "-"}
                              </td>
                              <td>{item.seriesName || "-"}</td>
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
                {selectedFindDocEntry && (
                  <div className="st-serial-kpi is-allocated">
                    <span>Selected DocEntry</span>
                    <strong>{selectedFindDocEntry}</strong>
                  </div>
                )}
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
                  disabled={!selectedFindDocEntry || findResponseLoading}
                  onClick={() => confirmFoundGRPO()}
                >
                  <Icon name="check" size={15} />
                  {findResponseLoading ? "Loading..." : "OK"}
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
                    id="grpo-vendor-ref"
                    value={vendorReference}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setVendorReference(event.target.value)}
                    maxLength={100}
                    placeholder="Enter vendor ref no."
                  />
                </label>

                <label className="form-field st-field">
                  <span>Total Before Discount</span>
                  <Input
                    value={formatExactCurrency(subtotal)}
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
                      disabled={isFindOrViewMode || freightLoading}
                      onClick={() => void openFreightPopup()}
                    >
                      {freightLoading ? "..." : "..."}
                    </Button>
                    <Input
                      id="grpo-freight-input"
                      type="number"
                      min="0"
                      step="0.01"
                      className="grpo-num-readonly"
                      value={freight}
                      disabled={isFindOrViewMode}
                      onChange={(event) => {
                        setFreight(event.target.value);
                        setManualRounding(null);
                      }}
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
                      value={
                        discountSource === "percent"
                          ? discountPercent
                          : String(totals.discountPercent)
                      }
                      disabled={isFindOrViewMode}
                      onChange={(event) => {
                        setDiscountSource("percent");
                        setDiscountPercent(event.target.value);
                        setManualRounding(null);
                      }}
                    />
                    <span className="grpo-discount-pct-sign">%</span>
                    <Input
                      id="grpo-discount-val"
                      type="number"
                      min="0"
                      step="0.01"
                      className="grpo-num-readonly"
                      value={
                        discountSource === "value"
                          ? discountValue
                          : String(totals.discountAmount)
                      }
                      disabled={isFindOrViewMode}
                      onChange={(event) => {
                        setDiscountSource("value");
                        setDiscountValue(event.target.value);
                        setManualRounding(null);
                      }}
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
                    value={
                      manualRounding !== null
                        ? manualRounding
                        : rows.length > 0
                          ? String(totals.autoRounding)
                          : "0"
                    }
                    disabled={isFindOrViewMode}
                    onChange={(event) => setManualRounding(event.target.value)}
                  />
                </label>

                <label className="form-field st-field">
                  <span>Tax</span>
                  <Input
                    value={formatExactCurrency(tax)}
                    readOnly
                    tabIndex={-1}
                    className="grpo-num-readonly"
                  />
                </label>

                <label className="form-field st-field">
                  <span>Remarks</span>
                  <Input
                    value={remarks}
                    disabled={isFindOrViewMode}
                    onChange={(event) => setRemarks(event.target.value)}
                    maxLength={500}
                    placeholder="Enter remarks..."
                  />
                </label>

                <label className="form-field st-field">
                  <span>Total</span>
                  <Input
                    value={formatExactCurrency(calculatedTotal)}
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
                  <strong>{formatExactCurrency(subtotal)}</strong>
                </div>
                <div className="st-serial-kpi">
                  <span>Tax</span>
                  <strong>{formatExactCurrency(tax)}</strong>
                </div>
                <div className="st-serial-kpi is-allocated">
                  <span>Total</span>
                  <strong>{formatExactCurrency(calculatedTotal)}</strong>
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
                </div>

                <div className="st-serial-table-box" style={{ minHeight: "200px" }}>
                  <table className="st-serial-table grpo-freight-table">
                    <thead>
                      <tr>
                        <th>FreightName</th>
                        <th>Remarks</th>
                        <th>NetAmount</th>
                        <th>TaxCode</th>
                        <th>TaxCode</th>
                        <th>TaxAmount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftFreightRows.map((row, idx) => {
                        const activeFreightTaxOptions =
                          freightTaxCodeOptions.length > 0
                            ? freightTaxCodeOptions
                            : taxCodeOptions;
                        const rate = getTaxRateFromCode(row.taxCode);
                        const taxAmt =
                          row.taxAmount !== undefined &&
                          Number.isFinite(row.taxAmount)
                            ? row.taxAmount
                            : Math.round(
                                ((parseAmount(row.netAmount) * rate) / 100) *
                                  100
                              ) / 100;
                        return (
                          <tr key={row.id}>
                            <td>{row.freightName}</td>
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
                                autoFocus={idx === 0}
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
                                  !activeFreightTaxOptions.includes(
                                    row.taxCode
                                  ) && (
                                    <option value={row.taxCode}>
                                      {row.taxCode}
                                    </option>
                                  )}
                                {activeFreightTaxOptions.map((code) => (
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
                    {formatExactCurrency(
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
                  disabled={freightSaving}
                  onClick={() => setFreightPopupOpen(false)}
                >
                  CANCEL
                </Button>
                <Button
                  type="button"
                  disabled={freightSaving}
                  onClick={() => void confirmFreightPopup()}
                >
                  <Icon name="check" size={15} />
                  {freightSaving ? "Saving..." : freightPopupMode}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COPY FROM PO / COPY FROM GRETURN POPUP */}
      {copyPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            copyPopupKind === "po" ? "Copy From PO" : "Copy From GReturn"
          }
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setCopyPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-find-dialog ds-find-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="clipboard" size={18} />
                </div>
                <div>
                  <h4>
                    {copyPopupKind === "po"
                      ? "Copy From Purchase Order"
                      : "Copy From Goods Return"}
                  </h4>
                  <p>
                    Search and select a document, then click OK to load details
                  </p>
                </div>
              </div>

              <div className="st-serial-header-right">
                {selectedCopyDocEntry && (
                  <span className="st-serial-active-pill">
                    DocEntry: {selectedCopyDocEntry}
                  </span>
                )}
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Copy From popup"
                  onClick={() => setCopyPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-serial-body">
              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>
                      {copyPopupKind === "po"
                        ? "Purchase Orders (Mode: PO)"
                        : "Goods Returns (Mode: GoodsReturn)"}
                    </span>
                    <span className="st-dropdown-count">
                      {filteredCopyResults.length}
                    </span>
                  </div>
                  <div className="st-serial-find-wrap">
                    <div className="st-input-wrap">
                      <span className="st-input-icon" aria-hidden="true">
                        <Icon name="search" size={14} />
                      </span>
                      <Input
                        placeholder="Search DocNum, DocEntry, supplier, series..."
                        value={copySearchQuery}
                        onChange={(event) =>
                          setCopySearchQuery(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (filteredCopyResults.length === 0) return;
                          const idx = filteredCopyResults.findIndex(
                            (r) => r.docEntry === selectedCopyDocEntry
                          );
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            const next =
                              filteredCopyResults[
                                (idx + 1) % filteredCopyResults.length
                              ];
                            if (next) setSelectedCopyDocEntry(next.docEntry);
                          } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            const prev =
                              filteredCopyResults[
                                (idx - 1 + filteredCopyResults.length) %
                                  filteredCopyResults.length
                              ];
                            if (prev) setSelectedCopyDocEntry(prev.docEntry);
                          } else if (
                            event.key === "Enter" &&
                            selectedCopyDocEntry &&
                            !findResponseLoading
                          ) {
                            event.preventDefault();
                            confirmCopyFromDocument();
                          }
                        }}
                        autoFocus
                      />
                    </div>
                  </div>
                </div>

                <div className="st-serial-table-box">
                  <table className="st-serial-table st-find-table ds-find-table">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Doc Entry</th>
                        <th>Doc Num</th>
                        <th>Doc Date</th>
                        <th>Customer Code</th>
                        <th>Customer Name</th>
                        <th>Sales Employee</th>
                        <th>Doc Total</th>
                        <th>Series</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCopyResults.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="st-serial-empty">
                            No{" "}
                            {copyPopupKind === "po"
                              ? "Purchase Order"
                              : "Goods Return"}{" "}
                            records found.
                          </td>
                        </tr>
                      ) : (
                        filteredCopyResults.map((item) => {
                          const isSelected =
                            selectedCopyDocEntry === item.docEntry;
                          return (
                            <tr
                              key={`${item.docEntry}-${item.docNum}`}
                              className={isSelected ? "is-selected" : undefined}
                              onClick={() =>
                                setSelectedCopyDocEntry(item.docEntry)
                              }
                              onDoubleClick={() =>
                                confirmCopyFromDocument(item.docEntry)
                              }
                            >
                              <td>
                                <input
                                  type="radio"
                                  name="copyFromDocSelection"
                                  className="st-serial-checkbox"
                                  checked={isSelected}
                                  onChange={() =>
                                    setSelectedCopyDocEntry(item.docEntry)
                                  }
                                  onClick={(event) => event.stopPropagation()}
                                />
                              </td>
                              <td>{item.docEntry}</td>
                              <td>
                                <strong>{item.docNum}</strong>
                              </td>
                              <td>{formatGRPOPopupDate(item.docDate)}</td>
                              <td title={item.customerCode}>
                                {item.customerCode || "-"}
                              </td>
                              <td title={item.customerName}>
                                {item.customerName || "-"}
                              </td>
                              <td>{item.salesEmployee || "-"}</td>
                              <td>
                                {item.docTotal
                                  ? formatExactCurrency(
                                      parseAmount(item.docTotal)
                                    )
                                  : "-"}
                              </td>
                              <td>{item.seriesName || "-"}</td>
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
                  <strong>{filteredCopyResults.length}</strong>
                </div>
                {selectedCopyDocEntry && (
                  <div className="st-serial-kpi is-allocated">
                    <span>Selected DocEntry</span>
                    <strong>{selectedCopyDocEntry}</strong>
                  </div>
                )}
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCopyPopupOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={!selectedCopyDocEntry || findResponseLoading}
                  onClick={() => confirmCopyFromDocument()}
                >
                  <Icon name="check" size={15} />
                  {findResponseLoading ? "Loading..." : "OK"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SERIAL NO ALLOCATION POPUP */}
      {serialPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Serial No Allocation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSerialPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="grid" size={18} />
                </div>
                <div>
                  <h4>Serial No Allocation</h4>
                  <p>Select serial numbers for GRPO items</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                {selectedSerialItem && (
                  <span className="st-serial-active-pill">
                    {selectedSerialItem.ItemCode} · {selectedSerialItem.WhsCode}
                  </span>
                )}
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Serial No Allocation popup"
                  onClick={() => setSerialPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-serial-body">
              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>Items</span>
                    <span className="st-dropdown-count">
                      {filteredSerialItems.length}
                    </span>
                  </div>
                  <div className="st-serial-find-wrap">
                    <div className="st-input-wrap">
                      <span className="st-input-icon" aria-hidden="true">
                        <Icon name="search" size={14} />
                      </span>
                      <Input
                        value={serialFind}
                        placeholder="Filter item code or name"
                        onChange={(event) => setSerialFind(event.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="st-serial-table-box">
                  <table className="st-serial-table st-serial-table-items">
                    <thead>
                      <tr>
                        <th>Item Code</th>
                        <th>Description</th>
                        <th>Warehouse</th>
                        <th>Qty</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serialGridLoading ? (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            Loading items...
                          </td>
                        </tr>
                      ) : filteredSerialItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            No items found.
                          </td>
                        </tr>
                      ) : (
                        filteredSerialItems.map((item) => {
                          const isSelected =
                            selectedSerialItem?.ItemCode === item.ItemCode &&
                            selectedSerialItem?.LineNo === item.LineNo;
                          const allocCount =
                            allocatedSerialItems.find(
                              (entry) =>
                                entry.itemCode === item.ItemCode &&
                                entry.lineNo === String(item.LineNo)
                            )?.serialNumbers.length ?? 0;
                          return (
                            <tr
                              key={`${item.ItemCode}-${item.LineNo}`}
                              className={isSelected ? "is-selected" : undefined}
                              onClick={() => void handleSelectSerialItem(item)}
                            >
                              <td>{item.ItemCode}</td>
                              <td title={item.ItemName}>{item.ItemName}</td>
                              <td>{item.WhsCode}</td>
                              <td>{item.Quantity}</td>
                              <td>
                                <span
                                  className={`st-serial-status-pill${
                                    allocCount > 0 ? " is-done" : ""
                                  }`}
                                >
                                  {allocCount}/{item.Quantity}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="st-serial-filterbar">
                <Select
                  value={serialLoadType}
                  onChange={(event) => setSerialLoadType(event.target.value)}
                >
                  <option value="Load">Load</option>
                  <option value="Available">Available</option>
                </Select>

                <div className="st-input-wrap">
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    value={serialNumberSearch}
                    placeholder="Filter serial number"
                    onChange={(event) =>
                      setSerialNumberSearch(event.target.value)
                    }
                  />
                </div>

                <span className="st-serial-req-label">Required Qty</span>
                <Input
                  className="st-serial-req-input"
                  value={requiredQuantity}
                  readOnly
                />
              </div>

              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>Available Serial Numbers</span>
                    <span className="st-dropdown-count">
                      {selectedSerialItem ? filteredSerialNumbers.length : 0}
                    </span>
                  </div>
                  <div className="st-serial-pane-actions">
                    {serialDetailsLoading && (
                      <span className="st-step-badge">
                        Loading serial numbers...
                      </span>
                    )}
                    <button
                      type="button"
                      className="st-serial-clear-btn"
                      disabled={
                        !selectedSerialItem ||
                        selectedSerialNumbers.length === 0
                      }
                      onClick={() => setSelectedSerialNumbers([])}
                    >
                      <Icon name="close" size={12} />
                      Unselect All
                    </button>
                  </div>
                </div>

                <div className="st-serial-table-box">
                  <table className="st-serial-table st-serial-table-numbers">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Serial No</th>
                        <th>Quantity</th>
                        <th>Warehouse</th>
                        <th>Aging Days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!selectedSerialItem ? (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            Select an item from the first grid.
                          </td>
                        </tr>
                      ) : serialDetailsLoading ? (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            Loading serial numbers...
                          </td>
                        </tr>
                      ) : filteredSerialNumbers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            No serial numbers available.
                          </td>
                        </tr>
                      ) : (
                        filteredSerialNumbers.map((serial) => {
                          const checked = selectedSerialNumbers.some(
                            (entry) => entry.DistNumber === serial.DistNumber
                          );
                          const agingDays = serial.InDate
                            ? Math.max(
                                0,
                                Math.floor(
                                  (Date.now() -
                                    new Date(serial.InDate).getTime()) /
                                    (1000 * 60 * 60 * 24)
                                )
                              )
                            : "";
                          return (
                            <tr
                              key={`${serial.SysNumber}-${serial.DistNumber}`}
                              className={checked ? "is-selected" : undefined}
                              onClick={() => toggleSerialNumberSelection(serial)}
                            >
                              <td>
                                <input
                                  type="checkbox"
                                  className="st-serial-checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleSerialNumberSelection(serial)
                                  }
                                  onClick={(event) => event.stopPropagation()}
                                />
                              </td>
                              <td>{serial.DistNumber}</td>
                              <td>{serial.Quantity}</td>
                              <td>{serial.WhsCode || "-"}</td>
                              <td>{agingDays !== "" ? `${agingDays}d` : "-"}</td>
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
                <div className="st-serial-kpi is-allocated">
                  <span>Selected</span>
                  <strong>{selectedSerialNumbers.length}</strong>
                </div>
                <div className="st-serial-kpi">
                  <span>Required</span>
                  <strong>{requiredQuantity}</strong>
                </div>
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSerialPopupOpen(false)}
                >
                  CLOSE
                </Button>
                <Button
                  type="button"
                  disabled={serialDetailsLoading}
                  onClick={saveCurrentSerialAllocation}
                >
                  <Icon name="check" size={15} />
                  UPDATE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
