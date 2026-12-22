"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { FormTabs } from "@/components/ui/form-tabs";
import { Icon } from "@/components/ui/icon";
import { API_ROUTES } from "@/constants/api-routes";
import { useToast } from "@/hooks/use-toast";
import {
  handleDropdownKeyNavigation,
  useTransactionShortcuts,
} from "@/hooks/use-transaction-shortcuts";
import { createSerialManagedChecker, getAuthCredentials } from "@/services/api";
import {
  formatApiDateForInput,
  fillGoodsReceiptItemDetails,
  fillGoodsReceiptWarehouse,
  findGoodsReceiptPopup,
  getFindGoodsReceiptResponse,
  getGoodsReceiptBatchDetails,
  getGoodsReceiptSeries,
  getGoodsReceiptSeries1,
  saveGoodsReceipt,
  searchGoodsReceiptItem,
  searchGoodsReceiptSupplierByCode,
  searchGoodsReceiptSupplierByName,
  type GetGoodsReceiptSeriesDetailItem,
  type GetGoodsReceiptSeriesItem,
  type GoodsReceiptFindPopupItem,
  type GoodsReceiptItem,
  type GoodsReceiptLinePayload,
  type GoodsReceiptSupplier,
  type GoodsReceiptWarehouse,
} from "@/services/goods-receipt";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GoodsReceiptRow,
  StockTransferSerialAllocation,
  StockTransferSerialNumber,
} from "@/types/pos";

type GoodsReceiptGridRow = GoodsReceiptRow & {
  priceInput: string;
  quantityInput: string;
  branchStockInput: string;
};

