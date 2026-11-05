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

type SalesInvoiceFormProps = {
      kind: "invoice" | "sales-order" | "sales-quotation";
  currentDate: string;
  existingOrders: BusinessTransaction[];
  onCancel: () => void;
  onFindOrder: (order: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
}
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
export function SalesInvoiceForm({
  kind,
  currentDate,
  existingOrders,
  onCancel,
  onFindOrder,
  onSave,
}: SalesInvoiceFormProps) {
      const [customerCodeSearch, setCustomerCodeSearch] = useState("");
      const [customerCodeSuggestions, setCustomerCodeSuggestions] = useState<CustomerCode[]>([]);
      const [customerCodeLoading, setCustomerCodeLoading] = useState(false);
      const [showCustomerCodeSuggestions, setShowCustomerCodeSuggestions] = useState(false);
      const [selectedCustomerCode, setSelectedCustomerCode] = useState("");
      const [showCustomerDetailsModal, setShowCustomerDetailsModal] = useState(false);
      const [customerBalanceValue, setCustomerBalanceValue] = useState("0");
      const [customerDetailsLoading, setCustomerDetailsLoading] = useState(false);
      const [customerDetailsError, setCustomerDetailsError] = useState("");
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

}