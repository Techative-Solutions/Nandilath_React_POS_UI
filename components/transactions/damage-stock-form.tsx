"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { API_ROUTES } from "@/constants/api-routes";
import { useToast } from "@/hooks/use-toast";
import {
  handleDropdownKeyNavigation,
  useTransactionShortcuts,
} from "@/hooks/use-transaction-shortcuts";
import { createSerialManagedChecker, getAuthCredentials } from "@/services/api";
import {
  type DamageStockBrand,
  type DamageStockFindPopupItem,
  type DamageStockTransferSavePayload,
  type GetSeriestype,
  type GetSeriestype1,
  type StockItem,
  type StockSupplier,
  type StockTransferGridItem,
  type StockWarehouse,
  GetSeries,
  GetSeries1,
  fillDamageStockBrands,
  fillDamageStockFromWarehouse,
  fillDamageStockToWarehouse,
  fillDamageStockWarehouseUpdate,
  fillItemDetails,
  findDamageStockPopup,
  formatApiDateForInput,
  formatPopupDisplayDate,
  getDamageStockBatchDetails,
  getFindStockTransferResponse,
  saveDamageStockTransfer,
  searchItem,
  searchStockSupplierByCode,
  searchStockSupplierByName,
} from "@/services/dstock-supplier";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  DamageStockRow,
  StockTransferSerialAllocation,
} from "@/types/pos";