type GoodsReceiptFormProps = {
  currentDate: string;
  existingReceipts: BusinessTransaction[];
  onCancel: () => void;
  onFindReceipt: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

function formatTotalAmount(value: number): string {
  if (!Number.isFinite(value)) {
    return "0.00";
  }
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function toGridRow(row: GoodsReceiptRow): GoodsReceiptGridRow {
  const safePrice = Number.isFinite(row.unitCost) ? row.unitCost : 0;
  const safeQty = Number.isFinite(row.quantity) ? row.quantity : 0;
  const safeBranchStock = row.branchStock ?? "0";
  return {
    ...row,
    unitCost: safePrice,
    quantity: safeQty,
    inStock: Number.isFinite(row.inStock ?? 0) ? (row.inStock ?? 0) : 0,
    branchStock: safeBranchStock,
    priceInput: String(safePrice),
    quantityInput: String(safeQty),
    branchStockInput: String(safeBranchStock),
  };
}

export function GoodsReceiptForm({
  currentDate,
  existingReceipts: _existingReceipts,
  onCancel,
  onFindReceipt: _onFindReceipt,
  onSave: _onSave,
}: GoodsReceiptFormProps) {
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);

  const [screenMode, setScreenMode] = useState<"add" | "find" | "view">("add");
  const [foundDocEntry, setFoundDocEntry] = useState("");
  const [foundSeriesName, setFoundSeriesName] = useState("");

  const [supplierCode, setSupplierCode] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [supplierSuggestions, setSupplierSuggestions] = useState<
    GoodsReceiptSupplier[]
  >([]);
  const [supplierDropdownOpen, setSupplierDropdownOpen] = useState(false);
  const [activeSupplierIndex, setActiveSupplierIndex] = useState(0);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [supplierSearchType, setSupplierSearchType] = useState<"name" | "code">(
    "name"
  );

  const [grNumber, setGrNumber] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [remarks, setRemarks] = useState("");
  const [reference, setReference] = useState("");

  const [warehouses, setWarehouses] = useState<GoodsReceiptWarehouse[]>([]);
  const [searchWarehouse, setSearchWarehouse] = useState("");

  const [itemType, setItemType] = useState("Item");
  const [itemCode, setItemCode] = useState("");
  const [itemQuery, setItemQuery] = useState("");
  const [itemSuggestions, setItemSuggestions] = useState<GoodsReceiptItem[]>([]);
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);

  const [rows, setRows] = useState<GoodsReceiptGridRow[]>([]);

  const [findPopupOpen, setFindPopupOpen] = useState(false);
  const [findLoading, setFindLoading] = useState(false);
  const [findResponseLoading, setFindResponseLoading] = useState(false);
  const [findResults, setFindResults] = useState<GoodsReceiptFindPopupItem[]>(
    []
  );
  const [findSearchQuery, setFindSearchQuery] = useState("");
  const [selectedFindDocEntry, setSelectedFindDocEntry] = useState("");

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
  const needsResetOnRevealRef = useRef(false);

  const supplierSkipNextSearch = useRef(false);
  const supplierBlurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemSkipNextSearch = useRef(false);
  const itemBlurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const userId = "1";
  const isFindMode = screenMode === "find";
  const isViewMode = screenMode === "view";
  const isFindOrViewMode = isFindMode || isViewMode;
  const areFieldsDisabled = isFindMode || isViewMode;

  useEffect(() => {
    let active = true;

    async function loadWarehouses() {
      try {
        const list = await fillGoodsReceiptWarehouse(userId);
        if (!active) return;
        setWarehouses(list);
        if (list.length > 0) {
          setSearchWarehouse((prev) => prev || list[0].whsCode);
        } else {
          setSearchWarehouse("");
        }
      } catch (error) {
        if (!active) return;
        setWarehouses([]);
        setSearchWarehouse("");
        notify(
          error instanceof Error
            ? error.message
            : "Failed to load Goods Receipt warehouses.",
          "error"
        );
      }
    }

    loadWarehouses();
    return () => {
      active = false;
    };
  }, [notify]);

  function resetFormFields() {
    setScreenMode("add");
    setFoundDocEntry("");
    setFoundSeriesName("");
    setFindPopupOpen(false);
    setFindLoading(false);
    setFindResponseLoading(false);
    setFindResults([]);
    setFindSearchQuery("");
    setSelectedFindDocEntry("");
    setSupplierCode("");
    setSupplierName("");
    setSupplierSuggestions([]);
    setSupplierDropdownOpen(false);
    setSupplierSearchType("name");
    setGrNumber("");
    setSearchNumber("");
    setPostingDate(currentDate);
    setDocumentDate(currentDate);
    setRemarks("");
    setReference("");
    setSearchWarehouse(warehouses[0]?.whsCode ?? "");
    setItemType("Item");
    setItemCode("");
    setItemQuery("");
    setItemSuggestions([]);
    setItemDropdownOpen(false);
    setRows([]);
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
    setSaving(false);
  }

  useEffect(() => {
    if (needsResetOnRevealRef.current) {
      needsResetOnRevealRef.current = false;
      resetFormFields();
    }
    return () => {
      needsResetOnRevealRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const query =
      supplierSearchType === "name"
        ? supplierName.trim()
        : supplierCode.trim();

    if (supplierSkipNextSearch.current) {
      supplierSkipNextSearch.current = false;
      return;
    }

    if (query.length < 2 || areFieldsDisabled) {
      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSupplierLoading(true);
        const list =
          supplierSearchType === "name"
            ? await searchGoodsReceiptSupplierByName("", query)
            : await searchGoodsReceiptSupplierByCode(query, "");
        setSupplierSuggestions(list);
        setActiveSupplierIndex(0);
        setSupplierDropdownOpen(list.length > 0);
      } catch (error) {
        console.error(error);
        setSupplierSuggestions([]);
      } finally {
        setSupplierLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [supplierName, supplierCode, supplierSearchType, areFieldsDisabled]);

  useEffect(() => {
    const trimmed = itemQuery.trim();
    if (itemSkipNextSearch.current) {
      itemSkipNextSearch.current = false;
      return;
    }

    if (trimmed.length < 2 || areFieldsDisabled) {
      setItemSuggestions([]);
      setItemDropdownOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setItemSearchLoading(true);
        const list = await searchGoodsReceiptItem(trimmed, itemType);
        setItemSuggestions(list);
        setActiveItemIndex(0);
        setItemDropdownOpen(list.length > 0);
      } catch (error) {
        console.error(error);
        setItemSuggestions([]);
      } finally {
        setItemSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [itemQuery, itemType, areFieldsDisabled]);

  function handleSelectSupplier(item: GoodsReceiptSupplier) {
    supplierSkipNextSearch.current = true;
    setSupplierCode(item.supplierCode);
    setSupplierName(item.supplierName);
    setSupplierDropdownOpen(false);
    setSupplierSuggestions([]);
  }

  async function handleSelectItem(item: GoodsReceiptItem) {
    itemSkipNextSearch.current = true;
    setItemCode(item.code);
    setItemQuery(item.desc);
    setItemDropdownOpen(false);
    setItemSuggestions([]);

    const defaultWhs = searchWarehouse || warehouses[0]?.whsCode || "";
    const branchCode = defaultWhs
      ? defaultWhs.includes("-")
        ? defaultWhs.split("-")[0]
        : defaultWhs
      : API_ROUTES.userDefaults;

    try {
      setItemDetailsLoading(true);
      const details = await fillGoodsReceiptItemDetails(
        item.code,
        userId,
        branchCode
      );

      if (!details || details.length === 0) {
        notify("Item details not found.", "error");
        return;
      }

      const detail = details[0];
      const nextWhs = detail.WhsCode || defaultWhs;

      setRows((prev) => {
        const existingIndex = prev.findIndex(
          (row) => row.itemCode === detail.Product && row.warehouse === nextWhs
        );
        if (existingIndex >= 0) {
          return prev.map((row, idx) => {
            if (idx !== existingIndex) return row;
            const nextQty = Number((row.quantity + (detail.Quantity || 1)).toFixed(4));
            return {
              ...row,
              quantity: nextQty,
              quantityInput: String(nextQty),
            };
          });
        }

        const nextLineId = prev.length + 1;
        return [
          ...prev,
          toGridRow({
            lineId: nextLineId,
            itemCode: detail.Product || item.code,
            itemName: detail.Description || item.desc,
            warehouse: nextWhs,
            inStock: detail.InStock ?? 0,
            unitCost: detail.Price ?? 0,
            quantity: detail.Quantity > 0 ? detail.Quantity : 1,
            branchStock: detail.BranchStock || "0",
            baseKey: detail.BaseKey || "",
            baseLine: detail.BaseLine || "",
          }),
        ];
      });

      setItemCode("");
      setItemQuery("");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Failed to load item details.",
        "error"
      );
    } finally {
      setItemDetailsLoading(false);
    }
  }

  function updateRowField(
    index: number,
    field: "warehouse" | "price" | "quantity" | "branchStock",
    rawValue: string
  ) {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === "warehouse") {
          return { ...row, warehouse: rawValue };
        }
        if (field === "price") {
          const parsed = Number(rawValue);
          return {
            ...row,
            priceInput: rawValue,
            unitCost: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
          };
        }
        if (field === "quantity") {
          const parsed = Number(rawValue);
          return {
            ...row,
            quantityInput: rawValue,
            quantity: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
          };
        }
        return {
          ...row,
          branchStockInput: rawValue,
          branchStock: rawValue,
        };
      })
    );
  }

  function removeRow(index: number) {
    setRows((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((row, idx) => ({ ...row, lineId: idx + 1 }))
    );
  }

  const totalQuantity = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0),
    [rows]
  );

  const totalAmount = useMemo(
    () =>
      rows.reduce(
        (sum, row) =>
          sum + (Number(row.unitCost) || 0) * (Number(row.quantity) || 0),
        0
      ),
    [rows]
  );

  async function handleFindPopup(queryOverride?: string) {
    if (screenMode !== "find") {
      return;
    }

    try {
      setFindLoading(true);
      const docQuery = queryOverride !== undefined ? queryOverride : searchNumber;
      const results = await findGoodsReceiptPopup(
        docQuery,
        userId,
        supplierCode,
        supplierName
      );
      setFindResults(results);
      setFindSearchQuery("");
      setSelectedFindDocEntry(results[0]?.docEntry ?? "");
      setFindPopupOpen(true);
      if (results.length === 0) {
        notify("No Goods Receipt documents found.", "warning");
      }
    } catch (error) {
      setFindResults([]);
      notify(
        error instanceof Error
          ? error.message
          : "Failed to load Goods Receipt list.",
        "error"
      );
    } finally {
      setFindLoading(false);
    }
  }

  function enterFindMode() {
    resetFormFields();
    setScreenMode("find");
    setPostingDate("");
    setDocumentDate("");
    requestAnimationFrame(() => {
      const docInput = document.getElementById("gr-doc-no");
      if (docInput instanceof HTMLInputElement) {
        docInput.focus();
      }
    });
  }

  async function handleSelectFoundDocument(docEntry: string) {
    const trimmedDocEntry = docEntry.trim();
    if (!trimmedDocEntry) {
      notify("Please select a Goods Receipt document.", "error");
      return;
    }

    try {
      setFindResponseLoading(true);
      const res = await getFindGoodsReceiptResponse(trimmedDocEntry);

      if (res.status.toLowerCase() !== "success" || !res.header) {
        notify(res.message || "Goods Receipt details not found.", "error");
        return;
      }

      const h = res.header;
      supplierSkipNextSearch.current = true;
      setSupplierCode(h.cardCode || "");
      setSupplierName(h.cardName || "");
      setGrNumber(h.grNo || "");
      setSearchNumber(h.docNum || "");
      setFoundDocEntry(h.docEntry || trimmedDocEntry);
      setFoundSeriesName(h.seriesName || "");
      setPostingDate(formatApiDateForInput(h.docDate, currentDate));
      setDocumentDate(formatApiDateForInput(h.taxDate || h.docDate, currentDate));
      setRemarks(h.comments || "");
      setReference(h.reference || "");
      if (h.fromWarehouse) {
        setSearchWarehouse(h.fromWarehouse);
      } else if (res.items?.[0]?.whsCode) {
        setSearchWarehouse(res.items[0].whsCode);
      }

      const mappedRows: GoodsReceiptGridRow[] = (res.items || []).map(
        (item, index) =>
          toGridRow({
            lineId: Number(item.lineId) || index + 1,
            itemCode: item.itemCode || "",
            itemName: item.description || "",
            warehouse: item.whsCode || h.fromWarehouse || "",
            inStock: Number(item.inStock) || 0,
            unitCost: Number(item.price) || 0,
            quantity: Number(item.quantity) || 0,
            branchStock: item.branchStock || "0",
            baseKey: item.baseKey || "",
            baseLine: item.baseLine || "",
            serialNo: item.serialNo || "",
          })
      );

      setRows(mappedRows);
      allocatedSerialItemsRef.current = [];
      setAllocatedSerialItems([]);
      setFindPopupOpen(false);
      setScreenMode("view");
      notify(`Loaded Goods Receipt #${h.docNum || trimmedDocEntry}.`, "success");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Failed to load Goods Receipt details.",
        "error"
      );
    } finally {
      setFindResponseLoading(false);
    }
  }

  async function openSerialPopup() {
    if (rows.length === 0) {
      notify("Please add at least one item.", "warning");
      return;
    }

    const missingWhsRow = rows.find((row) => !row.warehouse.trim());
    if (missingWhsRow) {
      notify(`Please select WhsCode in LineId : ${missingWhsRow.lineId}`, "warning");
      return;
    }

    const activeWhs = rows[0]?.warehouse || searchWarehouse || "";
    const gridPayload = rows.map((row, idx) => ({
      LineId: idx + 1,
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
        supplierCode,
        activeWhs,
        activeWhs,
        userId,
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
        error instanceof Error ? error.message : "Unable to load serial item details.",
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
      String(existingAllocation ? existingAllocation.requiredQuantity : item.Quantity || "0")
    );
    setSelectedSerialNumbers(existingAllocation?.serialNumbers ?? []);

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
        "67"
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
          error instanceof Error ? error.message : "Unable to load serial details.",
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
      baseLineNo: selectedSerialItem.BaseLineNo || String(selectedSerialItem.LineNo),
      dsDocEntry: selectedSerialItem.DSDocEntry || foundDocEntry || "",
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

    if (updatedEntry.serialNumbers.length > 0) {
      setRows((prev) =>
        prev.map((row) =>
          row.itemCode === updatedEntry.itemCode &&
          String(row.lineId) === updatedEntry.lineNo
            ? {
                ...row,
                serialNo: updatedEntry.serialNumbers
                  .map((s) => s.DistNumber)
                  .join(", "),
              }
            : row
        )
      );
    }

    setSerialPopupOpen(false);
    notify("Serial allocation updated.", "success");
  }

  async function handleSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    if (isFindMode) {
      await handleFindPopup();
      return;
    }

    if (isViewMode) {
      return;
    }

    if (rows.length === 0) {
      notify("Must select at least one product.", "error");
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

    try {
      setSaving(true);
      const { userName, password } = getAuthCredentials();
      const usedAllocationIndices = new Set<number>();

      const matchedLines = rows.map((row, index) => {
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

      const goodsReceiptLines: GoodsReceiptLinePayload[] = await Promise.all(
        matchedLines.map(async ({ row, matchedAllocation }, index) => {
          const [batches, serialManaged] = await Promise.all([
            getGoodsReceiptBatchDetails({
              ItemCode: row.itemCode,
              PostingDate: postingDate || currentDate,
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
            Quantity: String(row.quantity),
            UnitPrice: String(row.unitCost ?? 0),
            InStock: String(row.inStock ?? 0),
            WarehouseCode: row.warehouse.trim() || null,
            BatchNumbers: batches,
            SerialNumbers: serialNumbers,
          };
        })
      );

      const result = await saveGoodsReceipt({
        DocDate: postingDate || null,
        U_Vendor: supplierCode.trim() || null,
        U_VenName: supplierName.trim() || null,
        TaxDate: documentDate || "",
        GRNO: grNumber.trim(),
        Refered: reference.trim(),
        Comments: remarks.trim(),
        userId,
        userName: userName || "manager",
        password: password || "Gain@916",
        GoodsReceiptLines: goodsReceiptLines,
      });

      if (!result.success) {
        notify(result.message || "Failed to save Goods Receipt.", "error");
        return;
      }

      notify(
        `${result.message || "Goods Receipt saved successfully."}${
          result.docNum ? ` (DocNum: ${result.docNum})` : ""
        }`,
        "success"
      );

      resetFormFields();
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Failed to save Goods Receipt.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCancelClick() {
    if (isFindOrViewMode) {
      resetFormFields();
      return;
    }
    onCancel();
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

  const filteredFindResults = useMemo(() => {
    const query = findSearchQuery.trim().toLowerCase();
    if (!query) return findResults;
    return findResults.filter((item) =>
      [
        item.docEntry,
        item.docNum,
        item.docDate,
        item.supplierCode,
        item.supplierName,
        item.grNo,
        item.fromWhs,
        item.seriesName,
      ].some((val) => String(val ?? "").toLowerCase().includes(query))
    );
  }, [findResults, findSearchQuery]);

  const activeWhsDisplay =
    rows[0]?.warehouse || searchWarehouse || warehouses[0]?.whsCode || "-";

  useTransactionShortcuts({
    hasOpenModal: serialPopupOpen || findPopupOpen,
    onEscape: () => {
      setSerialPopupOpen(false);
      setFindPopupOpen(false);
    },
    onSearch: enterFindMode,
    onFind: () => {
      if (isFindMode) {
        if (!findLoading) void handleFindPopup();
      } else {
        enterFindMode();
      }
    },
    onCancel: handleCancelClick,
    onSave: () => {
      if (!isFindOrViewMode && !saving) {
        void handleSubmit();
      }
    },
    onFocusItemSearch: () => {
      if (areFieldsDisabled) return;
      const input = document.getElementById("gr-item-search");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
      }
    },
    onSerial: () => {
      if (!serialGridLoading && !areFieldsDisabled) {
        void openSerialPopup();
      }
    },
    onRemarks: () => {
      if (areFieldsDisabled) return;
      const input = document.getElementById("gr-reference-input");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
      }
    },
  });

  return (
    <form noValidate className="grpo-form stock-transfer-form" onSubmit={handleSubmit}>
      <FormTabs>
        <div className="st-hero-bar">
          <div className="st-route-summary">
            <span className="st-route-label">WHS</span>
            <span className="st-route-chip">{activeWhsDisplay}</span>
            {(supplierCode || supplierName) && (
              <span
                className="st-supplier-chip"
                title={[supplierCode, supplierName].filter(Boolean).join(" · ")}
              >
                {[supplierCode, supplierName].filter(Boolean).join(" · ")}
              </span>
            )}
            {grNumber.trim() && (
              <span className="st-route-chip">GR: {grNumber.trim()}</span>
            )}
          </div>

          <div className="st-hero-metrics">
           
            <Button
              type="button"
              variant="primary"
              className={`st-hero-search-btn${isFindOrViewMode ? " is-active" : ""}`}
              onClick={enterFindMode}
            >
              <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
            </Button>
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
                  <h3>Goods receipt items</h3>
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
                  <strong>{formatTotalAmount(totalAmount)}</strong>
                </span>
              </div>
            </div>

            <div className="st-item-toolbar">
              <label className="form-field st-field st-inline-field">
                <span>Choose Type</span>
                <Select
                  value={itemType}
                  disabled={areFieldsDisabled}
                  onChange={(event) => {
                    setItemType(event.target.value);
                    setItemCode("");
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
                <label htmlFor="gr-item-search">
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
                    id="gr-item-search"
                    value={itemQuery}
                    disabled={areFieldsDisabled}
                    placeholder="Search item code or name"
                    autoComplete="off"
                    onChange={(event) => {
                      setItemQuery(event.target.value);
                      setItemCode("");
                      setActiveItemIndex(0);
                    }}
                    onFocus={() => {
                      if (itemSuggestions.length > 0) {
                        setItemDropdownOpen(true);
                      }
                    }}
                    onBlur={() => {
                      itemBlurTimeout.current = setTimeout(() => {
                        setItemDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: itemDropdownOpen,
                        items: itemSuggestions,
                        activeIndex: activeItemIndex,
                        setActiveIndex: setActiveItemIndex,
                        onSelect: (selected) => {
                          if (itemBlurTimeout.current) {
                            clearTimeout(itemBlurTimeout.current);
                          }
                          void handleSelectItem(selected);
                        },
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
                  !areFieldsDisabled && (
                    <div
                      className="st-dropdown st-dropdown-wide"
                      role="listbox"
                      aria-label="Item suggestions"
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
                          aria-selected={
                            itemCode === item.code || idx === activeItemIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeItemIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveItemIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            if (itemBlurTimeout.current) {
                              clearTimeout(itemBlurTimeout.current);
                            }
                            void handleSelectItem(item);
                          }}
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
              <table
                className={`data-table st-table gr-items-table${
                  isFindOrViewMode ? " is-find-view" : ""
                }`}
              >
                <thead>
                  <tr>
                    {!isFindOrViewMode && (
                      <th className="gr-col-delete">Delete</th>
                    )}
                    <th className="gr-col-line">LineId</th>
                    <th className="gr-col-whs">WhsCode</th>
                    <th className="gr-col-product">Product</th>
                    <th className="gr-col-desc">Description</th>
                    <th className="gr-col-instock">InStock</th>
                    <th className="gr-col-price">Price</th>
                    <th className="gr-col-qty">Quantity</th>
                    <th className="gr-col-branch">BranchStock</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isFindOrViewMode ? 8 : 9}
                        className="st-empty-cell"
                      >
                        <div className="st-empty-inner">
                          <span className="st-empty-icon">
                            <Icon name="package" size={18} />
                          </span>
                          <span>
                            {isFindOrViewMode
                              ? "Click Search / Find to load goods receipt items."
                              : "No goods receipt items added yet. Search and select items above."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => (
                      <tr key={`${row.itemCode}-${row.lineId}-${index}`}>
                        {!isFindOrViewMode && (
                          <td className="gr-col-delete">
                            <button
                              type="button"
                              tabIndex={-1}
                              className="st-remove-btn"
                              onClick={() => removeRow(index)}
                              aria-label={`Delete ${row.itemCode}`}
                            >
                              ×
                            </button>
                          </td>
                        )}
                        <td className="gr-col-line">
                          <span className="st-line-badge">{row.lineId}</span>
                        </td>
                        <td className="gr-col-whs">
                          <Select
                            className="st-grid-select gr-grid-select"
                            value={row.warehouse}
                            disabled={areFieldsDisabled}
                            onChange={(event) =>
                              updateRowField(index, "warehouse", event.target.value)
                            }
                          >
                            {warehouses.length === 0 ? (
                              <option value=""></option>
                            ) : (
                              <>
                                {!warehouses.some(
                                  (whs) => whs.whsCode === row.warehouse
                                ) && <option value={row.warehouse}>{row.warehouse}</option>}
                                {warehouses.map((whs) => (
                                  <option key={whs.whsCode} value={whs.whsCode}>
                                    {whs.whsCode}
                                  </option>
                                ))}
                              </>
                            )}
                          </Select>
                        </td>
                        <td className="gr-col-product">
                          <span className="st-item-code st-code-pill">
                            {row.itemCode}
                          </span>
                        </td>
                        <td className="gr-col-desc" title={row.itemName}>
                          {row.itemName}
                        </td>
                        <td className="gr-col-instock">
                          <span className="st-stock-pill">
                            {row.inStock ?? 0}
                          </span>
                        </td>
                        <td className="gr-col-price">
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            className="st-grid-text-input gr-grid-input"
                            value={row.priceInput}
                            disabled={areFieldsDisabled}
                            onChange={(event) =>
                              updateRowField(index, "price", event.target.value)
                            }
                            aria-label={`Price for ${row.itemCode}`}
                          />
                        </td>
                        <td className="gr-col-qty">
                          <Input
                            type="number"
                            step="1"
                            min="0"
                            className="st-grid-text-input gr-grid-input"
                            value={row.quantityInput}
                            disabled={areFieldsDisabled}
                            onChange={(event) =>
                              updateRowField(index, "quantity", event.target.value)
                            }
                            aria-label={`Quantity for ${row.itemCode}`}
                          />
                        </td>
                        <td className="gr-col-branch">
                          <Input
                            type="text"
                            className="st-grid-text-input gr-grid-input"
                            value={row.branchStockInput}
                            disabled={areFieldsDisabled}
                            onChange={(event) =>
                              updateRowField(
                                index,
                                "branchStock",
                                event.target.value
                              )
                            }
                            aria-label={`BranchStock for ${row.itemCode}`}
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
                  <h3>Goods receipt details</h3>
                </div>
              </div>
              {foundSeriesName && (
                <span className="st-metric-pill">
                  <span>{foundSeriesName}</span>
                </span>
              )}
            </div>

            <div className="stock-transfer-fields">
              <div className="form-field st-field st-field-full">
                <label htmlFor="gr-doc-no">Document no.</label>
                <div className="st-serial-group">
                  <Input
                    id="gr-doc-no"
                    value={searchNumber}
                    readOnly={!isFindMode}
                    tabIndex={isFindMode ? undefined : -1}
                    disabled={isViewMode}
                    placeholder={
                      isFindMode ? "Enter DocNum" : "Generated on save"
                    }
                    onChange={(event) => setSearchNumber(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && isFindMode) {
                        event.preventDefault();
                        void handleFindPopup();
                      }
                    }}
                  />

                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => void handleFindPopup()}
                    disabled={screenMode !== "find" || findLoading}
                  >
                    <Icon name="search" size={13} />{" "}
                    {findLoading ? "Finding..." : "Find"}{" "}
                    <kbd className="st-kbd">F3</kbd>
                  </Button>
                </div>
              </div>

              <div className="form-field st-field st-autocomplete">
                <label htmlFor="gr-supplier-code">Supplier code</label>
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
                    id="gr-supplier-code"
                    value={supplierCode}
                    disabled={areFieldsDisabled}
                    autoComplete="off"
                    placeholder="Search supplier code"
                    onChange={(event) => {
                      setSupplierSearchType("code");
                      setSupplierCode(event.target.value);
                      setSupplierName("");
                    }}
                    onFocus={() => {
                      if (
                        supplierSearchType === "code" &&
                        supplierSuggestions.length > 0
                      ) {
                        setSupplierDropdownOpen(true);
                      }
                    }}
                    onBlur={() => {
                      supplierBlurTimeout.current = setTimeout(() => {
                        setSupplierDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: supplierSearchType === "code" && supplierDropdownOpen,
                        items: supplierSuggestions,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: (selected) => {
                          if (supplierBlurTimeout.current) {
                            clearTimeout(supplierBlurTimeout.current);
                          }
                          handleSelectSupplier(selected);
                        },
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
                {supplierDropdownOpen &&
                  supplierSearchType === "code" &&
                  supplierSuggestions.length > 0 &&
                  !areFieldsDisabled && (
                    <div
                      className="st-dropdown"
                      role="listbox"
                      aria-label="Supplier code suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">
                          {supplierSuggestions.length}
                        </span>
                      </div>
                      {supplierSuggestions.map((sup, idx) => (
                        <button
                          key={sup.supplierCode}
                          type="button"
                          role="option"
                          aria-selected={
                            supplierCode === sup.supplierCode ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeSupplierIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            if (supplierBlurTimeout.current) {
                              clearTimeout(supplierBlurTimeout.current);
                            }
                            handleSelectSupplier(sup);
                          }}
                        >
                          <span className="st-dropdown-code">
                            {sup.supplierCode}
                          </span>
                          <span className="st-dropdown-name">
                            {sup.supplierName}
                          </span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="form-field st-field st-autocomplete">
                <label htmlFor="gr-supplier-name">Supplier name</label>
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
                    id="gr-supplier-name"
                    value={supplierName}
                    disabled={areFieldsDisabled}
                    autoComplete="off"
                    placeholder="Search supplier name"
                    onChange={(event) => {
                      setSupplierSearchType("name");
                      setSupplierName(event.target.value);
                      setSupplierCode("");
                    }}
                    onFocus={() => {
                      if (
                        supplierSearchType === "name" &&
                        supplierSuggestions.length > 0
                      ) {
                        setSupplierDropdownOpen(true);
                      }
                    }}
                    onBlur={() => {
                      supplierBlurTimeout.current = setTimeout(() => {
                        setSupplierDropdownOpen(false);
                      }, 150);
                    }}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: supplierSearchType === "name" && supplierDropdownOpen,
                        items: supplierSuggestions,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: (selected) => {
                          if (supplierBlurTimeout.current) {
                            clearTimeout(supplierBlurTimeout.current);
                          }
                          handleSelectSupplier(selected);
                        },
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={100}
                  />
                  {supplierLoading && supplierSearchType === "name" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>
                {supplierDropdownOpen &&
                  supplierSearchType === "name" &&
                  supplierSuggestions.length > 0 &&
                  !areFieldsDisabled && (
                    <div
                      className="st-dropdown st-dropdown-right"
                      role="listbox"
                      aria-label="Supplier name suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">
                          {supplierSuggestions.length}
                        </span>
                      </div>
                      {supplierSuggestions.map((sup, idx) => (
                        <button
                          key={sup.supplierCode}
                          type="button"
                          role="option"
                          aria-selected={
                            supplierName === sup.supplierName ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${
                            idx === activeSupplierIndex ? " is-active" : ""
                          }`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            if (supplierBlurTimeout.current) {
                              clearTimeout(supplierBlurTimeout.current);
                            }
                            handleSelectSupplier(sup);
                          }}
                        >
                          <span className="st-dropdown-code">
                            {sup.supplierCode}
                          </span>
                          <span className="st-dropdown-name">
                            {sup.supplierName}
                          </span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <label className="form-field st-field">
                <span>GR No</span>
                <Input
                  value={grNumber}
                  disabled={areFieldsDisabled}
                  placeholder="Enter GR No"
                  onChange={(event) => setGrNumber(event.target.value)}
                />
              </label>

              <label className="form-field st-field">
                <span>Total</span>
                <Input
                  value={formatTotalAmount(totalAmount)}
                  readOnly
                  tabIndex={-1}
                  className="gr-total-readonly"
                />
              </label>

              <label className="form-field st-field">
                <span>Posting date</span>
                <Input
                  type="date"
                  value={postingDate}
                  disabled={areFieldsDisabled}
                  onChange={(event) => setPostingDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field st-field">
                <span>Document date</span>
                <Input
                  type="date"
                  value={documentDate}
                  disabled={areFieldsDisabled}
                  onChange={(event) => setDocumentDate(event.target.value)}
                  required
                />
              </label>

              <div className="form-field st-field st-field-full">
                <Button
                  type="button"
                  variant="primary"
                  className="st-serial-btn st-panel-primary-btn"
                  onClick={openSerialPopup}
                  disabled={serialGridLoading || areFieldsDisabled}
                >
                  <Icon name="grid" size={14} />
                  {serialGridLoading
                    ? "Loading..."
                    : allocatedSerialItems.length > 0
                      ? `Serial (${allocatedSerialItems.length})`
                      : "Serial"}
                  <kbd className="st-kbd">F7</kbd>
                </Button>
              </div>

              <label className="form-field st-field st-field-full">
                <span>
                  Reference <kbd className="st-kbd">F8</kbd>
                </span>
                <Input
                  id="gr-reference-input"
                  value={reference}
                  disabled={areFieldsDisabled}
                  onChange={(event) => setReference(event.target.value)}
                  maxLength={100}
                  placeholder="Enter reference number"
                />
              </label>

              <label className="form-field st-field st-field-full gr-remarks-field">
                <span>Remarks</span>
                <textarea
                  className="gr-inline-remarks"
                  value={remarks}
                  disabled={areFieldsDisabled}
                  onChange={(event) => setRemarks(event.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="Add goods receipt remarks..."
                />
              </label>
            </div>
          </section>
        </div>

        <div className="modal-actions st-modal-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancelClick}
          >
            {isViewMode ? "New" : isFindMode ? "Back" : "Cancel"}{" "}
            <kbd className="st-kbd">F4</kbd>
          </Button>

          {isViewMode ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => window.print()}
            >
              <Icon name="receipt" size={15} /> Print
            </Button>
          ) : (
            <Button type="submit" disabled={saving}>
              <Icon name="check" size={16} />{" "}
              {saving
                ? "Saving..."
                : isFindMode
                  ? "Find"
                  : "Add Goods Receipt"}{" "}
              <kbd className="st-kbd">{isFindMode ? "F3" : "F5"}</kbd>
            </Button>
          )}
        </div>
      </FormTabs>

      {findPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Find Goods Receipt"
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
                  <h4>Find Goods Receipt</h4>
                  <p>Search and select a document, then click OK to load details</p>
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
                  aria-label="Close Find Goods Receipt popup"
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
                        placeholder="Search DocNum, DocEntry, supplier..."
                        value={findSearchQuery}
                        onChange={(event) => setFindSearchQuery(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowDown" && filteredFindResults.length > 0) {
                            event.preventDefault();
                            const idx = filteredFindResults.findIndex(
                              (r) => r.docEntry === selectedFindDocEntry
                            );
                            const next = filteredFindResults[(idx + 1) % filteredFindResults.length];
                            if (next) setSelectedFindDocEntry(next.docEntry);
                          } else if (event.key === "ArrowUp" && filteredFindResults.length > 0) {
                            event.preventDefault();
                            const idx = filteredFindResults.findIndex(
                              (r) => r.docEntry === selectedFindDocEntry
                            );
                            const prev =
                              filteredFindResults[
                                (idx - 1 + filteredFindResults.length) % filteredFindResults.length
                              ];
                            if (prev) setSelectedFindDocEntry(prev.docEntry);
                          } else if (event.key === "Enter") {
                            event.preventDefault();
                            if (selectedFindDocEntry && filteredFindResults.length > 0) {
                              void handleSelectFoundDocument(selectedFindDocEntry);
                            } else {
                              void handleFindPopup(findSearchQuery);
                            }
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
                        <th>Doc Entry</th>
                        <th>Doc Num</th>
                        <th>Doc Date</th>
                        <th>Supplier Code</th>
                        <th>Supplier Name</th>
                      </tr>
                    </thead>
                    <tbody>
                      {findLoading ? (
                        <tr>
                          <td colSpan={6} className="st-serial-empty">
                            Loading goods receipt documents...
                          </td>
                        </tr>
                      ) : filteredFindResults.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="st-serial-empty">
                            No goods receipt records found.
                          </td>
                        </tr>
                      ) : (
                        filteredFindResults.map((item) => {
                          const isSelected = selectedFindDocEntry === item.docEntry;
                          return (
                            <tr
                              key={`${item.docEntry}-${item.docNum}`}
                              className={isSelected ? "is-selected" : undefined}
                              onClick={() => setSelectedFindDocEntry(item.docEntry)}
                              onDoubleClick={() =>
                                void handleSelectFoundDocument(item.docEntry)
                              }
                            >
                              <td>
                                <input
                                  type="radio"
                                  name="findGoodsReceiptSelection"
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
                              <td>{item.docDate || "-"}</td>
                              <td title={item.supplierCode}>
                                {item.supplierCode || "-"}
                              </td>
                              <td title={item.supplierName}>
                                {item.supplierName || "-"}
                              </td>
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
                  onClick={() =>
                    void handleSelectFoundDocument(selectedFindDocEntry)
                  }
                >
                  <Icon name="check" size={15} />
                  {findResponseLoading ? "Loading..." : "OK"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                  <p>Select serial numbers for goods receipt items</p>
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