type DamageStockFormProps = {
  currentDate: string;
  existingDamageStocks: BusinessTransaction[];
  onCancel: () => void;
  onFindDamageStock: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const damageStatuses: DamageStockRow["status"][] = [
  "Pending",
  "Damaged",
  "Approved",
  "Written off",
];

function normalizeDamageStatus(value: string | undefined): DamageStockRow["status"] {
  const normalized = (value ?? "").trim().toLowerCase();
  if (!normalized || normalized === "o" || normalized === "open" || normalized === "p") {
    return "Pending";
  }
  if (normalized === "damage" || normalized === "d") {
    return "Damaged";
  }
  if (normalized === "a") {
    return "Approved";
  }
  if (normalized === "w" || normalized === "writtenoff" || normalized === "written-off") {
    return "Written off";
  }
  const match = damageStatuses.find(
    (status) => status.toLowerCase() === normalized
  );
  return match ?? "Pending";
}

export function DamageStockForm({
  currentDate,
  existingDamageStocks,
  onCancel,
  onFindDamageStock,
}: DamageStockFormProps) {
  const { notify } = useToast();

  const [supplierCode, setSupplierCode] = useState("");
  const [name, setName] = useState("");
  const [fromWarehouses, setFromWarehouses] = useState<StockWarehouse[]>([]);
  const [toWarehouses, setToWarehouses] = useState<StockWarehouse[]>([]);
  const [fromWarehouse, setFromWarehouse] = useState<string>("");
  const [toWarehouse, setToWarehouse] = useState<string>("");
  const [brands, setBrands] = useState<DamageStockBrand[]>([]);
  const [brand, setBrand] = useState<string>("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [serialNumber, setSerialNumber] = useState("");
  const [type, setType] = useState("Item");
  const [itemCode, setItemCode] = useState("");
  const [itemQuery, setItemQuery] = useState("");
  const [rows, setRows] = useState<DamageStockRow[]>([]);
  const [remarks, setRemarks] = useState("");
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);

  const [supplierSuggestions, setSupplierSuggestions] = useState<StockSupplier[]>([]);
  const [supplierDropdownOpen, setSupplierDropdownOpen] = useState(false);
  const [activeSupplierIndex, setActiveSupplierIndex] = useState(0);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [supplierSearchType, setSupplierSearchType] = useState<"code" | "name">("name");

  const [itemSuggestions, setItemSuggestions] = useState<StockItem[]>([]);
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);

  const [fromWarehouseLoading, setFromWarehouseLoading] = useState(false);
  const [toWarehouseLoading, setToWarehouseLoading] = useState(false);
  const [brandLoading, setBrandLoading] = useState(false);

  const [serialPopupOpen, setSerialPopupOpen] = useState(false);
  const [remarksPopupOpen, setRemarksPopupOpen] = useState(false);

  const [screenMode, setScreenMode] = useState<"add" | "find" | "view" | "pending">("add");
  const [popupSource, setPopupSource] = useState<"find" | "pending">("find");
  const [foundDocEntry, setFoundDocEntry] = useState("");
  const [findPopupOpen, setFindPopupOpen] = useState(false);
  const [findLoading, setFindLoading] = useState(false);
  const [findResponseLoading, setFindResponseLoading] = useState(false);
  const [findResults, setFindResults] = useState<DamageStockFindPopupItem[]>([]);
  const [findSearchQuery, setFindSearchQuery] = useState("");
  const [selectedFindDocEntry, setSelectedFindDocEntry] = useState("");

  const [serialItemData, setSerialItemData] = useState<GetSeriestype[]>([]);
  const [serialNumberData, setSerialNumberData] = useState<GetSeriestype1[]>([]);
  const [selectedSerialItem, setSelectedSerialItem] = useState<GetSeriestype | null>(null);
  const [selectedSerialNumbers, setSelectedSerialNumbers] = useState<string[]>([]);
  const [serialFind, setSerialFind] = useState("");
  const [serialNumberSearch, setSerialNumberSearch] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState("0");
  const [serialLoadType, setSerialLoadType] = useState("Load");
  const [serialGridLoading, setSerialGridLoading] = useState(false);
  const [serialDetailsLoading, setSerialDetailsLoading] = useState(false);
  const [allocatedSerialItems, setAllocatedSerialItems] = useState<
    StockTransferSerialAllocation[]
  >([]);
  const allocatedSerialItemsRef = useRef<StockTransferSerialAllocation[]>([]);

  const serialRequestId = useRef(0);
  const needsResetOnRevealRef = useRef(false);

  const totalQuantity = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0),
    [rows]
  );

  function resetFormFields() {
    setScreenMode("add");
    setPopupSource("find");
    setFoundDocEntry("");
    setFindPopupOpen(false);
    setFindLoading(false);
    setFindResponseLoading(false);
    setFindResults([]);
    setFindSearchQuery("");
    setSelectedFindDocEntry("");
    setSupplierCode("");
    setName("");
    setFromWarehouse(fromWarehouses[0]?.whsCode ?? "");
    setToWarehouse(toWarehouses[0]?.whsCode ?? "");
    setBrand("");
    setPostingDate(currentDate);
    setDocumentDate(currentDate);
    setSerialNumber("");
    setItemCode("");
    setType("Item");
    setItemQuery("");
    setRows([]);
    setRemarks("");
    setReference("");
    setSaving(false);
    setSupplierSuggestions([]);
    setSupplierDropdownOpen(false);
    setSupplierSearchType("name");
    setItemSuggestions([]);
    setItemDropdownOpen(false);
    setSerialPopupOpen(false);
    setRemarksPopupOpen(false);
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
    let cancelled = false;

    async function loadInitialLookups() {
      const userId = "1";
      setFromWarehouseLoading(true);
      setToWarehouseLoading(true);
      setBrandLoading(true);

      const [fromResult, toResult, brandResult] = await Promise.allSettled([
        fillDamageStockFromWarehouse(userId),
        fillDamageStockToWarehouse(userId),
        fillDamageStockBrands(userId),
      ]);

      if (cancelled) return;

      if (fromResult.status === "fulfilled") {
        setFromWarehouses(fromResult.value);
        setFromWarehouse(fromResult.value[0]?.whsCode ?? "");
      } else {
        setFromWarehouses([]);
        setFromWarehouse("");
        console.error("Damage Stock FromWarehouse loading error:", fromResult.reason);
        notify("Unable to load From Warehouse list.", "error");
      }

      if (toResult.status === "fulfilled") {
        setToWarehouses(toResult.value);
        setToWarehouse(toResult.value[0]?.whsCode ?? "");
      } else {
        setToWarehouses([]);
        setToWarehouse("");
        console.error("Damage Stock ToWarehouse loading error:", toResult.reason);
        notify("Unable to load To Warehouse list.", "error");
      }

      if (brandResult.status === "fulfilled") {
        setBrands(brandResult.value);
      } else {
        console.error("Damage Stock Brand loading error:", brandResult.reason);
        notify("Unable to load Damage Stock brands.", "error");
      }

      setFromWarehouseLoading(false);
      setToWarehouseLoading(false);
      setBrandLoading(false);
    }

    loadInitialLookups();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (itemCode) {
      setItemSuggestions([]);
      setItemDropdownOpen(false);
      return;
    }

    async function loadItems() {
      const searchText = itemQuery.trim();

      if (searchText.length < 2 || !type || !fromWarehouse) {
        setItemSuggestions([]);
        setItemDropdownOpen(false);
        return;
      }

      try {
        setItemSearchLoading(true);
        const result = await searchItem(searchText, type, fromWarehouse);
        if (!cancelled) {
          setItemSuggestions(result);
          setActiveItemIndex(0);
          setItemDropdownOpen(result.length > 0);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Damage Stock item search error:", error);
          setItemSuggestions([]);
          setItemDropdownOpen(false);
        }
      } finally {
        if (!cancelled) {
          setItemSearchLoading(false);
        }
      }
    }

    const timer = setTimeout(() => {
      loadItems();
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [itemQuery, itemCode, type, fromWarehouse]);

  function findStoredAllocation(item: GetSeriestype) {
    return allocatedSerialItemsRef.current.find(
      (entry) =>
        entry.rowNo === item.RowNo &&
        entry.itemCode === item.ItemCode &&
        entry.whsCode === item.WhsCode
    );
  }

  function toggleSerialNumber(distNumber: string) {
    setSelectedSerialNumbers((current) =>
      current.includes(distNumber)
        ? current.filter((serial) => serial !== distNumber)
        : [...current, distNumber]
    );
  }

  function updateRowField<K extends keyof DamageStockRow>(
    lineId: number,
    field: K,
    value: DamageStockRow[K]
  ) {
    setRows((current) =>
      current.map((item) =>
        item.lineId === lineId ? { ...item, [field]: value } : item
      )
    );
  }

  async function loadSerialDetails(item: GetSeriestype) {
    const requestId = ++serialRequestId.current;
    const storedAllocation = findStoredAllocation(item);
    const storedSerials = storedAllocation
      ? storedAllocation.serialNumbers.map((serial) => serial.DistNumber)
      : [];

    try {
      setSerialDetailsLoading(true);
      setSerialNumberData([]);
      setSelectedSerialNumbers(storedSerials);

      const result = await GetSeries1(
        item.ItemCode,
        String(item.LineNo),
        item.WhsCode,
        String(item.BinEntry ?? "0"),
        String(item.BaseLineNo === "-1" ? "" : item.BaseLineNo ?? "0"),
        String(item.DSDocEntry ?? "0"),
        "67"
      );

      if (requestId !== serialRequestId.current) {
        return;
      }

      if (!result?.status) {
        setSerialNumberData([]);
        setSelectedSerialNumbers([]);
        notify(result?.message || "No serial details found.", "error");
        return;
      }

      const serialItems = Array.isArray(result?.data) ? result.data : [];
      setSerialNumberData(serialItems);
      setSelectedSerialNumbers(
        storedSerials.filter((serial) =>
          serialItems.some((row) => row.DistNumber === serial)
        )
      );

      if (serialItems.length === 0) {
        notify("No serial numbers found.", "error");
      }
    } catch (error) {
      if (requestId === serialRequestId.current) {
        console.error("Damage Stock serial details error:", error);
        setSerialNumberData([]);
        setSelectedSerialNumbers([]);
        notify("Unable to load serial details.", "error");
      }
    } finally {
      if (requestId === serialRequestId.current) {
        setSerialDetailsLoading(false);
      }
    }
  }

  async function createSerial() {
    if (rows.length === 0) {
      notify("Please add at least one item.", "warning");
      return;
    }

    if (screenMode === "add" && (!fromWarehouse || !toWarehouse)) {
      notify("Please select From Whs and To Whs.", "warning");
      return;
    }

    if (fromWarehouse && toWarehouse && fromWarehouse === toWarehouse) {
      notify("Choose different source and damage warehouses.", "warning");
      return;
    }

    try {
      setSerialGridLoading(true);
      setSerialPopupOpen(false);
      setRemarksPopupOpen(false);
      setSerialItemData([]);
      setSerialNumberData([]);
      setSelectedSerialItem(null);
      setSelectedSerialNumbers([]);
      setSerialFind("");
      setSerialNumberSearch("");

      const grid: StockTransferGridItem[] = rows.map((row, index) => ({
        LineId: index + 1,
        BaseEntry: Number(row.baseEntry) || 0,
        ItemCode: row.itemCode,
        Quantity: Number(row.quantity),
        WhsCode: fromWarehouse,
        BaseLine:
          row.baseLine !== undefined &&
          row.baseLine !== "" &&
          !Number.isNaN(Number(row.baseLine))
            ? Number(row.baseLine)
            : -1,
      }));

      const baseEntry =
        rows.find((row) => row.baseEntry?.trim())?.baseEntry?.trim() || "";

      const result = await GetSeries(
        "",
        supplierCode,
        toWarehouse,
        fromWarehouse,
        "1",
        baseEntry,
        grid,
        API_ROUTES.DamageStockTransfer.batchDetails
      );

      const items = result?.data ?? [];

      if (items.length === 0) {
        notify("No serial item details found.");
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

      const firstItem = items[0];
      setSelectedSerialItem(firstItem);

      const storedFirst = findStoredAllocation(firstItem);
      setRequiredQuantity(
        String(storedFirst ? storedFirst.requiredQuantity : firstItem.Quantity || "0")
      );

      await loadSerialDetails(firstItem);
    } catch (error) {
      console.error("Damage Stock GetSeries error:", error);
      notify(
        error instanceof Error ? error.message : "Unable to load serial item details.",
        "error"
      );
    } finally {
      setSerialGridLoading(false);
    }
  }

  const filteredSerialItems = useMemo(() => {
    const search = serialFind.trim().toLowerCase();
    return serialItemData.filter((item) =>
      [item.ItemCode, item.ItemName, item.WhsCode].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [serialFind, serialItemData]);

  const filteredSerialNumbers = useMemo(() => {
    const search = serialNumberSearch.trim().toLowerCase();
    return serialNumberData.filter((item) =>
      [item.DistNumber, item.ItemCode, item.WhsCode, item.SysNumber].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [serialNumberData, serialNumberSearch]);

  const allocatedQuantity = serialNumberData
    .filter((item) => selectedSerialNumbers.includes(item.DistNumber))
    .reduce((sum, item) => sum + (Number(item.Quantity) || 0), 0);

  const balanceQuantity = (Number(requiredQuantity) || 0) - allocatedQuantity;

  const selectedItemStoredAllocation = useMemo(() => {
    if (!selectedSerialItem) return undefined;
    return allocatedSerialItems.find(
      (entry) =>
        entry.rowNo === selectedSerialItem.RowNo &&
        entry.itemCode === selectedSerialItem.ItemCode &&
        entry.whsCode === selectedSerialItem.WhsCode
    );
  }, [allocatedSerialItems, selectedSerialItem]);

  const isSelectedLineUpdated = useMemo(() => {
    if (!selectedItemStoredAllocation) return false;
    const storedSerials = selectedItemStoredAllocation.serialNumbers.map(
      (serial) => serial.DistNumber
    );
    const sameSerials =
      storedSerials.length === selectedSerialNumbers.length &&
      storedSerials.every((serial) => selectedSerialNumbers.includes(serial));
    const sameRequiredQty =
      selectedItemStoredAllocation.requiredQuantity ===
      (Number(requiredQuantity) || 0);
    return sameSerials && sameRequiredQty;
  }, [selectedItemStoredAllocation, selectedSerialNumbers, requiredQuantity]);

  function handleUpdateSerialAllocation() {
    if (!selectedSerialItem) {
      notify("Please select an item.", "warning");
      return;
    }

    const current = allocatedSerialItemsRef.current;
    const isSameItem = (entry: StockTransferSerialAllocation) =>
      entry.rowNo === selectedSerialItem.RowNo &&
      entry.itemCode === selectedSerialItem.ItemCode &&
      entry.whsCode === selectedSerialItem.WhsCode;
    const exists = current.some(isSameItem);

    if (selectedSerialNumbers.length === 0) {
      if (exists) {
        const next = current.filter((entry) => !isSameItem(entry));
        allocatedSerialItemsRef.current = next;
        setAllocatedSerialItems(next);
        notify(`${selectedSerialItem.ItemCode}: selection cleared.`, "warning");
        return;
      }

      notify("Please select at least one serial number.", "warning");
      return;
    }

    if (balanceQuantity > 0) {
      notify("Please allocate the required quantity.", "warning");
      return;
    }

    const selectedChildRows = serialNumberData.filter((serialRow) =>
      selectedSerialNumbers.includes(serialRow.DistNumber)
    );

    const allocationEntry: StockTransferSerialAllocation = {
      rowNo: selectedSerialItem.RowNo,
      lineNo: String(selectedSerialItem.LineNo),
      itemCode: selectedSerialItem.ItemCode,
      itemName: selectedSerialItem.ItemName,
      whsCode: selectedSerialItem.WhsCode,
      requiredQuantity: Number(requiredQuantity) || 0,
      allocatedQuantity,
      manageMethod: selectedSerialItem.ManageMethod,
      baseLineNo: selectedSerialItem.BaseLineNo,
      dsDocEntry: selectedSerialItem.DSDocEntry,
      binEntry: selectedSerialItem.BinEntry,
      serialNumbers: selectedChildRows,
    };

    const next = exists
      ? current.map((entry) => (isSameItem(entry) ? allocationEntry : entry))
      : [...current, allocationEntry];

    allocatedSerialItemsRef.current = next;
    setAllocatedSerialItems(next);

    notify(
      `${selectedSerialItem.ItemCode}: ${selectedChildRows.length} serial number(s) updated.`
    );
  }

  function handleSelectSupplier(supplier: StockSupplier) {
    setSupplierCode(supplier.supplierCode);
    setName(supplier.supplierName);
    setSupplierSuggestions([]);
    setSupplierDropdownOpen(false);
  }

  async function handleSupplierSearch(value: string, searchType: "code" | "name") {
    const searchValue = value.trim();

    if (searchValue.length < 2) {
      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);
      return;
    }

    try {
      setSupplierLoading(true);
      setSupplierSearchType(searchType);

      const result =
        searchType === "code"
          ? await searchStockSupplierByCode(searchValue, "")
          : await searchStockSupplierByName("", searchValue);

      setSupplierSuggestions(result);
      setActiveSupplierIndex(0);
      setSupplierDropdownOpen(result.length > 0);
    } catch (error) {
      console.error("Damage Stock supplier search error:", error);
      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);
      notify("Unable to search suppliers.", "error");
    } finally {
      setSupplierLoading(false);
    }
  }

  async function handleSelectItem(item: StockItem) {
    if (!fromWarehouse || !toWarehouse) {
      notify("Please select From Whs and To Whs.", "warning");
      return;
    }

    if (fromWarehouse === toWarehouse) {
      notify("Choose different source and destination warehouses.", "warning");
      return;
    }

    try {
      setItemDetailsLoading(true);
      setItemCode(item.code);
      setItemQuery(item.desc);
      setItemDropdownOpen(false);
      setItemSuggestions([]);

      const userId = "1";
      const result = await fillItemDetails(
        item.code,
        type,
        fromWarehouse,
        toWarehouse,
        userId
      );

      if (!result || result.length === 0) {
        notify("No item details found.", "warning");
        return;
      }

      setRows((current) => {
        const nextBaseLineId = current.reduce(
          (max, row) => Math.max(max, row.lineId),
          0
        );
        const newRows: DamageStockRow[] = result.map((detail, index) => ({
          lineId: nextBaseLineId + index + 1,
          itemCode: detail.Product,
          itemName: detail.Description,
          inStock: Number(detail.InStock) || 0,
          quantity: Number(detail.Quantity) || 1,
          status: "Pending",
          serialNo: "",
          complaintNo: "",
          complaintDate: detail.complaintDate || currentDate,
          reason: "",
          baseEntry: String(detail.BaseKey ?? ""),
          baseLine: String(detail.BaseLine ?? ""),
          visOrder: String(detail.BaseLine ?? ""),
        }));
        return [...current, ...newRows];
      });

      setItemCode("");
      setItemQuery("");
      setItemSuggestions([]);
      setItemDropdownOpen(false);

      notify("Item details loaded successfully.");
    } catch (error) {
      console.error("Damage Stock item details error:", error);
      notify("Unable to load item details.", "error");
    } finally {
      setItemDetailsLoading(false);
    }
  }

  function enterFindMode() {
    resetFormFields();
    setScreenMode("find");
    setFromWarehouse("");
    setToWarehouse("");
    setBrand("");
    setPostingDate("");
    setDocumentDate("");
    requestAnimationFrame(() => {
      const docInput = document.getElementById("ds-doc-no");
      if (docInput instanceof HTMLInputElement) {
        docInput.focus();
      }
    });
  }

  async function handleFindPopup() {
    if (screenMode !== "find") {
      return;
    }

    try {
      setPopupSource("find");
      setFindLoading(true);
      const userId = "1";
      const items = await findDamageStockPopup(
        serialNumber,
        userId,
        supplierCode,
        name,
        brand,
        "Find",
        API_ROUTES.DamageStockTransfer.findPopup
      );
      setFindResults(items);
      setFindSearchQuery("");
      setSelectedFindDocEntry(items[0]?.docEntry ?? "");
      setFindPopupOpen(true);
    } catch (error) {
      console.error("Damage Stock FindPoup error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load damage stock list.",
        "error"
      );
    } finally {
      setFindLoading(false);
    }
  }

  async function handleConfirmFindSelection(targetDocEntry?: string) {
    const docEntry = (targetDocEntry ?? selectedFindDocEntry).trim();
    if (!docEntry) {
      notify("Please select a damage stock row.", "error");
      return;
    }

    try {
      setFindResponseLoading(true);
      const result = await getFindStockTransferResponse(
        docEntry,
        API_ROUTES.DamageStockTransfer.findResponse
      );

      if (result.status.toLowerCase() !== "success" || !result.header) {
        notify(result.message || "Damage stock details not found.", "error");
        return;
      }

      const { header, items } = result;

      setFoundDocEntry(header.docEntry || docEntry);
      setSupplierCode(header.cardCode || "");
      setName(header.cardName || "");
      setSerialNumber(header.docNum || "");
      setPostingDate(formatApiDateForInput(header.docDate, currentDate));
      setDocumentDate(
        formatApiDateForInput(header.dueDate || header.docDate, currentDate)
      );
      setRemarks(header.comments || "");
      setReference(header.reference || "");

      if (popupSource === "pending") {
        const userId = "1";
        const whsUpdateResult = await fillDamageStockWarehouseUpdate(
          userId,
          header.fromWarehouse || "Null",
          header.toWarehouse || "Null"
        );
        const updatedRow = whsUpdateResult[0];
        setFromWarehouse(updatedRow?.frmWhsCode ?? "");
        setToWarehouse(updatedRow?.toWhsCode ?? "");
      } else {
        setFromWarehouse(header.fromWarehouse || "");
        setToWarehouse(header.toWarehouse || "");
      }

      const rawBrand = (header.brand || "").trim();
      const matchedBrand = brands.find(
        (item) =>
          item.name.toLowerCase() === rawBrand.toLowerCase() ||
          item.code.toLowerCase() === rawBrand.toLowerCase()
      );
      setBrand(matchedBrand ? matchedBrand.name : rawBrand);

      const loadedRows: DamageStockRow[] = items.map((item, index) => ({
        lineId: Number(item.lineId) || index + 1,
        itemCode: item.itemCode,
        itemName: item.description,
        inStock: Number(item.inStock) || 0,
        quantity: Number(item.quantity) || 0,
        status: normalizeDamageStatus(item.status),
        rawStatus: item.status?.trim() || "",
        serialNo: item.serialNo || "",
        complaintNo: item.complaintNo || "",
        complaintDate: item.complaintDate
          ? formatApiDateForInput(item.complaintDate, "")
          : "",
        returnDate: item.returnDate
          ? formatApiDateForInput(item.returnDate, "")
          : "",
        reason: item.reason || "",
        baseEntry: item.baseKey || header.docEntry || "",
        baseLine: item.baseLine ?? "",
        visOrder: item.visOrder || String(index),
      }));

      setRows(loadedRows);
      allocatedSerialItemsRef.current = [];
      setAllocatedSerialItems([]);
      setFindPopupOpen(false);
      setScreenMode(popupSource === "pending" ? "pending" : "view");
    } catch (error) {
      console.error("Damage Stock FindStockTransferResponse error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load damage stock details.",
        "error"
      );
    } finally {
      setFindResponseLoading(false);
    }
  }

  async function showPendingDamageStock() {
    if (!supplierCode.trim() || !name.trim()) {
      notify("Supplier code and Supplier name are required.", "error");
      return;
    }

    try {
      setPopupSource("pending");
      setFindLoading(true);
      const userId = "1";
      const items = await findDamageStockPopup(
        "",
        userId,
        supplierCode,
        name,
        brand,
        "damage",
        API_ROUTES.DamageStockTransfer.findPopup
      );
      setFindResults(items);
      setFindSearchQuery("");
      setSelectedFindDocEntry(items[0]?.docEntry ?? "");
      setFindPopupOpen(true);
    } catch (error) {
      console.error("Pending DamageStock FindPoup error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load pending damage stock list.",
        "error"
      );
    } finally {
      setFindLoading(false);
    }
  }

  function validateDamageStock(): boolean {
    const frmWhs = fromWarehouse.trim();
    const toWhs = toWarehouse.trim();

    if (!frmWhs || !toWhs) {
      notify("Please select From Whs and To Whs.", "error");
      return false;
    }

    if (frmWhs === toWhs) {
      notify("Must select Different From and To Warehouse", "error");
      return false;
    }

    if (rows.length === 0 || !rows[0]?.itemCode?.trim()) {
      notify("Must select atleast one product", "error");
      return false;
    }

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.itemCode.trim()) {
        continue;
      }

      const curQty = Number(row.quantity);
      const curStk = Number(row.inStock ?? 0);

      if (!Number.isFinite(curQty) || curQty <= 0) {
        document.getElementById(`ds-qty-${row.lineId}`)?.focus();
        notify(`Must give Qty > 0 in LineId : ${row.lineId}`, "error");
        return false;
      }

      if (curQty > curStk) {
        document.getElementById(`ds-qty-${row.lineId}`)?.focus();
        notify(`Given Qty Exceed InStock in LineId : ${row.lineId}`, "error");
        return false;
      }

      const rowStatus = (
        screenMode === "pending" ? row.rawStatus || row.status : row.status
      )?.trim();
      if (!rowStatus) {
        notify(`Enter status for line no '${i + 1}'`, "error");
        return false;
      }
    }

    if (!postingDate || !documentDate) {
      notify("Choose valid posting and document dates.", "error");
      return false;
    }

    return true;
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (screenMode !== "add" && screenMode !== "pending") {
      return;
    }
    if (!validateDamageStock()) {
      return;
    }

    setSaving(true);
    try {
      const usedAllocationIndices = new Set<number>();
      const userId = "1";

      const matchedLines = rows.map((row, index) => {
        const lineNumber = index + 1;

        let allocationIndex = allocatedSerialItems.findIndex(
          (entry, entryIdx) =>
            !usedAllocationIndices.has(entryIdx) &&
            entry.itemCode === row.itemCode &&
            (entry.rowNo === lineNumber || Number(entry.lineNo) === lineNumber)
        );

        if (allocationIndex === -1) {
          allocationIndex = allocatedSerialItems.findIndex(
            (entry, entryIdx) =>
              !usedAllocationIndices.has(entryIdx) &&
              entry.itemCode === row.itemCode &&
              (entry.rowNo === index || Number(entry.lineNo) === index)
          );
        }

        if (allocationIndex === -1) {
          allocationIndex = allocatedSerialItems.findIndex(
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
              ? allocatedSerialItems[allocationIndex]
              : undefined,
        };
      });

      const checkSerialManaged = createSerialManagedChecker();

      const StockTransferLines = await Promise.all(
        matchedLines.map(async ({ row, matchedAllocation }, index) => {
          const [batchNumbers, serialManaged] = await Promise.all([
            getDamageStockBatchDetails({
              FromWhs: fromWarehouse,
              DocEntry: screenMode === "pending" ? foundDocEntry || "" : "",
              VisOrder: String(row.visOrder ?? row.baseLine ?? ""),
              ToWhs: toWarehouse,
              ItemCode: row.itemCode,

              Mode: screenMode === "pending" ? "Update" : "ADD",
              Quantity: Number(row.quantity),
            }),
            checkSerialManaged(row.itemCode),
          ]);

          return {
            ItemCode: row.itemCode,
            ItemName: row.itemName,
            Quantity: String(row.quantity),
            WarehouseCode: toWarehouse,
            VisOrder: row.visOrder?.trim() ? row.visOrder : String(index),
            Status:
              (screenMode === "pending"
                ? row.rawStatus || row.status
                : row.status) || "Pending",
            ReturnDate: row.returnDate || null,
            ComplaintDate: row.complaintDate || null,
            ComplaintNo: row.complaintNo?.trim() || null,
            FromWarehouseCode: fromWarehouse,
            Reason: row.reason?.trim() || null,
            LineId: String(row.lineId),
            U_SerialNo: row.serialNo?.trim() || null,
            BatchNumbers: batchNumbers,
            SerialNumbers: serialManaged
              ? (matchedAllocation?.serialNumbers ?? []).map((serial) => ({
                  InternalSerialNumber: String(serial.DistNumber ?? ""),
                  ManufacturerSerialNumber: String(serial.SysNumber ?? ""),
                  Quantity: "1",
                }))
              : [],
          };
        })
      );

      const { userName, password } = getAuthCredentials();

      const payload: DamageStockTransferSavePayload = {
        CardCode: supplierCode.trim() || null,
        CardName: name.trim() || null,
        DocNum: screenMode === "pending" ? serialNumber.trim() || null : null,
        DocEntry: screenMode === "pending" ? foundDocEntry || null : null,
        DocDate: postingDate,
        FromWarehouse: fromWarehouse,
        ToWarehouse: toWarehouse,
        Brand: brand.trim() || null,
        Reffered: reference.trim() || null,
        Comments: remarks.trim() || null,
        U_InvDN: reference.trim() || null,
        U_InvDE: screenMode === "pending" ? foundDocEntry || null : null,
        TaxDate: documentDate,
        userId,
        userName: userName || "manager",
        password: password || "Gain@916",
        StockTransferLines,
      };

      const result = await saveDamageStockTransfer(
        payload,
        screenMode === "pending"
          ? API_ROUTES.DamageStockTransfer.update
          : API_ROUTES.DamageStockTransfer.save
      );
      notify(
        result.message ||
          (screenMode === "pending"
            ? "Damage stock transfer updated successfully."
            : "Damage stock transfer saved successfully.")
      );
      resetFormFields();
    } catch (error) {
      console.error("Damage stock save error:", error);
      notify(
        error instanceof Error
          ? error.message
          : screenMode === "pending"
            ? "Unable to update damage stock transfer."
            : "Unable to save damage stock transfer.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const isFindOrViewMode = screenMode === "find" || screenMode === "view";
  const areFieldsDisabled = screenMode === "find" || screenMode === "view";
  const areHeaderFieldsDisabled = screenMode !== "add";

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
        item.fromWhs,
        item.toWhs,
        item.seriesName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [findResults, findSearchQuery]);

  const hasRemarksOrReference = Boolean(remarks.trim() || reference.trim());

  useTransactionShortcuts({
    hasOpenModal: serialPopupOpen || remarksPopupOpen || findPopupOpen,
    onEscape: () => {
      setSerialPopupOpen(false);
      setRemarksPopupOpen(false);
      setFindPopupOpen(false);
    },
    onSearch: enterFindMode,
    onFind: () => {
      if (screenMode === "find") {
        if (!findLoading) void handleFindPopup();
      } else {
        enterFindMode();
      }
    },
    onCancel: () => {
      if (screenMode !== "add") {
        resetFormFields();
      } else {
        onCancel();
      }
    },
    onSave: () => {
      if ((screenMode === "add" || screenMode === "pending") && !saving) {
        void submit();
      }
    },
    onFocusItemSearch: () => {
      if (areHeaderFieldsDisabled) return;
      const input = document.getElementById("damage-item-search");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
      }
    },
    onSerial: () => {
      if (!serialGridLoading && !areFieldsDisabled) {
        void createSerial();
      }
    },
    onRemarks: () => {
      setRemarksPopupOpen(true);
    },
    onPending: () => {
      if (!areHeaderFieldsDisabled && !findLoading) {
        void showPendingDamageStock();
      }
    },
  });

  return (
    <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
      <FormTabs>
        <div className="st-hero-bar">
          <div className="st-route-summary">
            <span className="st-route-label">Route</span>
            <span className="st-route-chip">{fromWarehouse || "From Whs"}</span>
            <span className="st-route-arrow" aria-hidden="true">
              <Icon name="arrow-right" size={13} />
            </span>
            <span className="st-route-chip">{toWarehouse || "To Whs"}</span>
            {brand && <span className="st-supplier-chip">{brand}</span>}
            {(supplierCode || name) && (
              <span className="st-supplier-chip" title={name || supplierCode}>
                {[supplierCode, name].filter(Boolean).join(" · ")}
              </span>
            )}
          </div>

          <div className="st-hero-metrics">
            <span className="st-metric-pill">
              <span>Items</span>
              <strong>{rows.length}</strong>
            </span>
            <span className="st-metric-pill is-accent">
              <span>Total Qty</span>
              <strong>{totalQuantity}</strong>
            </span>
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
                  <h3>Damage items</h3>
                </div>
              </div>
              <div className="st-card-badges">
                <span className="st-metric-pill">
                  <span>Lines</span>
                  <strong>{rows.length}</strong>
                </span>
                <span className="st-metric-pill is-accent">
                  <span>Total Qty</span>
                  <strong>{totalQuantity}</strong>
                </span>
              </div>
            </div>

            <div className="st-item-toolbar">
              <label className="form-field st-field st-inline-field">
                <span>Choose Type</span>
                <Select
                  value={type}
                  disabled={areHeaderFieldsDisabled}
                  onChange={(event) => {
                    setType(event.target.value);
                    setItemQuery("");
                    setItemCode("");
                    setItemSuggestions([]);
                    setItemDropdownOpen(false);
                  }}
                >
                  <option value="Item">Item</option>
                  <option value="BarCode">BarCode</option>
                </Select>
              </label>

              <div className="form-field st-field st-inline-field st-autocomplete">
                <label htmlFor="damage-item-search">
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
                    id="damage-item-search"
                    value={itemQuery}
                    disabled={areHeaderFieldsDisabled}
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
                    onBlur={() => setItemDropdownOpen(false)}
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
                    placeholder="Search item code or name"
                    autoComplete="off"
                  />
                  {(itemSearchLoading || itemDetailsLoading) && (
                    <span className="st-input-status">
                      {itemDetailsLoading ? "Adding..." : "Searching..."}
                    </span>
                  )}
                </div>

                {itemDropdownOpen && itemSuggestions.length > 0 && (
                  <div
                    className="st-dropdown st-dropdown-wide"
                    role="listbox"
                    aria-label="Damage item suggestions"
                  >
                    <div className="st-dropdown-header" aria-hidden="true">
                      <span>Matching items (Enter to select)</span>
                      <span className="st-dropdown-count">{itemSuggestions.length}</span>
                    </div>
                    {itemSuggestions.map((item, idx) => (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={itemCode === item.code || idx === activeItemIndex}
                        className={`st-dropdown-option${idx === activeItemIndex ? " is-active" : ""}`}
                        onMouseEnter={() => setActiveItemIndex(idx)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleSelectItem(item)}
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
                className={`st-table ds-items-table${
                  screenMode === "find"
                    ? " is-find-view"
                    : screenMode === "view"
                      ? " is-view-mode"
                      : screenMode === "pending"
                        ? " is-pending-mode"
                        : ""
                }`}
              >
                <thead>
                  <tr>
                    {!isFindOrViewMode && <th className="ds-col-delete">Delete</th>}
                    <th className="ds-col-line">Line ID</th>
                    {screenMode !== "find" && <th className="ds-col-status">Status</th>}
                    <th className="ds-col-code">
                      {isFindOrViewMode ? "Product code" : "Item code"}
                    </th>
                    <th className="ds-col-name">Item name</th>
                    <th className="ds-col-qty">Quantity</th>
                    {screenMode !== "find" && (
                      <>
                        <th className="ds-col-serial">Serial No</th>
                        <th className="ds-col-complaint">Complaint No</th>
                        <th className="ds-col-date">Complaint Date</th>
                        {(screenMode === "view" || screenMode === "pending") && (
                          <th className="ds-col-return-date">Return Date</th>
                        )}
                        <th className="ds-col-reason">Reason</th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => (
                    <tr key={row.lineId}>
                      {!isFindOrViewMode && (
                        <td className="ds-col-delete">
                          <Button
                            variant="plain"
                            tabIndex={-1}
                            className="st-remove-btn"
                            aria-label={`Delete damage item ${row.itemName}`}
                            disabled={areFieldsDisabled}
                            onClick={() => {
                              setRows((current) =>
                                current.filter((item) => item.lineId !== row.lineId)
                              );
                              const remaining =
                                allocatedSerialItemsRef.current.filter(
                                  (entry) => entry.itemCode !== row.itemCode
                                );
                              allocatedSerialItemsRef.current = remaining;
                              setAllocatedSerialItems(remaining);
                            }}
                          >
                            <Icon name="close" size={15} />
                          </Button>
                        </td>
                      )}

                      <td className="ds-col-line">
                        <span className="st-line-badge">{row.lineId}</span>
                      </td>

                      {screenMode !== "find" && (
                        <td className="ds-col-status">
                          <span className="ds-status-value">
                            {screenMode === "view" || screenMode === "pending"
                              ? row.rawStatus || row.status || "-"
                              : row.status || "Pending"}
                          </span>
                        </td>
                      )}

                      <td className="ds-col-code">
                        <span className="st-code-pill">{row.itemCode}</span>
                      </td>
                      <td className="ds-col-name" title={row.itemName}>
                        {row.itemName}
                      </td>

                      <td className="ds-col-qty">
                        <Input
                          id={`ds-qty-${row.lineId}`}
                          type="number"
                          min="0.01"
                          className="st-qty-input"
                          aria-label={`Quantity for ${row.itemName}`}
                          value={row.quantity}
                          disabled={areFieldsDisabled}
                          onChange={(event) =>
                            updateRowField(
                              row.lineId,
                              "quantity",
                              Number(event.target.value) || 0
                            )
                          }
                        />
                      </td>

                      {screenMode !== "find" && (
                        <>
                          <td className="ds-col-serial">
                            <Input
                              type="text"
                              className="st-grid-text-input"
                              aria-label={`Serial No for ${row.itemName}`}
                              value={row.serialNo ?? ""}
                              disabled={areFieldsDisabled}
                              maxLength={60}
                              placeholder="Serial No"
                              onChange={(event) =>
                                updateRowField(row.lineId, "serialNo", event.target.value)
                              }
                            />
                          </td>
                          <td className="ds-col-complaint">
                            <Input
                              type="text"
                              className="st-grid-text-input"
                              aria-label={`Complaint No for ${row.itemName}`}
                              value={row.complaintNo ?? ""}
                              disabled={areFieldsDisabled}
                              maxLength={50}
                              placeholder="Complaint No"
                              onChange={(event) =>
                                updateRowField(
                                  row.lineId,
                                  "complaintNo",
                                  event.target.value
                                )
                              }
                            />
                          </td>
                          <td className="ds-col-date">
                            <Input
                              type="date"
                              className="st-grid-date-input"
                              aria-label={`Complaint Date for ${row.itemName}`}
                              value={row.complaintDate ?? ""}
                              disabled={areFieldsDisabled}
                              onChange={(event) =>
                                updateRowField(
                                  row.lineId,
                                  "complaintDate",
                                  event.target.value
                                )
                              }
                            />
                          </td>
                          {(screenMode === "view" || screenMode === "pending") && (
                            <td className="ds-col-return-date">
                              <Input
                                type="date"
                                className="st-grid-date-input"
                                aria-label={`Return Date for ${row.itemName}`}
                                value={row.returnDate ?? ""}
                                disabled={areFieldsDisabled}
                                onChange={(event) =>
                                  updateRowField(
                                    row.lineId,
                                    "returnDate",
                                    event.target.value
                                  )
                                }
                              />
                            </td>
                          )}
                          <td className="ds-col-reason">
                            <Input
                              type="text"
                              className="st-grid-text-input is-reason"
                              aria-label={`Reason for ${row.itemName}`}
                              value={row.reason ?? ""}
                              disabled={areFieldsDisabled}
                              maxLength={120}
                              placeholder="Reason"
                              onChange={(event) =>
                                updateRowField(row.lineId, "reason", event.target.value)
                              }
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  ))}

                  {!rows.length && (
                    <tr>
                      <td
                        colSpan={
                          screenMode === "find" ? 4 : screenMode === "pending" ? 11 : 10
                        }
                        className="st-empty-cell"
                      >
                        <div className="st-empty-inner">
                          <span className="st-empty-icon">
                            <Icon name="package" size={18} />
                          </span>
                          <span>
                            {isFindOrViewMode
                              ? "Click Search / Find to load damage stock items."
                              : "Search and select an item to load item details."}
                          </span>
                        </div>
                      </td>
                    </tr>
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
                  <h3>Damage stock details</h3>
                </div>
              </div>
            </div>

            <div className="stock-transfer-fields">
              <div className="form-field st-field st-field-full">
                <label htmlFor="ds-doc-no">Document no.</label>
                <div className="st-serial-group">
                  <Input
                    id="ds-doc-no"
                    value={serialNumber}
                    readOnly={screenMode !== "find"}
                    tabIndex={screenMode === "find" ? undefined : -1}
                    disabled={screenMode === "view" || screenMode === "pending"}
                    placeholder={
                      screenMode === "find" ? "Enter DocNum" : "Generated on save"
                    }
                    onChange={(event) => setSerialNumber(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && screenMode === "find") {
                        event.preventDefault();
                        handleFindPopup();
                      }
                    }}
                  />

                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleFindPopup}
                    disabled={screenMode !== "find" || findLoading}
                  >
                    <Icon name="search" size={13} />{" "}
                    {findLoading ? "Finding..." : "Find"} <kbd className="st-kbd">F3</kbd>
                  </Button>
                </div>
              </div>

              <div className="form-field st-field st-autocomplete">
                <label htmlFor="ds-supplier-code">Supplier code</label>
                <div
                  className={`st-input-wrap${
                    supplierLoading && supplierSearchType === "code" ? " has-status" : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="ds-supplier-code"
                    value={supplierCode}
                    disabled={areHeaderFieldsDisabled}
                    autoComplete="off"
                    onChange={(event) => {
                      const value = event.target.value;
                      setSupplierCode(value);
                      setName("");
                      setSupplierSearchType("code");
                      handleSupplierSearch(value, "code");
                    }}
                    onFocus={() => {
                      if (supplierSuggestions.length > 0) {
                        setSupplierDropdownOpen(true);
                      }
                    }}
                    onBlur={() => setSupplierDropdownOpen(false)}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: supplierSearchType === "code" && supplierDropdownOpen,
                        items: supplierSuggestions,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: handleSelectSupplier,
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={50}
                    placeholder="Search supplier code"
                  />
                  {supplierLoading && supplierSearchType === "code" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>

                {supplierSearchType === "code" &&
                  supplierDropdownOpen &&
                  supplierSuggestions.length > 0 && (
                    <div
                      className="st-dropdown"
                      role="listbox"
                      aria-label="Supplier code suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">{supplierSuggestions.length}</span>
                      </div>
                      {supplierSuggestions.map((supplier, idx) => (
                        <button
                          key={supplier.supplierCode}
                          type="button"
                          role="option"
                          aria-selected={
                            supplierCode === supplier.supplierCode ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${idx === activeSupplierIndex ? " is-active" : ""}`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleSelectSupplier(supplier)}
                        >
                          <span className="st-dropdown-code">{supplier.supplierCode}</span>
                          <span className="st-dropdown-name">{supplier.supplierName}</span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <div className="form-field st-field st-autocomplete">
                <label htmlFor="ds-supplier-name">Supplier name</label>
                <div
                  className={`st-input-wrap${
                    supplierLoading && supplierSearchType === "name" ? " has-status" : ""
                  }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="ds-supplier-name"
                    value={name}
                    disabled={areHeaderFieldsDisabled}
                    autoComplete="off"
                    onChange={(event) => {
                      const value = event.target.value;
                      setName(value);
                      setSupplierCode("");
                      setSupplierSearchType("name");
                      handleSupplierSearch(value, "name");
                    }}
                    onFocus={() => {
                      if (supplierSuggestions.length > 0) {
                        setSupplierDropdownOpen(true);
                      }
                    }}
                    onBlur={() => setSupplierDropdownOpen(false)}
                    onKeyDown={(event) =>
                      handleDropdownKeyNavigation(event, {
                        isOpen: supplierSearchType === "name" && supplierDropdownOpen,
                        items: supplierSuggestions,
                        activeIndex: activeSupplierIndex,
                        setActiveIndex: setActiveSupplierIndex,
                        onSelect: handleSelectSupplier,
                        onClose: () => setSupplierDropdownOpen(false),
                        onOpen: () => setSupplierDropdownOpen(true),
                      })
                    }
                    maxLength={100}
                    placeholder="Search supplier name"
                  />
                  {supplierLoading && supplierSearchType === "name" && (
                    <span className="st-input-status">Searching...</span>
                  )}
                </div>

                {supplierSearchType === "name" &&
                  supplierDropdownOpen &&
                  supplierSuggestions.length > 0 && (
                    <div
                      className="st-dropdown st-dropdown-right"
                      role="listbox"
                      aria-label="Supplier name suggestions"
                    >
                      <div className="st-dropdown-header" aria-hidden="true">
                        <span>Matching suppliers</span>
                        <span className="st-dropdown-count">{supplierSuggestions.length}</span>
                      </div>
                      {supplierSuggestions.map((supplier, idx) => (
                        <button
                          key={supplier.supplierCode}
                          type="button"
                          role="option"
                          aria-selected={
                            name === supplier.supplierName ||
                            idx === activeSupplierIndex
                          }
                          className={`st-dropdown-option${idx === activeSupplierIndex ? " is-active" : ""}`}
                          onMouseEnter={() => setActiveSupplierIndex(idx)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleSelectSupplier(supplier)}
                        >
                          <span className="st-dropdown-code">{supplier.supplierCode}</span>
                          <span className="st-dropdown-name">{supplier.supplierName}</span>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              <label className="form-field st-field">
                <span>From Whs</span>
                <Select
                  value={fromWarehouse}
                  onChange={(event) => {
                    setFromWarehouse(event.target.value);
                    allocatedSerialItemsRef.current = [];
                    setAllocatedSerialItems([]);
                  }}
                  disabled={fromWarehouseLoading || areHeaderFieldsDisabled}
                >
                  <option value="">
                    {fromWarehouseLoading
                      ? "Loading..."
                      : screenMode === "add" && fromWarehouses.length > 0
                        ? "Select Warehouse"
                        : ""}
                  </option>
                  {fromWarehouse &&
                    !fromWarehouses.some((w) => w.whsCode === fromWarehouse) && (
                      <option value={fromWarehouse}>{fromWarehouse}</option>
                    )}
                  {fromWarehouses.map((warehouse) => (
                    <option key={warehouse.whsCode} value={warehouse.whsCode}>
                      {warehouse.whsCode}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="form-field st-field">
                <span>To Whs</span>
                <Select
                  value={toWarehouse}
                  onChange={(event) => setToWarehouse(event.target.value)}
                  disabled={toWarehouseLoading || areHeaderFieldsDisabled}
                >
                  <option value="">
                    {toWarehouseLoading
                      ? "Loading..."
                      : screenMode === "add" && toWarehouses.length > 0
                        ? "Select Warehouse"
                        : ""}
                  </option>
                  {toWarehouse &&
                    !toWarehouses.some((w) => w.whsCode === toWarehouse) && (
                      <option value={toWarehouse}>{toWarehouse}</option>
                    )}
                  {toWarehouses.map((warehouse) => (
                    <option key={warehouse.whsCode} value={warehouse.whsCode}>
                      {warehouse.whsCode}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="form-field st-field">
                <span>Posting date</span>
                <Input
                  type="date"
                  value={postingDate}
                  disabled={areHeaderFieldsDisabled}
                  onChange={(event) => setPostingDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field st-field">
                <span>Document date</span>
                <Input
                  type="date"
                  value={documentDate}
                  disabled={areHeaderFieldsDisabled}
                  onChange={(event) => setDocumentDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-field st-field st-field-full">
                <span>Brand</span>
                <Select
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  disabled={brandLoading || areFieldsDisabled}
                >
                  <option value="">
                    {brandLoading ? "Loading..." : "Select Brand"}
                  </option>
                  {brand && !brands.some((item) => item.name === brand) && (
                    <option value={brand}>{brand}</option>
                  )}
                  {brands.map((item) => (
                    <option key={item.code} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </label>

              <div className="form-field st-field st-field-full">
                <div className="ds-action-btn-row">
                  <Button
                    type="button"
                    variant="primary"
                    className="st-serial-btn st-panel-primary-btn ds-serial-btn"
                    onClick={createSerial}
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

                  <Button
                    type="button"
                    variant="primary"
                    className={`st-transport-trigger st-panel-primary-btn ds-remarks-btn${
                      hasRemarksOrReference ? " has-values" : ""
                    }`}
                    onClick={() => setRemarksPopupOpen(true)}
                  >
                    <Icon name="clipboard" size={14} />
                    <span>Remarks &amp; Reference</span>
                    {hasRemarksOrReference && (
                      <span className="st-trigger-dot" aria-hidden="true" />
                    )}
                    <kbd className="st-kbd">F8</kbd>
                  </Button>
                </div>
              </div>

              <div className="form-field st-field st-field-full">
                <Button
                  type="button"
                  variant="primary"
                  className="st-panel-primary-btn"
                  onClick={showPendingDamageStock}
                  disabled={areHeaderFieldsDisabled || findLoading}
                >
                  <Icon name="clock" size={14} />{" "}
                  {findLoading && popupSource === "pending"
                    ? "Loading..."
                    : "Pending DamageStock"}{" "}
                  <kbd className="st-kbd">F9</kbd>
                </Button>
              </div>
            </div>
          </section>
        </div>

        <div className="modal-actions st-modal-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={screenMode !== "add" ? resetFormFields : onCancel}
          >
            Cancel <kbd className="st-kbd">F4</kbd>
          </Button>
          {screenMode === "pending" ? (
            <Button type="submit" disabled={saving}>
              <Icon name="check" size={16} />{" "}
              {saving ? "Updating..." : "Update"}{" "}
              <kbd className="st-kbd">F5</kbd>
            </Button>
          ) : screenMode === "add" ? (
            <Button type="submit" disabled={saving}>
              <Icon name="check" size={16} />{" "}
              {saving ? "Saving..." : "Add Damage Stock"}{" "}
              <kbd className="st-kbd">F5</kbd>
            </Button>
          ) : null}
        </div>
      </FormTabs>

      {/* SERIAL NO ALLOCATION DIALOG */}
      {serialPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Serial No Allocation"
        >
          <div className="st-serial-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="grid" size={19} />
                </div>
                <div>
                  <h4>Serial No Allocation</h4>
                  <p>Select an item row and allocate serial numbers for damage transfer</p>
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
                  aria-label="Close serial allocation dialog"
                  onClick={() => setSerialPopupOpen(false)}
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
            </div>

            <div className="st-serial-body">
              <div className="st-serial-pane">
                <div className="st-serial-pane-head">
                  <div className="st-serial-pane-title">
                    <span>Items</span>
                    <span className="st-dropdown-count">{filteredSerialItems.length}</span>
                    <span className="st-step-badge">
                      {allocatedSerialItems.length}/{serialItemData.length} updated
                    </span>
                  </div>

                  <div className="st-input-wrap st-serial-find-wrap">
                    <span className="st-input-icon" aria-hidden="true">
                      <Icon name="search" size={14} />
                    </span>
                    <Input
                      value={serialFind}
                      onChange={(e) => setSerialFind(e.target.value)}
                      placeholder="Find item code, name or warehouse..."
                    />
                  </div>
                </div>

                <div className="st-serial-table-box">
                  <table className="st-serial-table st-serial-table-items">
                    <thead>
                      <tr>
                        <th>Item Code</th>
                        <th>Item Name</th>
                        <th>Warehouse</th>
                        <th>Quantity</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSerialItems.map((item) => {
                        const selected = selectedSerialItem?.RowNo === item.RowNo;
                        const stored = allocatedSerialItems.find(
                          (entry) =>
                            entry.rowNo === item.RowNo &&
                            entry.itemCode === item.ItemCode &&
                            entry.whsCode === item.WhsCode
                        );

                        return (
                          <tr
                            key={item.RowNo}
                            className={selected ? "is-selected" : undefined}
                            onClick={() => {
                              setSelectedSerialItem(item);
                              setRequiredQuantity(
                                String(
                                  stored
                                    ? stored.requiredQuantity
                                    : item.Quantity || "0"
                                )
                              );
                              loadSerialDetails(item);
                            }}
                          >
                            <td style={{ fontWeight: 650 }}>{item.ItemCode}</td>
                            <td title={item.ItemName}>{item.ItemName}</td>
                            <td>{item.WhsCode}</td>
                            <td style={{ fontWeight: 700 }}>
                              {Number(item.Quantity).toFixed(2)}
                            </td>
                            <td>
                              <span
                                className={`st-serial-status-pill${
                                  stored ? " is-done" : ""
                                }`}
                              >
                                {stored
                                  ? `Updated (${stored.serialNumbers.length})`
                                  : "Pending"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredSerialItems.length === 0 && (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            No records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="st-serial-filterbar">
                <Select
                  value={serialLoadType}
                  onChange={(e) => setSerialLoadType(e.target.value)}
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
                    onChange={(e) => setSerialNumberSearch(e.target.value)}
                    placeholder="Search Serial No"
                  />
                </div>

                <label htmlFor="ds-serial-req-qty" className="st-serial-req-label">
                  Required Quantity
                </label>

                <Input
                  id="ds-serial-req-qty"
                  type="number"
                  min="0"
                  className="st-serial-req-input"
                  value={requiredQuantity}
                  onChange={(e) => setRequiredQuantity(e.target.value)}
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
                      <span className="st-step-badge">Loading serial numbers...</span>
                    )}
                    <button
                      type="button"
                      className="st-serial-clear-btn"
                      disabled={!selectedSerialItem || selectedSerialNumbers.length === 0}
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
                        <th>
                          <input
                            type="checkbox"
                            className="st-serial-checkbox"
                            aria-label="Select or unselect all serial numbers"
                            disabled={
                              !selectedSerialItem ||
                              serialDetailsLoading ||
                              filteredSerialNumbers.length === 0
                            }
                            checked={
                              Boolean(selectedSerialItem) &&
                              filteredSerialNumbers.length > 0 &&
                              filteredSerialNumbers.every((item) =>
                                selectedSerialNumbers.includes(item.DistNumber)
                              )
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                const visible = filteredSerialNumbers.map(
                                  (item) => item.DistNumber
                                );
                                setSelectedSerialNumbers((current) =>
                                  Array.from(new Set([...current, ...visible]))
                                );
                              } else {
                                const visibleSet = new Set(
                                  filteredSerialNumbers.map((item) => item.DistNumber)
                                );
                                setSelectedSerialNumbers((current) =>
                                  current.filter((serial) => !visibleSet.has(serial))
                                );
                              }
                            }}
                          />
                        </th>
                        <th>Serial No</th>
                        <th>Quantity</th>
                        <th>Warehouse</th>
                        <th>Aging Days</th>
                      </tr>
                    </thead>

                    <tbody>
                      {!selectedSerialItem && (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            Select an item from the first grid.
                          </td>
                        </tr>
                      )}

                      {selectedSerialItem && serialDetailsLoading && (
                        <tr>
                          <td colSpan={5} className="st-serial-empty">
                            Loading serial numbers...
                          </td>
                        </tr>
                      )}

                      {selectedSerialItem &&
                        !serialDetailsLoading &&
                        filteredSerialNumbers.map((item) => {
                          const checked = selectedSerialNumbers.includes(item.DistNumber);
                          const agingDays = item.InDate
                            ? Math.max(
                                0,
                                Math.floor(
                                  (Date.now() - new Date(item.InDate).getTime()) /
                                    (1000 * 60 * 60 * 24)
                                )
                              )
                            : "";

                          return (
                            <tr
                              key={`${item.SysNumber}-${item.DistNumber}`}
                              className={checked ? "is-selected" : undefined}
                              onClick={() => toggleSerialNumber(item.DistNumber)}
                            >
                              <td>
                                <input
                                  type="checkbox"
                                  className="st-serial-checkbox"
                                  checked={checked}
                                  aria-label={`Select serial ${item.DistNumber}`}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => toggleSerialNumber(item.DistNumber)}
                                />
                              </td>
                              <td style={{ fontWeight: 650 }}>{item.DistNumber}</td>
                              <td>{Number(item.Quantity).toFixed(2)}</td>
                              <td>{item.WhsCode}</td>
                              <td>{agingDays}</td>
                            </tr>
                          );
                        })}

                      {selectedSerialItem &&
                        !serialDetailsLoading &&
                        filteredSerialNumbers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="st-serial-empty">
                              No serial numbers found.
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi">
                  <span>Selected</span>
                  <strong>{selectedSerialNumbers.length}</strong>
                </div>
                <div className="st-serial-kpi is-allocated">
                  <span>Allocated</span>
                  <strong>{allocatedQuantity.toFixed(2)}</strong>
                </div>
                <div
                  className={`st-serial-kpi ${
                    balanceQuantity > 0 ? "is-pending" : "is-balanced"
                  }`}
                >
                  <span>Balance</span>
                  <strong>{balanceQuantity.toFixed(2)}</strong>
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
                  onClick={
                    isSelectedLineUpdated
                      ? () => setSerialPopupOpen(false)
                      : handleUpdateSerialAllocation
                  }
                >
                  <Icon name="check" size={15} />
                  {isSelectedLineUpdated ? "OK" : "UPDATE"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REMARKS & REFERENCE DIALOG */}
      {remarksPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Remarks and Reference"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setRemarksPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog ds-remarks-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="clipboard" size={19} />
                </div>
                <div>
                  <h4>Remarks &amp; Reference</h4>
                  <p>Optional reference number and damage stock transfer remarks</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Remarks & Reference popup"
                  onClick={() => setRemarksPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="ds-remarks-stack">
                <label className="form-field st-field">
                  <span>Reference</span>
                  <Input
                    value={reference}
                    disabled={areFieldsDisabled}
                    onChange={(event) => setReference(event.target.value)}
                    maxLength={100}
                    placeholder="Enter reference number"
                  />
                </label>

                <div className="st-remarks-wrap">
                  <label className="form-field st-field">
                    <span>Remarks</span>
                    <textarea
                      value={remarks}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setRemarks(event.target.value)}
                      rows={4}
                      maxLength={500}
                      placeholder="Add damage details, complaint summary, or transfer notes..."
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                {reference.trim() && (
                  <div className="st-serial-kpi is-allocated">
                    <span>Reference</span>
                    <strong>{reference.trim()}</strong>
                  </div>
                )}
                {brand && (
                  <div className="st-serial-kpi">
                    <span>Brand</span>
                    <strong>{brand}</strong>
                  </div>
                )}
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  onClick={() => setRemarksPopupOpen(false)}
                >
                  <Icon name="check" size={15} />
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FIND DAMAGE STOCK POPUP DIALOG */}
      {findPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            popupSource === "pending" ? "Pending Damage Stock" : "Find Damage Stock"
          }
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
                  <Icon name={popupSource === "pending" ? "clock" : "search"} size={18} />
                </div>
                <div>
                  <h4>
                    {popupSource === "pending"
                      ? "Pending Damage Stock"
                      : "Find Damage Stock"}
                  </h4>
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
                  aria-label="Close Find Damage Stock popup"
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
                        placeholder="Search DocNum, DocEntry, supplier, warehouse, series..."
                        value={findSearchQuery}
                        onChange={(event) => setFindSearchQuery(event.target.value)}
                        onKeyDown={(event) => {
                          if (filteredFindResults.length === 0) return;
                          const idx = filteredFindResults.findIndex(
                            (r) => r.docEntry === selectedFindDocEntry
                          );
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            const next = filteredFindResults[(idx + 1) % filteredFindResults.length];
                            if (next) setSelectedFindDocEntry(next.docEntry);
                          } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            const prev =
                              filteredFindResults[
                                (idx - 1 + filteredFindResults.length) % filteredFindResults.length
                              ];
                            if (prev) setSelectedFindDocEntry(prev.docEntry);
                          } else if (event.key === "Enter" && selectedFindDocEntry) {
                            event.preventDefault();
                            void handleConfirmFindSelection();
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
                        <th>Supplier Code</th>
                        <th>Supplier Name</th>
                        <th>From Whs</th>
                        <th>To Whs</th>
                        <th>Series</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFindResults.map((item) => {
                        const isSelected = selectedFindDocEntry === item.docEntry;
                        return (
                          <tr
                            key={`${item.docEntry}-${item.docNum}`}
                            className={isSelected ? "is-selected" : undefined}
                            onClick={() => setSelectedFindDocEntry(item.docEntry)}
                            onDoubleClick={() =>
                              handleConfirmFindSelection(item.docEntry)
                            }
                          >
                            <td>
                              <input
                                type="radio"
                                name="findDamageStockSelection"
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
                            <td>{formatPopupDisplayDate(item.docDate)}</td>
                            <td title={item.supplierCode}>{item.supplierCode || "-"}</td>
                            <td title={item.supplierName}>{item.supplierName || "-"}</td>
                            <td>{item.fromWhs}</td>
                            <td>{item.toWhs}</td>
                            <td>{item.seriesName || "-"}</td>
                          </tr>
                        );
                      })}
                      {!filteredFindResults.length && (
                        <tr>
                          <td colSpan={9} className="st-serial-empty">
                            No damage stock records found.
                          </td>
                        </tr>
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
                  onClick={() => handleConfirmFindSelection()}
                >
                  <Icon name="check" size={15} />
                  {findResponseLoading ? "Loading..." : "OK"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
