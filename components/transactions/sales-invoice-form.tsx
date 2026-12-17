
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import type { CreateBusinessTransactionInput } from "@/types/pos";
import {
    getCustomerCodes,
    getCustomerDetails,
    type SalesInvoiceCustomerDetails,
    type GSTTypeOption,
    type PlaceOfSupplyOption,
    searchItems,
    TaxCodeOption,
    FinanceTypeOption,
} from "@/services/api";
import { API_ROUTES } from "@/constants/api-routes";
import { getDeliveryWarehouses, type DeliveryWarehouse } from "@/services/common-api";

interface CustomerCodeOption {
    custId: string;
}

function normalizeCustomerDetails(value: unknown): SalesInvoiceCustomerDetails {
    const raw = (value ?? {}) as Record<string, unknown>;

    const read = (camel: string, pascal: string): string | null => {
        const result = raw[camel] ?? raw[pascal];
        return result === null || result === undefined ? null : String(result);
    };

    const balanceValue = raw.balance ?? raw.Balance;
    const balance =
        balanceValue === null || balanceValue === undefined || balanceValue === ""
            ? 0
            : Number(balanceValue);

    return {
        CardCode: read("cardCode", "CardCode") ?? "",
        CardName: read("cardName", "CardName") ?? "",
        County: read("county", "County"),
        Street: read("street", "Street"),
        Block: read("block", "Block"),
        ZipCode: read("zipCode", "ZipCode"),
        PANNo: read("panNo", "PANNo"),
        GSTinNo: read("gsTinNo", "GSTinNo"),
        GSTType: read("gstType", "GSTType"),
        PlaceSupply: read("placeSupply", "PlaceSupply"),
        City: read("city", "City"),
        State: read("state", "State"),
        Country: read("country", "Country"),
        Balance: Number.isFinite(balance) ? balance : 0,
    };
}
interface InvoiceList {
    rowId: string;
    docEntry: string;
    docNum: string;
}
interface SalesInvoicePageProps {
    currentDate: string;
    userId: string;
    onCancel: () => void;
    onSave: (input: CreateBusinessTransactionInput) => void | Promise<void>;
}

export default function SalesInvoicePage({
    currentDate,
    userId,
    onCancel,
    onSave,
}: SalesInvoicePageProps) {
    const [customerCode, setCustomerCode] = useState("");
    const searchRequestId = useRef(0);
    const selectedCustomerCodeRef = useRef("");

    const [customerDetails, setCustomerDetails] =
        useState<SalesInvoiceCustomerDetails | null>(null);

    const [invoiceDate, setInvoiceDate] = useState(currentDate);
    const [amount, setAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("Cash");
    const [notes, setNotes] = useState("");
    const [transType, setTransType] = useState("");
    const [invoiceList, setInvoiceList] = useState<InvoiceList[]>([]);
    // Item search UI state. API integration can be added without changing this layout.
    const [itemSearchBy, setItemSearchBy] = useState("Item");
    const [itemSearchText, setItemSearchText] = useState("");
    const [showItemDropdown, setShowItemDropdown] = useState(false);
    const [itemSuggestions, setItemSuggestions] = useState<any[]>([]);
    const [searchingItems, setSearchingItems] = useState(false);
    const [loadingSelectedItem, setLoadingSelectedItem] = useState(false);
    const [itemSelectionError, setItemSelectionError] = useState("");
    const itemRequestId = useRef(0);
    const [selectedSalesEmployee, setSelectedSalesEmployee] = useState("");
    const [taxCode, setTaxCode] = useState<TaxCodeOption[]>([]);
    const [financeType, setFinanceType] = useState<FinanceTypeOption[]>([]);
    const [creditType, setCreditType] = useState<string[]>([]);
    const [approvalList, setApprovalList] = useState<string[]>([]);
    type InvoiceItemRow = Record<string, any> & {
        code: string;
        description: string;
        quantity: number;
        price: number;
    };
    // const [salesEmployees, setSalesEmployees] = useState<
    //     Array<{ Code: string; Name: string }>
    // >([]);
    const [salesEmployees, setSalesEmployees] = useState<string[]>([])
    const [insType, setInsType] = useState<string[]>([]);
    const [deliveryWarehouses, setDeliveryWarehouses] = useState<DeliveryWarehouse[]>([]);
    const [selectedItems, setSelectedItems] = useState<InvoiceItemRow[]>([]);

    const handleUpdateItemField = (rowIndex: number, key: string, value: unknown) => {
        setSelectedItems((previous) =>
            previous.map((row, index) => {
                if (index !== rowIndex) return row;
                const updated: InvoiceItemRow = { ...row, [key]: value };
                if (key === "Quantity" || key === "quantity") {
                    const qty = Number(value) || 0;
                    updated.quantity = qty;
                    updated.Quantity = qty;
                }
                return updated;
            })
        );
    };
    const invoiceVisibleColumnDefinitions = [
        { key: "chkwrty", label: "Warranty", aliases: ["chkwrty", "Warranty", "BaseItem"] },
        { key: "SalesEmployee", label: "Sales Employee", aliases: ["SalesEmployee", "salesEmployee"] },
        { key: "DONum", label: "DO Number", aliases: ["DONum", "DONumber", "doNum"] },
        { key: "btnView", label: "View", aliases: ["btnView", "View"] },
        { key: "InvoiceNumber", label: "Invoice Number", aliases: ["InvoiceNumber", "invoiceNumber"] },
        { key: "InsAmt", label: "Insurance Amount", aliases: ["InsAmt", "insAmt"] },
        { key: "InvDE", label: "Invoice Details", aliases: ["InvDE", "invDE"] },
        { key: "SITypeCmb", label: "Invoice Type", aliases: ["SITypeCmb", "SIType", "siTypeCmb"] },
        { key: "DelWarehouse", label: "Delivery Warehouse", aliases: ["DelWarehouse", "DeliveryWarehouse", "delWarehouse"] },
        { key: "Description", label: "Description", aliases: ["Description", "ItemName", "ItemDescription", "description"] },
        { key: "MRP", label: "MRP", aliases: ["MRP", "mrp"] },
        { key: "Price", label: "Floor Price", aliases: ["Price", "price", "UnitPrice"] },
        { key: "AgeDays", label: "Age Days", aliases: ["AgeDays", "ageDays"] },
        { key: "Cumulative", label: "Cumulative", aliases: ["Cumulative", "cumulative"] },
        { key: "Quantity", label: "Quantity", aliases: ["Quantity", "quantity"] },
        { key: "InStock", label: "In Stock", aliases: ["InStock", "Instock", "inStock"] },
        { key: "BranchStock", label: "Branch Stock", aliases: ["BranchStock", "Branchstock", "branchStock"] },
        { key: "FreeText", label: "Free Text", aliases: ["FreeText", "freeText"] },
    ];

    const getItemColumnSourceKey = (row: InvoiceItemRow, key: string) => {
        const definition = invoiceVisibleColumnDefinitions.find((column) => column.key === key);
        const aliases = definition?.aliases ?? [key];
        const rowKeys = Object.keys(row);
        return aliases.find((alias) => rowKeys.some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase()))
            ?? rowKeys.find((rowKey) => rowKey.toLowerCase() === key.toLowerCase());
    };

    const itemGridColumns = useMemo(() => {
        const firstRow = selectedItems[0];
        if (!firstRow) return ["Description", "MRP", "Price", "AgeDays", "Cumulative", "Quantity", "InStock", "BranchStock"];

        return invoiceVisibleColumnDefinitions
            .filter((column) => {
                // Keep only columns actually supplied by the item-details API.
                // Product/LineId/Tax/Discount and other legacy-hidden fields never appear here.
                return column.aliases.some((alias) =>
                    Object.keys(firstRow).some((rowKey) => rowKey.toLowerCase() === alias.toLowerCase())
                );
            })
            .map((column) => column.key);
    }, [selectedItems]);

    const getItemColumnLabel = (key: string) =>
        invoiceVisibleColumnDefinitions.find((column) => column.key === key)?.label ?? key;

    const getItemColumnValue = (row: InvoiceItemRow, key: string) => {
        const sourceKey = getItemColumnSourceKey(row, key);
        const value = sourceKey ? row[sourceKey] : undefined;
        if (value === null || value === undefined || value === "") return "—";
        if (typeof value === "boolean") return value ? "Yes" : "No";
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
    };

    const handleDeleteItem = (rowIndex: number) => {
        setActiveItemIndex((current) => {
            if (current === null) return null;
            if (current === rowIndex) return null;
            return current > rowIndex ? current - 1 : current;
        });
        setSelectedItems((previous) =>
            previous.filter((_, index) => index !== rowIndex)
        );
    };

    const [gstTypes, setGstTypes] = useState<GSTTypeOption[]>([]);
    const [placeOfSupplyOptions, setPlaceOfSupplyOptions] = useState<PlaceOfSupplyOption[]>([]);
    const [selectedGSTType, setSelectedGSTType] = useState("");
    const [selectedPlaceOfSupply, setSelectedPlaceOfSupply] = useState("");
    const [loadingDropdowns, setLoadingDropdowns] = useState(false);
    const [dropdownError, setDropdownError] = useState("");

    const [suggestions, setSuggestions] = useState<CustomerCodeOption[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const [searching, setSearching] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [customerError, setCustomerError] = useState("");
    const [saving, setSaving] = useState(false);
    const [showCustomerDetails, setShowCustomerDetails] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
    const [showInvoiceListModal, setShowInvoiceListModal] = useState(false);
    const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
    const [selectedInvoiceRow, setSelectedInvoiceRow] = useState<InvoiceList | null>(null);
    const [customerBalance, setCustomerBalance] = useState<number | null>(null);
    const [discountPercent, setDiscountPercent] = useState("");
    const [discountAmount, setDiscountAmount] = useState("");
    const [roundingAmount, setRoundingAmount] = useState("");
    const [totalFinanceDP, setTotalFinanceDP] = useState("");
    const [tcsAmount, setTcsAmount] = useState("");

    const invoiceSummary = useMemo(() => {
        let totalBeforeDiscount = 0;
        let itemDiscount = 0;
        let totalTax = 0;

        selectedItems.forEach((row) => {
            const qty = Number(row.Quantity ?? row.quantity ?? 1) || 1;
            const unitPrice = Number(row.Price ?? row.price ?? row.UnitPrice ?? row.MRP ?? 0) || 0;
            const rawLine = Number(row.LineTotal ?? row.lineTotal ?? row.Cumulative ?? row.cumulative);
            const rowLine = Number.isFinite(rawLine) && rawLine > 0 ? rawLine : unitPrice * qty;
            const rowDiscount = Number(row.Discount ?? row.discount ?? row.DiscountAmt ?? row.ExDisc ?? 0) || 0;
            const rowTax = Number(row.Tax ?? row.tax ?? row.TaxAmount ?? row.taxAmount ?? row.GST ?? 0) || 0;

            totalBeforeDiscount += rowLine;
            itemDiscount += rowDiscount;
            totalTax += rowTax;
        });

        const pct = Number(discountPercent);
        const manualDisc = Number(discountAmount);
        const effectiveDiscount =
            discountPercent !== "" && Number.isFinite(pct)
                ? (totalBeforeDiscount * pct) / 100
                : discountAmount !== "" && Number.isFinite(manualDisc)
                    ? manualDisc
                    : itemDiscount;

        const netBeforeRounding = Math.max(0, totalBeforeDiscount - effectiveDiscount + totalTax);
        const autoRounding = selectedItems.length > 0 ? Math.round(netBeforeRounding) - netBeforeRounding : 0;
        const manualRounding = Number(roundingAmount);
        const effectiveRounding =
            roundingAmount !== "" && Number.isFinite(manualRounding) ? manualRounding : autoRounding;

        const tcs = Number(tcsAmount) || 0;
        const grandTotal = Math.max(0, netBeforeRounding + effectiveRounding + tcs);

        return {
            totalBeforeDiscount,
            effectiveDiscount,
            totalTax,
            effectiveRounding,
            grandTotal,
        };
    }, [selectedItems, discountPercent, discountAmount, roundingAmount, tcsAmount]);

    useEffect(() => {
        if (selectedItems.length > 0) {
            setAmount(invoiceSummary.grandTotal.toFixed(2));
        }
    }, [selectedItems.length, invoiceSummary.grandTotal]);
    const getOptionCode = (
        value: string | null | undefined,
        options: Array<{ Code: string; Name: string }>,
    ) => {
        if (!value) return "";
        const normalized = value.trim().toLowerCase();
        const match = options.find(
            (option) =>
                option.Code.trim().toLowerCase() === normalized ||
                option.Name.trim().toLowerCase() === normalized,
        );
        return match?.Code ?? "";
    };

    const getOptionName = (
        code: string,
        options: Array<{ Code: string; Name: string }>,
    ) => options.find((option) => option.Code === code)?.Name ?? code;
    const [searchText, setSearchText] = useState("");

    useEffect(() => {
        const text = searchText.trim();
        const requestId = ++itemRequestId.current;

        if (text.length < 2) {
            setItemSuggestions([]);
            setShowItemDropdown(false);
            setSearchingItems(false);
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            try {
                setSearchingItems(true);
                setItemSelectionError("");

                const response = await searchItems({
                    SearchText: text,
                    SearchType: itemSearchBy,
                    Operation: "ADD",
                    RegMode: "",
                    BranchCode: "",
                    OfferApplicable: false,
                    HasBaseKey: false,
                    ARInvId: "",
                });

                if (cancelled || requestId !== itemRequestId.current) return;

                console.log("Item Search Response:", response.data);
                const result = response.data?.data ?? [];
                const rows = Array.isArray(result)
                    ? result.map((item: any) => ({
                        code: String(item.code ?? item.ItemCode ?? item.itemCode ?? ""),
                        description: String(item.desc ?? item.ItemName ?? item.itemName ?? item.description ?? ""),
                        price: Number(item.price ?? item.Price ?? 0),
                    })).filter((item: any) => item.code)
                    : [];

                setItemSuggestions(rows);
                setShowItemDropdown(true);
            } catch (error) {
                if (cancelled || requestId !== itemRequestId.current) return;
                console.error("Item Search Error:", error);
                setItemSuggestions([]);
                setShowItemDropdown(true);
            } finally {
                if (!cancelled && requestId === itemRequestId.current) {
                    setSearchingItems(false);
                }
            }
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [searchText, itemSearchBy]);

    const handleSelectItem = async (item: any) => {
        const cardCode = customerDetails?.CardCode?.trim();

        if (!cardCode) {
            setItemSelectionError("Select a customer before adding an item.");
            setShowItemDropdown(false);
            return;
        }

        const requestId = ++itemRequestId.current;

        setLoadingSelectedItem(true);
        setItemSelectionError("");

        try {
            const requestData = {
                ProductCode: item.code,
                HeaderPriceDiff: 0,

                DocumentMode: "SalesInvoice",
                ItemSearchMode: "Normal",
                StIT: "",

                CustomerCode: customerDetails?.CardCode ?? "",
                CustomerName: customerDetails?.CardName ?? "",
                Mobile: "",

                Address: customerDetails?.County ?? "",
                Street: customerDetails?.Street ?? "",
                City: customerDetails?.City ?? "",
                ZipCode: customerDetails?.ZipCode ?? "",
                PlaceOfSupply: customerDetails?.PlaceSupply ?? "",
                GSTIN: customerDetails?.GSTinNo ?? "",
                GSTType: customerDetails?.GSTType ?? "",
                PAN: customerDetails?.PANNo ?? "",

                UserId: "1",
                BranchCode: "VAKM",
                DatabaseName: "",
                CurrentUser: "",
                CurrentPassword: "",

                RowIndex: -1,
                ExistingRows: selectedItems,
            };

            console.log("Item Details Request:", requestData);
            console.log("json", JSON.stringify(requestData));
            debugger;
            const response = await axios.post(
                `${API_ROUTES.SalesInvoice.GetItemDetails}`,
                requestData
            );

            if (requestId !== itemRequestId.current) return;

            console.log("Item Details Response:", response.data);

            let result: any = response.data;

            for (let i = 0; i < 5; i++) {
                if (Array.isArray(result)) break;

                if (result && typeof result === "object") {
                    const nested =
                        result.data ??
                        result.Data ??
                        result.result ??
                        result.Result;

                    if (nested === undefined || nested === result) break;

                    result = nested;
                } else {
                    break;
                }
            }

            const rows = Array.isArray(result)
                ? result
                : result?.rows ??
                result?.Rows ??
                result?.itemDetails ??
                result?.ItemDetails ??
                [];

            if (!Array.isArray(rows) || rows.length === 0) {
                throw new Error(
                    result?.message ??
                    result?.Message ??
                    "No item details returned from the API."
                );
            }

            const newRows = rows.map((detail: any) => {
                const itemCode = String(
                    detail.ItemCode ??
                    detail.itemCode ??
                    detail.code ??
                    item.code
                );

                const itemName = String(
                    detail.ItemName ??
                    detail.itemName ??
                    detail.ItemDescription ??
                    detail.description ??
                    item.description
                );

                const unitPrice = Number(
                    detail.Price ??
                    detail.price ??
                    detail.UnitPrice ??
                    detail.unitPrice ??
                    detail.PriceAfterVAT ??
                    detail.priceAfterVAT ??
                    item.price ??
                    0
                );

                return {
                    ...detail,
                    code: itemCode,
                    description: itemName,
                    TaxCode: detail.TaxCode ?? detail.taxCode ?? "",
                    quantity: Number(
                        detail.Quantity ?? detail.quantity ?? 1
                    ) || 1,
                    price: Number.isFinite(unitPrice) ? unitPrice : 0,
                };
            });

            setSelectedItems((previous) => {
                const updatedRows = [...previous];

                newRows.forEach((newRow: any) => {
                    const existingIndex = updatedRows.findIndex(
                        (row: any) => row.code === newRow.code
                    );

                    if (existingIndex >= 0) {
                        updatedRows[existingIndex] = {
                            ...updatedRows[existingIndex],
                            quantity:
                                Number(updatedRows[existingIndex].quantity || 0) +
                                Number(newRow.quantity || 1),
                        };
                    } else {
                        updatedRows.push(newRow);
                    }
                });

                return updatedRows;
            });

            setItemSearchText("");
            setSearchText("");
            setItemSuggestions([]);
            setShowItemDropdown(false);

        } catch (error: any) {
            console.error("Item Details API Error:", error);

            setItemSelectionError(
                error?.response?.data?.message ??
                error?.response?.data?.Message ??
                error?.message ??
                "Unable to load item details."
            );
        } finally {
            if (requestId === itemRequestId.current) {
                setLoadingSelectedItem(false);
            }
        }
    };

    useEffect(() => {
        const id = userId?.trim();
        if (!id) {
            setDropdownError("Logged-in user ID is missing. GST Type and Place of Supply cannot be loaded.");
            return;
        }
        let cancelled = false;
        setLoadingDropdowns(true);
        setDropdownError("");

        const loadDropdowns = async () => {
            try {
                const [gstResponse, placeResponse, salesEmpResponse, taxCodeResponse, warehouseRows, insTypeResponse, invoiceListResponse, financeTypeResponse, creditTypeResponse, approvalListResponse] = await Promise.all([
                    axios.get(`${API_ROUTES.getGSTType}/${encodeURIComponent(id)}`),
                    axios.get(`${API_ROUTES.getPlaceOfSupply}/${encodeURIComponent(id)}`),
                    axios.post(API_ROUTES.getSalesEmployee, { userId: id, soAdd: "", copyFlag: "", regMode: "Invoice", }),
                    axios.get(`${API_ROUTES.getTaxCode}/${encodeURIComponent(id)}`),
                    axios.get(API_ROUTES.getDeliveryWarehouses, {
                        params: {
                            documentType: "SalesInvoice",
                            userId: id
                        }
                    }),
                    axios.get(`${API_ROUTES.getInsType}`),
                    axios.post(`${API_ROUTES.SalesInvoice.GetInvoiceList}`, {
                        RowId: "0",
                        UserId: id
                    }),
                    axios.get(`${API_ROUTES.getFinanceList}`),
                    axios.get(`${API_ROUTES.getCreditType}`),
                    axios.get(`${API_ROUTES.getApprovalList}?userId=${encodeURIComponent(id)}`)
                ]);

                if (cancelled) return;

                const unwrapRows = (responseData: unknown): Array<{ Code: string; Name: string }> => {
                    let value: any = responseData;

                    for (let i = 0; i < 3; i++) {
                        if (Array.isArray(value)) break;

                        if (value && typeof value === "object") {
                            value = value.data ?? value.Data ?? value.result ??
                                value.Result ?? value.items ?? value.Items ?? value;
                        } else break;
                    }

                    if (!Array.isArray(value)) return [];

                    return value.map((item: any) => ({
                        Code: String(item.Code ?? item.code ?? item.value ?? item.Value ?? "").trim(),
                        Name: String(item.Name ?? item.name ?? item.description ?? item.Description ?? "").trim(),
                    })).filter(item => item.Code && item.Name);
                };

                setGstTypes(unwrapRows(gstResponse.data));
                setPlaceOfSupplyOptions(unwrapRows(placeResponse.data));
                console.log("sales employee", salesEmpResponse.data);
                // Sales Employee
                setSalesEmployees(
                    (salesEmpResponse.data?.data ?? []).map(
                        (employee: { SlpName: string }) => employee.SlpName
                    )
                );
                const insuranceTypes = Array.isArray(insTypeResponse.data)
                    ? insTypeResponse.data
                    : Array.isArray(insTypeResponse.data?.data)
                        ? insTypeResponse.data.data
                        : [];

                setInsType(
                    insuranceTypes
                        .map((type: any) => String(type).trim())
                        .filter((type: string) => type !== "")
                );
                setApprovalList(approvalListResponse.data.data);
                setInvoiceList(Array.isArray(invoiceListResponse.data) ? invoiceListResponse.data : []);
                //setInsType((insTypeResponse.data?.data ?? []).map((insType: { Type: string }) => insType.Type));
                setTaxCode(Array.isArray(taxCodeResponse.data?.data) ? taxCodeResponse.data.data : []);
                setFinanceType(Array.isArray(financeTypeResponse.data?.data) ? financeTypeResponse.data?.data : []);
                setDeliveryWarehouses(
                    Array.isArray(warehouseRows.data) ? warehouseRows.data : []
                );
                 const creditType = Array.isArray(creditTypeResponse.data)
                    ? creditTypeResponse.data
                    : Array.isArray(creditTypeResponse.data?.data)
                        ? creditTypeResponse.data.data
                        : [];

                setCreditType(
                    creditType
                        .map((type: any) => String(type).trim())
                        .filter((type: string) => type !== "")
                )

            } catch (error) {
                if (cancelled) return;

                console.error("Dropdown API error:", error);

                setDropdownError(
                    axios.isAxiosError(error)
                        ? (error.response?.data?.message || error.message)
                        : "Unable to load dropdown details."
                );
            } finally {
                if (!cancelled) setLoadingDropdowns(false);
            }
        };

        void loadDropdowns();
        return () => { cancelled = true; };
    }, [userId]);

    useEffect(() => {
        setSelectedGSTType(
            customerDetails
                ? getOptionCode(customerDetails.GSTType, gstTypes)
                : "",
        );
        setSelectedPlaceOfSupply(
            customerDetails
                ? getOptionCode(customerDetails.PlaceSupply, placeOfSupplyOptions)
                : "",
        );
    }, [customerDetails, gstTypes, placeOfSupplyOptions]);

    const canSave = useMemo(
        () =>
            Boolean(
                customerCode &&
                customerDetails?.CardCode &&
                invoiceDate &&
                Number(amount) > 0 &&
                !saving
            ),
        [customerCode, customerDetails, invoiceDate, amount, saving]
    );
    useEffect(() => {
        if (gstTypes.length > 0 && !selectedGSTType) {
            setSelectedGSTType(gstTypes[0].Code);
        }
    }, [gstTypes, selectedGSTType]);
    useEffect(() => {
        const searchText = customerCode.trim();

        if (
            searchText.length < 2 ||
            selectedCustomerCodeRef.current.toLowerCase() === searchText.toLowerCase() ||
            customerDetails?.CardCode?.toLowerCase() === searchText.toLowerCase()
        ) {
            setSuggestions([]);
            setShowDropdown(false);
            setSearching(false);
            return;
        }

        let cancelled = false;
        const requestId = ++searchRequestId.current;

        const timer = window.setTimeout(async () => {
            setSearching(true);
            setCustomerError("");

            try {
                const response = await getCustomerCodes(searchText, "SalesInvoice");

                if (cancelled || requestId !== searchRequestId.current) return;

                let responseRows: any = response;
                for (let i = 0; i < 3; i++) {
                    if (Array.isArray(responseRows)) break;
                    responseRows = responseRows?.data ?? responseRows?.Data ?? responseRows?.result ?? responseRows?.Result ?? responseRows?.items ?? responseRows?.Items;
                }
                const rows: CustomerCodeOption[] = (Array.isArray(responseRows) ? responseRows : [])
                    .map((row: any) => ({
                        custId: String(row.custId ?? row.CustId ?? row.cardCode ?? row.CardCode ?? row.customerCode ?? row.CustomerCode ?? "").trim(),
                    }))
                    .filter((row) => row.custId.length > 0);

                setSuggestions(rows);
                setShowDropdown(true);
                setActiveIndex(-1);

                if (rows.length === 0) {
                    setCustomerError("No matching customers found.");
                }
            } catch (error) {
                if (cancelled || requestId !== searchRequestId.current) return;

                setSuggestions([]);
                setShowDropdown(true);
                setCustomerError(
                    error instanceof Error
                        ? error.message
                        : "Unable to search customers."
                );
            } finally {
                if (!cancelled && requestId === searchRequestId.current) {
                    setSearching(false);
                }
            }
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [customerCode, customerDetails?.CardCode]);

    const handleCustomerSearch = (value: string) => {
        searchRequestId.current += 1;

        selectedCustomerCodeRef.current = "";
        setCustomerCode(value);
        setCustomerDetails(null);
        setSelectedGSTType("");
        setSelectedPlaceOfSupply("");
        setCustomerError("");
        setSuggestions([]);
        setActiveIndex(-1);
        setShowDropdown(value.trim().length >= 2);
    };

    const handleSelectCustomer = async (customer: CustomerCodeOption) => {
        searchRequestId.current += 1;
        const requestId = searchRequestId.current;

        const selectedCode = customer.custId;
        selectedCustomerCodeRef.current = selectedCode;

        setSuggestions([]);
        setShowDropdown(false);
        setSearching(false);
        setActiveIndex(-1);
        setCustomerError("");
        setCustomerCode(selectedCode);
        setLoadingDetails(true);
        setCustomerDetails(null);

        try {
            const details = await getCustomerDetails(selectedCode);

            if (requestId !== searchRequestId.current) return;

            const normalizedDetails = normalizeCustomerDetails(details);

            setCustomerDetails(normalizedDetails);
            await loadCustomerBalance(selectedCode);
            setCustomerError("");
        } catch (error) {
            if (requestId !== searchRequestId.current) return;

            setCustomerDetails(null);
            setCustomerError(
                error instanceof Error
                    ? error.message
                    : "Unable to retrieve customer details."
            );
        } finally {
            if (requestId === searchRequestId.current) {
                setLoadingDetails(false);
            }
        }
    };

    const loadCustomerBalance = async (custCode: string) => {
        try {
            const response = await axios.post(`${API_ROUTES.apiBaseUrl}/api/Common/GetCustomerBalance`, { custCode });
            setCustomerBalance(response.data.balance);
        }
        catch (error: any) {

        }
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Escape") {
            setShowDropdown(false);
            return;
        }

        if (!showDropdown || suggestions.length === 0) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((previous) =>
                previous < suggestions.length - 1 ? previous + 1 : 0
            );
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((previous) =>
                previous > 0 ? previous - 1 : suggestions.length - 1
            );
        } else if (event.key === "Enter") {
            event.preventDefault();

            if (activeIndex >= 0) {
                void handleSelectCustomer(suggestions[activeIndex]);
            } else if (suggestions.length === 1) {
                void handleSelectCustomer(suggestions[0]);
            }
        }
    };

    const handleClear = () => {
        searchRequestId.current += 1;

        selectedCustomerCodeRef.current = "";
        setCustomerCode("");
        setCustomerDetails(null);
        setSelectedGSTType("");
        setSelectedPlaceOfSupply("");
        setSuggestions([]);
        setShowDropdown(false);
        setActiveIndex(-1);
        setCustomerError("");
        setLoadingDetails(false);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!canSave) return;

        setSaving(true);

        try {
            await onSave({
                party: customerDetails?.CardName ?? customerCode,
                amount: Number(amount),
                date: invoiceDate,
                reference: paymentMethod,
                details: [
                    `Customer Code: ${customerCode}`,
                    customerDetails?.GSTinNo
                        ? `GSTIN: ${customerDetails.GSTinNo}`
                        : "",
                    customerDetails?.PANNo
                        ? `PAN: ${customerDetails.PANNo}`
                        : "",
                    selectedGSTType
                        ? `GST Type: ${getOptionName(selectedGSTType, gstTypes)}`
                        : "",
                    selectedPlaceOfSupply
                        ? `Place of Supply: ${getOptionName(selectedPlaceOfSupply, placeOfSupplyOptions)}`
                        : "",
                    transType
                        ? `Trans. Type: ${transType}`
                        : "",
                    notes.trim(),
                ]
                    .filter(Boolean)
                    .join(" | "),
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="si-page">
            <form className="si-form" onSubmit={handleSubmit}>
                {/* CUSTOMER DETAILS - SEPARATE PANEL */}
                <section className="si-main-panel si-customer-panel si-customer-ribbon">

                    <div className="si-customer-grid">
                        <div className="si-field">
                            <label htmlFor="si-customer-code">
                                Customer Code <span className="si-required">*</span>
                            </label>

                            <div className="si-search-wrapper">
                                <div className="si-input-wrapper">
                                    <svg
                                        className="si-search-icon"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        width="18"
                                        height="18"
                                        aria-hidden="true"
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m16 16 4 4" />
                                    </svg>

                                    <input
                                        id="si-customer-code"
                                        type="text"
                                        value={customerCode}
                                        onChange={(event) =>
                                            handleCustomerSearch(event.target.value)
                                        }
                                        onFocus={() => {
                                            if (customerCode.trim().length >= 2) {
                                                setShowDropdown(true);
                                            }
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Enter customer code..."
                                        autoComplete="off"
                                        required
                                    />

                                    {customerCode && (
                                        <button
                                            type="button"
                                            className="si-clear-btn"
                                            onClick={handleClear}
                                            title="Clear customer"
                                            aria-label="Clear customer"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {showDropdown && (
                                    <div className="si-dropdown">
                                        {searching ? (
                                            <div className="si-no-results">
                                                <strong>Searching customers...</strong>
                                            </div>
                                        ) : suggestions.length > 0 ? (
                                            <>
                                                <div className="si-dropdown-heading">
                                                    Matching Customers
                                                    <span>{suggestions.length}</span>
                                                </div>

                                                {suggestions.map((customer, index) => (
                                                    <button
                                                        type="button"
                                                        key={customer.custId}
                                                        className={`si-dropdown-item ${activeIndex === index
                                                            ? "si-dropdown-active"
                                                            : ""
                                                            }`}
                                                        onPointerDown={(event) => {
                                                            event.preventDefault();
                                                            void handleSelectCustomer(customer);
                                                        }}
                                                    >
                                                        <div className="si-customer-avatar">
                                                            {customer.custId
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </div>

                                                        <div className="si-dropdown-details">
                                                            <strong>{customer.custId}</strong>
                                                            <span>Customer code</span>
                                                        </div>

                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            width="17"
                                                            height="17"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="m9 18 6-6-6-6" />
                                                        </svg>
                                                    </button>
                                                ))}
                                            </>
                                        ) : (
                                            <div className="si-no-results">
                                                <div className="si-no-results-icon">⌕</div>
                                                <strong>
                                                    {customerError || "No customers found"}
                                                </strong>
                                                <span>
                                                    Search using a valid SAP customer code.
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-name">Customer Name</label>
                            <input
                                id="si-customer-name"
                                value={customerDetails?.CardName ?? ""}
                                readOnly
                                placeholder={
                                    loadingDetails
                                        ? "Loading customer..."
                                        : "Customer Name..."
                                }
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-mobile">Mobile Number</label>
                            <input
                                id="si-customer-mobile"
                                value={customerDetails?.County ?? ""}
                                readOnly
                                placeholder="Mobile No..."
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-place-of-supply">Place of Supply</label>
                            <select
                                id="si-place-of-supply"
                                value={selectedPlaceOfSupply}
                                onChange={(event) => setSelectedPlaceOfSupply(event.target.value)}
                                disabled={loadingDropdowns || placeOfSupplyOptions.length === 0}
                            >
                                <option value="">
                                    {loadingDropdowns ? "Loading..." : "Select Place of Supply"}
                                </option>
                                {placeOfSupplyOptions.map((option) => (
                                    <option key={option.Code} value={option.Code}>
                                        {option.Name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-gst-type">GST Type</label>
                            <select
                                id="si-gst-type"
                                value={selectedGSTType}
                                onChange={(event) => setSelectedGSTType(event.target.value)}
                                disabled={loadingDropdowns || gstTypes.length === 0}
                            >
                                <option value="">
                                    {loadingDropdowns ? "Loading..." : "Select GST Type"}
                                </option>
                                {gstTypes.map((option) => (
                                    <option key={option.Code} value={option.Code}>
                                        {option.Name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-customer-balance">Customer Balance</label>
                            <input
                                id="si-customer-balance"
                                value={customerDetails ? Number(customerDetails.Balance ?? 0).toFixed(2) : ""}
                                readOnly
                                placeholder="Customer balance"
                                className="si-readonly-input"
                            />
                        </div>

                        <div className="si-field">
                            <label htmlFor="si-trans-type">Trans. Type</label>
                            <select
                                id="si-trans-type"
                                value={transType}
                                onChange={(event) => setTransType(event.target.value)}
                            >
                                <option value="GA">GST Tax Invoice</option>
                                <option value="BS">Bill Of Supply</option>
                                <option value="GD">GST Debit Memo</option>
                            </select>
                        </div>

                        {/* VIEW DETAILS BUTTON BESIDE CUSTOMER FIELDS */}
                        <div className="si-customer-action-field">
                            {customerDetails && (
                                <button
                                    type="button"
                                    className="si-view-details-btn"
                                    onClick={() => setShowCustomerDetails(true)}
                                >
                                    View Customer Details
                                    <span aria-hidden="true">↗</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {customerError && !showDropdown && !customerDetails && (
                        <div className="si-field-hint" role="alert">
                            {customerError}
                        </div>
                    )}
                    {dropdownError && (
                        <div className="si-field-hint" role="alert">
                            {dropdownError}
                        </div>
                    )}

                </section>

                {/* INVOICE DETAILS - SEPARATE PANEL */}
                <section className="si-main-panel si-invoice-panel">


                    <div className="si-item-search-panel">
                        <div className="si-item-search-field">
                            <label htmlFor="si-search-by">Search By</label>
                            <select
                                id="si-search-by"
                                value={itemSearchBy}
                                onChange={(event) => {
                                    itemRequestId.current += 1;
                                    setItemSearchBy(event.target.value);
                                    setItemSearchText("");
                                    setSearchText("");
                                    setItemSuggestions([]);
                                    setShowItemDropdown(false);
                                    setItemSelectionError("");
                                }}
                            >
                                <option value="Barcode">Barcode</option>
                                <option value="Item">Item</option>
                                <option value="DocNum">DocNum</option>
                                <option value="CmbiOff">CmbiOff</option>
                            </select>
                        </div>

                        <div className="si-item-search-field si-item-lookup-field">
                            <label htmlFor="si-item-search">Search Item</label>

                            <div className="si-item-search-wrap">
                                <svg
                                    viewBox="0 0 24 24"
                                    width="17"
                                    height="17"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="m16 16 4 4" />
                                </svg>

                                <input
                                    id="si-item-search"
                                    value={itemSearchText}
                                    onChange={(event) => {
                                        const value = event.target.value;

                                        setItemSearchText(value);
                                        setSearchText(value);
                                        setShowItemDropdown(value.trim().length > 1);
                                    }}
                                    onFocus={() =>
                                        setShowItemDropdown(itemSearchText.trim().length > 1)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === "Escape") {
                                            setShowItemDropdown(false);
                                        }
                                    }}
                                    placeholder={
                                        itemSearchBy === "Barcode"
                                            ? "Scan or enter barcode..."
                                            : itemSearchBy === "DocNum"
                                                ? "Enter document number..."
                                                : "Search by item name or code..."
                                    }
                                    autoComplete="off"
                                />

                                {itemSearchText && (
                                    <button
                                        type="button"
                                        className="si-item-clear"
                                        onClick={() => {
                                            setItemSearchText("");
                                            setSearchText("");
                                            setItemSuggestions([]);
                                            setShowItemDropdown(false);
                                        }}
                                        aria-label="Clear item search"
                                    >
                                        ×
                                    </button>
                                )}

                                {showItemDropdown && (
                                    <div className="si-item-dropdown">
                                        {searchingItems ? (
                                            <div className="si-item-dropdown-message">Searching items...</div>
                                        ) : itemSuggestions.length > 0 ? (
                                            <div className="si-item-results">
                                                {itemSuggestions.map((item: any, index: number) => (
                                                    <button
                                                        type="button"
                                                        className="si-item-result"
                                                        key={item.code || index}
                                                        disabled={loadingSelectedItem}
                                                        onClick={() => void handleSelectItem(item)}
                                                        title={item.description}
                                                    >
                                                        <span>{item.description}</span>
                                                        {loadingSelectedItem ? <small>Loading...</small> : null}
                                                    </button>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="si-item-dropdown-message">No items found</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="si-item-search-field si-sales-employee-field">
                            <label htmlFor="si-sales-employee">Sales Employee</label>
                            <select
                                value={selectedSalesEmployee}
                                onChange={(e) => setSelectedSalesEmployee(e.target.value)}
                                className="w-full border rounded-md px-3 py-2 text-sm"
                            >
                                <option value="">Select Sales Employee</option>

                                {salesEmployees.map((employee, index) => (
                                    <option key={index} value={employee}>
                                        {employee}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {itemSelectionError && (
                        <div className="si-field-hint" role="alert">{itemSelectionError}</div>
                    )}

                    <div className="si-items-grid-wrap">
                        <div className="si-items-grid-heading">
                            <div>
                                <strong>Invoice Items</strong>
                                <span>{selectedItems.length} items added</span>
                            </div>
                            <span className="si-items-grid-hint">Search and select an item to add it to this invoice</span>
                        </div>
                        <div className="si-items-table-scroll">
                            <table className="si-items-table si-items-dynamic-table">
                                <thead>
                                    <tr>
                                        <th>WARR</th>
                                        <th>LineId</th>
                                        <th>Description</th>
                                        <th>TaxCode</th>
                                        <th>SalesEmployee</th>
                                        <th>MRP</th>
                                        <th>Floor Price</th>
                                        <th>Quantity</th>
                                        <th>Details</th>
                                        <th className="si-item-action-header">Delete</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedItems.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={10}
                                                className="si-items-empty-row"
                                            >
                                                No items added. Search for an item above.
                                            </td>
                                        </tr>
                                    ) : selectedItems.map((item, index) => {
                                        const currentTaxCode = String(item.TaxCode ?? item.taxCode ?? "");
                                        const hasTaxInList = taxCode.some((t: any) =>
                                            String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "") === currentTaxCode
                                        );
                                        return (
                                            <tr key={`${item.code || item.ItemCode || "item"}-${index}`}>
                                                <td className="si-grid-center">
                                                    <input
                                                        type="checkbox"
                                                        className="si-grid-checkbox"
                                                        checked={Boolean(item.chkwrty ?? item.Warranty ?? false)}
                                                        onChange={(e) => handleUpdateItemField(index, "chkwrty", e.target.checked)}
                                                        aria-label={`Warranty line ${index + 1}`}
                                                    />
                                                </td>
                                                <td className="si-grid-center">{item.LineId ?? index + 1}</td>
                                                <td className="si-grid-desc" title={String(item.description ?? item.Description ?? "")}>
                                                    {item.description ?? item.Description ?? "—"}
                                                </td>
                                                <td>
                                                    <select
                                                        className="si-grid-select"
                                                        value={currentTaxCode}
                                                        onChange={(e) => handleUpdateItemField(index, "TaxCode", e.target.value)}
                                                        aria-label={`Tax code line ${index + 1}`}
                                                    >
                                                        <option value="">Select</option>
                                                        {currentTaxCode && !hasTaxInList && (
                                                            <option value={currentTaxCode}>{currentTaxCode}</option>
                                                        )}
                                                        {taxCode.map((t: any, tIdx: number) => {
                                                            const val = String(t.Code ?? t.code ?? t.TaxCode ?? t.taxCode ?? t.Name ?? "");
                                                            const lbl = String(t.Name ?? t.name ?? t.TaxName ?? val);
                                                            return (
                                                                <option key={`${val}-${tIdx}`} value={val}>
                                                                    {lbl}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </td>
                                                <td>
                                                    <select
                                                        className="si-grid-select"
                                                        value={String(item.SalesEmployee ?? item.salesEmployee ?? selectedSalesEmployee ?? "")}
                                                        onChange={(e) => handleUpdateItemField(index, "SalesEmployee", e.target.value)}
                                                        aria-label={`Sales employee line ${index + 1}`}
                                                    >
                                                        <option value="">Select</option>
                                                        {salesEmployees.map((emp, eIdx) => (
                                                            <option key={`${emp}-${eIdx}`} value={emp}>
                                                                {emp}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td>{item.MRP ?? "—"}</td>
                                                <td>{item.Price ?? item.price ?? "—"}</td>
                                                <td>
                                                    <div className="si-qty-stepper">
                                                        <button
                                                            type="button"
                                                            className="si-qty-btn"
                                                            onClick={() => {
                                                                const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
                                                                handleUpdateItemField(index, "Quantity", Math.max(1, curr - 1));
                                                            }}
                                                            aria-label={`Decrease quantity line ${index + 1}`}
                                                        >
                                                            −
                                                        </button>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            className="si-grid-input si-grid-input-qty"
                                                            value={item.Quantity ?? item.quantity ?? 1}
                                                            onChange={(e) => handleUpdateItemField(index, "Quantity", e.target.value)}
                                                            aria-label={`Quantity line ${index + 1}`}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="si-qty-btn"
                                                            onClick={() => {
                                                                const curr = Number(item.Quantity ?? item.quantity ?? 1) || 1;
                                                                handleUpdateItemField(index, "Quantity", curr + 1);
                                                            }}
                                                            aria-label={`Increase quantity line ${index + 1}`}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="si-grid-btn"
                                                        onClick={() => setActiveItemIndex(index)}
                                                    >
                                                        View
                                                    </button>
                                                </td>
                                                <td className="si-item-action-cell">
                                                    <button
                                                        type="button"
                                                        className="si-item-delete-btn si-item-delete-icon-btn"
                                                        onClick={() => handleDeleteItem(index)}
                                                        title="Delete item"
                                                        aria-label={`Delete item ${item.code || item.ItemCode || index + 1}`}
                                                    >
                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            width="14"
                                                            height="14"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.9"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="M3 6h18" />
                                                            <path d="M8 6V4h8v2" />
                                                            <path d="m19 6-1 14H6L5 6" />
                                                            <path d="M10 11v5M14 11v5" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </section>

                {/* INVOICE SUMMARY & PAYMENT PANEL (RIGHT COLUMN) */}
                <section className="si-main-panel si-summary-panel">
                    <div className="si-summary-header">
                        <span className="si-summary-title">Invoice Totals</span>
                        <span className="si-summary-badge">{paymentMethod}</span>
                    </div>

                    <div className="si-totals-grid">
                        <div className="si-total-row">
                            <label>Total Before Discount</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly"
                                value={invoiceSummary.totalBeforeDiscount.toFixed(2)}
                            />
                        </div>

                        <div className="si-total-row si-total-discount-row">
                            <label>Discount</label>
                            <div className="si-discount-inputs">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="0"
                                    value={discountPercent}
                                    onChange={(e) => {
                                        setDiscountPercent(e.target.value);
                                        if (e.target.value !== "") setDiscountAmount("");
                                    }}
                                />
                                <span>%</span>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder={invoiceSummary.effectiveDiscount.toFixed(2)}
                                    value={
                                        discountPercent !== ""
                                            ? invoiceSummary.effectiveDiscount.toFixed(2)
                                            : discountAmount
                                    }
                                    onChange={(e) => {
                                        setDiscountPercent("");
                                        setDiscountAmount(e.target.value);
                                    }}
                                />
                            </div>
                        </div>

                        <div className="si-total-row">
                            <label>Rounding</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder={invoiceSummary.effectiveRounding.toFixed(2)}
                                value={roundingAmount}
                                onChange={(e) => setRoundingAmount(e.target.value)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>Tax</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly"
                                value={invoiceSummary.totalTax.toFixed(2)}
                            />
                        </div>

                        <div className="si-total-row si-total-highlight">
                            <label>Total</label>
                            <input
                                type="text"
                                readOnly
                                className="si-total-readonly si-total-grand-input"
                                value={(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>Total Finance DP</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={totalFinanceDP}
                                onChange={(e) => setTotalFinanceDP(e.target.value)}
                            />
                        </div>

                        <div className="si-total-row">
                            <label>TCS</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={tcsAmount}
                                onChange={(e) => setTcsAmount(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        className="si-payment-trigger-btn"
                        onClick={() => setShowPaymentModal(true)}
                    >
                        Payment Details
                        <span aria-hidden="true">↗</span>
                    </button>
                </section>

                {/* FORM BUTTONS */}
                <div className="si-form-actions">
                    <button
                        type="button"
                        className="si-secondary-btn"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="si-primary-btn"
                        disabled={!canSave}
                    >
                        {saving ? "Saving..." : "Create Invoice"}
                    </button>
                </div>
            </form>

            {/* LINE ITEM DETAILS MODAL */}
            {activeItemIndex !== null && selectedItems[activeItemIndex] && (() => {
                const activeItem = selectedItems[activeItemIndex];
                return (
                    <div
                        className="si-modal-backdrop"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setActiveItemIndex(null);
                            }
                        }}
                    >
                        <section
                            className="si-details-modal si-item-details-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="si-item-details-title"
                        >
                            <div className="si-modal-header">
                                <div>
                                    <span className="si-modal-eyebrow">
                                        LINE {activeItem.LineId ?? activeItemIndex + 1} · DETAILS
                                    </span>
                                    <h2 id="si-item-details-title">
                                        {activeItem.description ?? activeItem.Description ?? "Item Details"}
                                    </h2>
                                    <p>
                                        Code: {activeItem.code || activeItem.ItemCode || "—"} · MRP {activeItem.MRP ?? "—"} · Floor {activeItem.Price ?? activeItem.price ?? "—"}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="si-modal-close"
                                    onClick={() => setActiveItemIndex(null)}
                                    aria-label="Close item details"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="si-payment-modal-body">
                                <div className="si-field">
                                    <label htmlFor="si-modal-inv-type">ChooseInvoiceType</label>
                                    <select
                                        id="si-modal-inv-type"
                                        value={String(activeItem.SITypeCmb ?? activeItem.SIType ?? "ChooseInvoiceType")}
                                        onChange={(e) => handleUpdateItemField(activeItemIndex, "SITypeCmb", e.target.value)}
                                    >
                                        <option value="ChooseInvoiceType">ChooseInvoiceType</option>
                                        <option value="SalesInvoice">Sales Invoice</option>
                                        <option value="GSTInvoice">GST Invoice</option>
                                        <option value="Advance">Advance</option>
                                    </select>
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-ins-type">Ins.Type</label>
                                    <select
                                        id="si-modal-ins-type"
                                        value={String(activeItem.InsType ?? "")}
                                        onChange={(e) =>
                                            handleUpdateItemField(activeItemIndex, "InsType", e.target.value)
                                        }
                                    >
                                        <option value="">None</option>

                                        {insType.map((type, index) => (
                                            <option key={index} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-del-wh">DelWarehouse</label>

                                    <select
                                        id="si-modal-del-wh"
                                        value={String(
                                            activeItem.DelWarehouse ??
                                            activeItem.DeliveryWarehouse ??
                                            activeItem.Warehouse ??
                                            ""
                                        )}
                                        onChange={(e) =>
                                            handleUpdateItemField(
                                                activeItemIndex,
                                                "DelWarehouse",
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">Select</option>

                                        {deliveryWarehouses.map((wh) => (
                                            <option key={wh.whsCode} value={wh.whsCode}>
                                                {wh.whsCode}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-cumulative">Cumulative</label>
                                    <input
                                        id="si-modal-cumulative"
                                        type="number"
                                        value={activeItem.Cumulative ?? 0}
                                        onChange={(e) => handleUpdateItemField(activeItemIndex, "Cumulative", e.target.value)}
                                    />
                                </div>

                                <div className="si-field">
                                    <label>Donum</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.DONum ?? activeItem.DONumber ?? "—")} />
                                </div>

                                <div className="si-field">
                                    <label>Type</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.InvDE ?? activeItem.Type ?? "—")} />
                                </div>

                                <div className="si-field">
                                    <label>AgeDays</label>
                                    <input readOnly className="si-readonly-input" value={String(activeItem.AgeDays ?? 0)} />
                                </div>

                                <div className="si-field">
                                    <label>InStock / BranchStock</label>
                                    <input
                                        readOnly
                                        className="si-readonly-input"
                                        value={`${activeItem.InStock ?? activeItem.Instock ?? "0.00"} / ${activeItem.BranchStock ?? activeItem.Branchstock ?? "0.00"}`}
                                    />
                                </div>

                                <div className="si-field">
                                    <label>
                                        <button
                                            type="button"
                                            className="si-label-trigger"
                                            onClick={() => {
                                                setInvoiceSearchQuery("");
                                                const currentDocNum = String(activeItem.InvoiceNumber ?? "");
                                                const matched = invoiceList.find(
                                                    (inv) => String(inv.docNum) === currentDocNum
                                                ) ?? null;
                                                setSelectedInvoiceRow(matched);
                                                setShowInvoiceListModal(true);
                                            }}
                                        >
                                            InvoiceNumber <span>↗</span>
                                        </button>
                                    </label>
                                    <input
                                        readOnly
                                        className="si-readonly-input si-clickable-input"
                                        value={String(activeItem.InvoiceNumber ?? "")}
                                        placeholder="Click to choose invoice..."
                                        onClick={() => {
                                            setInvoiceSearchQuery("");
                                            const currentDocNum = String(activeItem.InvoiceNumber ?? "");
                                            const matched = invoiceList.find(
                                                (inv) => String(inv.docNum) === currentDocNum
                                            ) ?? null;
                                            setSelectedInvoiceRow(matched);
                                            setShowInvoiceListModal(true);
                                        }}
                                    />
                                </div>

                                <div className="si-field">
                                    <label htmlFor="si-modal-free-text">FreeText</label>
                                    <input
                                        id="si-modal-free-text"
                                        type="text"
                                        value={String(activeItem.FreeText ?? "")}
                                        onChange={(e) => handleUpdateItemField(activeItemIndex, "FreeText", e.target.value)}
                                        placeholder="Optional text..."
                                    />
                                </div>
                            </div>

                            <div className="si-modal-footer">
                                <button
                                    type="button"
                                    className="si-modal-done"
                                    onClick={() => setActiveItemIndex(null)}
                                >
                                    Done
                                </button>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {/* INVOICE LIST PICKER MODAL */}
            {showInvoiceListModal && activeItemIndex !== null && (() => {
                const query = invoiceSearchQuery.trim().toLowerCase();
                const filteredInvoices = invoiceList.filter((inv) => {
                    if (!query) return true;
                    return (
                        String(inv.docNum ?? "").toLowerCase().includes(query) ||
                        String(inv.docEntry ?? "").toLowerCase().includes(query) ||
                        String(inv.rowId ?? "").toLowerCase().includes(query)
                    );
                });

                const handleChooseInvoice = () => {
                    if (!selectedInvoiceRow) return;
                    handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(selectedInvoiceRow.docNum ?? ""));
                    setShowInvoiceListModal(false);
                };

                return (
                    <div
                        className="si-modal-backdrop si-modal-backdrop-top"
                        role="presentation"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setShowInvoiceListModal(false);
                            }
                        }}
                    >
                        <section
                            className="si-details-modal si-invoice-list-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="si-invoice-list-title"
                        >
                            <div className="si-modal-header">
                                <div>
                                    <span className="si-modal-eyebrow">INVOICE LIST</span>
                                    <h2 id="si-invoice-list-title">Select Invoice Number</h2>
                                    <p>{filteredInvoices.length} of {invoiceList.length} invoices</p>
                                </div>

                                <button
                                    type="button"
                                    className="si-modal-close"
                                    onClick={() => setShowInvoiceListModal(false)}
                                    aria-label="Close invoice list"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="si-invoice-list-search-wrap">
                                <input
                                    type="text"
                                    className="si-invoice-list-search"
                                    placeholder="Search by DocNum, DocEntry, or RowId..."
                                    value={invoiceSearchQuery}
                                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div className="si-invoice-list-scroll">
                                <table className="si-items-table si-invoice-list-table">
                                    <thead>
                                        <tr>
                                            <th>RowId</th>
                                            <th>DocEntry</th>
                                            <th>DocNum</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredInvoices.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="si-items-empty-row">
                                                    No matching invoices found.
                                                </td>
                                            </tr>
                                        ) : filteredInvoices.map((inv, idx) => {
                                            const isSelected =
                                                selectedInvoiceRow !== null &&
                                                String(selectedInvoiceRow.docEntry) === String(inv.docEntry) &&
                                                String(selectedInvoiceRow.docNum) === String(inv.docNum);
                                            return (
                                                <tr
                                                    key={`${inv.rowId}-${inv.docEntry}-${idx}`}
                                                    className={isSelected ? "si-invoice-row-selected" : ""}
                                                    onClick={() => setSelectedInvoiceRow(inv)}
                                                    onDoubleClick={() => {
                                                        handleUpdateItemField(activeItemIndex, "InvoiceNumber", String(inv.docNum ?? ""));
                                                        setShowInvoiceListModal(false);
                                                    }}
                                                >
                                                    <td>{inv.rowId}</td>
                                                    <td>{inv.docEntry}</td>
                                                    <td><strong>{inv.docNum}</strong></td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="si-modal-footer si-invoice-list-footer">
                                <button
                                    type="button"
                                    className="si-secondary-btn si-modal-cancel"
                                    onClick={() => setShowInvoiceListModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="si-modal-done"
                                    disabled={!selectedInvoiceRow}
                                    onClick={handleChooseInvoice}
                                >
                                    Choose
                                </button>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {/* PAYMENT MODAL */}
            {showPaymentModal && (
                <div
                    className="si-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowPaymentModal(false);
                        }
                    }}
                >
                    <section
                        className="si-details-modal si-payment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="si-payment-title"
                    >
                        <div className="si-modal-header">
                            <div>
                                <span className="si-modal-eyebrow">
                                    INVOICE PAYMENT
                                </span>
                                <h2 id="si-payment-title">Payment &amp; Billing Details</h2>
                                <p>
                                    {customerDetails?.CardName || customerCode || "Select a customer"} · Grand Total ₹{(Number(amount) > 0 ? Number(amount) : invoiceSummary.grandTotal).toFixed(2)}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="si-modal-close"
                                onClick={() => setShowPaymentModal(false)}
                                aria-label="Close payment details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="si-payment-modal-body">
                            <div className="si-field">
                                <label htmlFor="si-invoice-date">
                                    Invoice Date <span className="si-required">*</span>
                                </label>
                                <input
                                    id="si-invoice-date"
                                    type="date"
                                    value={invoiceDate}
                                    onChange={(event) =>
                                        setInvoiceDate(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="si-field">
                                <label htmlFor="si-invoice-amount">
                                    Invoice Amount (₹){" "}
                                    <span className="si-required">*</span>
                                </label>
                                <input
                                    id="si-invoice-amount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={amount}
                                    onChange={(event) => setAmount(event.target.value)}
                                    placeholder="0.00"
                                    required
                                />
                            </div>

                            <div className="si-field">
                                <label htmlFor="si-payment-method">
                                    Payment Method
                                </label>
                                <select
                                    id="si-payment-method"
                                    value={paymentMethod}
                                    onChange={(event) =>
                                        setPaymentMethod(event.target.value)
                                    }
                                >
                                    <option value="Cash">Cash</option>
                                    <option value="Card">Card</option>
                                    <option value="UPI">UPI</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                    <option value="Credit">Credit</option>
                                </select>
                            </div>

                            <div className="si-field si-payment-notes-full">
                                <label htmlFor="si-invoice-notes">Notes</label>
                                <input
                                    id="si-invoice-notes"
                                    value={notes}
                                    onChange={(event) => setNotes(event.target.value)}
                                    maxLength={180}
                                    placeholder="Optional invoice notes"
                                />
                            </div>
                        </div>

                        <div className="si-modal-footer">
                            <button
                                type="button"
                                className="si-modal-done"
                                onClick={() => setShowPaymentModal(false)}
                            >
                                Done
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* CUSTOMER DETAILS MODAL */}
            {showCustomerDetails && customerDetails && (
                <div
                    className="si-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowCustomerDetails(false);
                        }
                    }}
                >
                    <section
                        className="si-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="si-details-title"
                    >
                        <div className="si-modal-header">
                            <div>
                                <span className="si-modal-eyebrow">
                                    CUSTOMER INFORMATION
                                </span>
                                <h2 id="si-details-title">Customer Details</h2>
                                <p>
                                    {customerDetails.CardName || customerCode} ·{" "}
                                    {customerCode}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="si-modal-close"
                                onClick={() => setShowCustomerDetails(false)}
                                aria-label="Close customer details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="si-details-grid">
                            {[
                                ["Customer Code", customerDetails.CardCode],
                                ["Customer Name", customerDetails.CardName],
                                ["Mobile Number", customerDetails.County],
                                ["Street", customerDetails.Street],
                                ["Block", customerDetails.Block],
                                ["Postal Code", customerDetails.ZipCode],
                                ["PAN Number", customerDetails.PANNo],
                                ["GSTIN", customerDetails.GSTinNo],
                                ["GST Type", getOptionName(selectedGSTType, gstTypes) || customerDetails.GSTType],
                                ["Place of Supply", getOptionName(selectedPlaceOfSupply, placeOfSupplyOptions) || customerDetails.PlaceSupply],
                                ["City", customerDetails.City],
                                ["State", customerDetails.State],
                                ["Country", customerDetails.Country],
                                [
                                    "Outstanding Balance",
                                    Number(customerDetails.Balance ?? 0).toFixed(2),
                                ],
                            ].map(([label, value]) => (
                                <div className="si-detail-item" key={label}>
                                    <span>{label}</span>
                                    <strong>{value || "Not available"}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="si-modal-footer">
                            <button
                                type="button"
                                className="si-modal-done"
                                onClick={() => setShowCustomerDetails(false)}
                            >
                                Close
                            </button>
                        </div>
                    </section>
                </div>
            )}

            <style jsx>{`
                .si-page {
                    --si-bg: var(--background, #f7f8f6);
                    --si-card: var(--surface, #ffffff);
                    --si-text: var(--foreground, #252c29);
                    --si-muted: var(--muted-dark, var(--muted, #66716b));
                    --si-border: var(--line-strong, var(--line, #e4e9e5));
                    --si-input: var(--line-strong, #e4e9e5);
                    --si-primary: var(--green, #286348);
                    --si-primary-foreground: #ffffff;
                    --si-primary-dark: var(--green-dark, #204f3a);
                    --si-primary-soft: var(--green-soft, #eaf4ee);
                    --si-muted-surface: color-mix(in srgb, var(--si-bg) 75%, var(--si-card));
                    --si-popover: var(--surface, #ffffff);
                    --si-popover-text: var(--foreground, #252c29);
                    --si-ring: var(--green, #286348);

                    width: 100%;
                    margin: 0;
                    min-height: 100%;
                    padding: 4px;
                    background: var(--si-bg);
                    color: var(--si-text);
                    box-sizing: border-box;
                    font-family: inherit;
                }

                .si-page,
                .si-page * {
                    box-sizing: border-box;
                }

                .si-form {
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                }

                /* SEPARATE CUSTOMER AND INVOICE PANELS */
                .si-main-panel {
                    width: 100%;
                    padding: 22px 24px;
                    border: 1px solid var(--si-border);
                    border-radius: 13px;
                    background: var(--si-card);
                    color: var(--si-text);
                    box-shadow: 0 2px 9px color-mix(in srgb, var(--si-text) 5%, transparent);
                }

                .si-customer-panel,
                .si-invoice-panel {
                    margin-bottom: 0;
                }

                .si-customer-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 20px;
                    align-items: end;
                }

                .si-invoice-grid {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    align-items: start;
                }

                .si-item-search-panel {
                    display: grid;
                    grid-template-columns: minmax(145px, .8fr) minmax(280px, 2.2fr) minmax(210px, 1.1fr);
                    gap: 14px;
                    align-items: end;
                    margin: 0 0 18px;
                    padding: 15px;
                    border: 1px solid var(--si-border);
                    border-radius: 9px;
                    background: var(--si-muted-surface);
                }

                .si-item-search-field { display: flex; flex-direction: column; min-width: 0; position: relative; }
                .si-item-search-field label { margin-bottom: 7px; color: var(--si-text); font-size: 11px; font-weight: 650; }
                .si-item-search-field input, .si-item-search-field select {
                    width: 100%; height: 39px; padding: 0 11px; border: 1px solid var(--si-input);
                    border-radius: 6px; outline: none; background: var(--si-card); color: var(--si-text);
                    font: inherit; font-size: 12px;
                }
                .si-item-search-field input:focus, .si-item-search-field select:focus { border-color: var(--si-ring); box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-ring) 14%, transparent); }
                .si-item-search-wrap { position: relative; }
                .si-item-search-wrap > svg { position: absolute; left: 11px; top: 11px; color: var(--si-muted); pointer-events: none; }
                .si-item-search-wrap input { padding-left: 36px; padding-right: 34px; }
                .si-item-clear { position: absolute; top: 6px; right: 8px; border: 0; background: transparent; color: var(--si-muted); font-size: 21px; cursor: pointer; }
                .si-item-dropdown { position: absolute; z-index: 60; top: calc(100% + 4px); left: 0; right: 0; max-height: 220px; overflow-y: auto; border: 1px solid var(--si-border); border-radius: 6px; background: var(--si-popover); box-shadow: 0 8px 18px rgba(0,0,0,.12); }
                .si-item-results { display: flex; flex-direction: column; }
                .si-item-result { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 34px; padding: 7px 11px; border: 0; border-bottom: 1px solid var(--si-border); background: transparent; color: var(--si-text); text-align: left; font: inherit; font-size: 12px; cursor: pointer; }
                .si-item-result:last-child { border-bottom: 0; }
                .si-item-result:hover:not(:disabled) { background: var(--si-muted-surface); }
                .si-item-result:disabled { opacity: .6; cursor: wait; }
                .si-item-result span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                .si-item-result small { flex: 0 0 auto; margin-left: 8px; color: var(--si-muted); font-size: 10px; }
                .si-item-dropdown-message { padding: 11px 12px; color: var(--si-muted); font-size: 11px; }
                .si-items-grid-wrap { margin: 0 0 22px; border: 1px solid var(--si-border); border-radius: 9px; overflow: hidden; }
                .si-items-grid-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; background: var(--si-muted-surface); border-bottom: 1px solid var(--si-border); }
                .si-items-grid-heading > div { display: flex; align-items: center; gap: 10px; }
                .si-items-grid-heading strong { color: var(--si-text); font-size: 12px; }
                .si-items-grid-heading span { color: var(--si-muted); font-size: 10px; }
                .si-items-grid-hint { color: var(--si-muted); font-size: 10px; }
                .si-items-table-scroll { width: 100%; overflow-x: auto; }
                .si-items-table { width: 100%; border-collapse: collapse; min-width: 570px; }
                .si-items-table th { padding: 10px 13px; background: var(--si-card); color: var(--si-muted); font-size: 10px; font-weight: 700; text-align: left; white-space: nowrap; }
                .si-items-table td { padding: 12px 13px; border-top: 1px solid var(--si-border); color: var(--si-text); font-size: 11px; }
                .si-items-table .si-items-empty-row { padding: 24px 12px; color: var(--si-muted); text-align: center; }

                .si-items-dynamic-table { min-width: max-content; }
                .si-items-dynamic-table th,
                .si-items-dynamic-table td { white-space: nowrap; }
                .si-item-action-header,
                .si-item-action-cell { position: sticky; right: 0; z-index: 2; background: var(--si-card); }
                .si-item-action-header { z-index: 3; }
                .si-item-delete-btn {
                    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                    min-height: 29px; padding: 4px 8px; border: 1px solid #e7b8b8;
                    border-radius: 5px; background: #fff7f7; color: #b42318;
                    font: inherit; font-size: 10px; font-weight: 650; cursor: pointer;
                }
                .si-item-delete-btn:hover { background: #feecec; border-color: #d98d8d; }


                .si-field {
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    min-width: 0;
                }

                .si-field label {
                    margin-bottom: 9px;
                    color: var(--si-text);
                    font-size: 12px;
                    font-weight: 650;
                    line-height: 1.4;
                }

                .si-required {
                    margin-left: 4px;
                    color: var(--destructive, #d45b63);
                }

                .si-field input,
                .si-field select {
                    display: block;
                    width: 100%;
                    height: 44px;
                    padding: 0 13px;
                    border: 1px solid var(--si-input);
                    border-radius: 7px;
                    outline: none;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 13px;
                    transition: border-color .18s ease, box-shadow .18s ease;
                }

                .si-field input::placeholder {
                    color: var(--si-muted);
                    opacity: 1;
                }

                .si-field select option {
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-field input:hover,
                .si-field select:hover {
                    border-color: var(--si-primary);
                }

                .si-field input:focus,
                .si-field select:focus {
                    border-color: var(--si-ring);
                    box-shadow: 0 0 0 3px color-mix(in srgb, var(--si-ring) 17%, transparent);
                }

                .si-field input:focus-visible,
                .si-field select:focus-visible,
                .si-form-actions button:focus-visible,
                .si-dropdown-item:focus-visible,
                .si-clear-btn:focus-visible {
                    outline: 2px solid var(--si-ring);
                    outline-offset: 2px;
                }

                .si-field .si-readonly-input {
                    border-color: var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-text);
                    cursor: default;
                }

                .si-field .si-readonly-input:focus {
                    border-color: var(--si-border);
                    box-shadow: none;
                }

                .si-search-wrapper {
                    position: relative;
                    width: 100%;
                }

                .si-input-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                }

                .si-input-wrapper input {
                    padding-right: 36px;
                    padding-left: 39px;
                }

                .si-search-icon {
                    position: absolute;
                    z-index: 1;
                    left: 12px;
                    color: var(--si-muted);
                    pointer-events: none;
                }

                .si-clear-btn {
                    position: absolute;
                    top: 50%;
                    right: 9px;
                    padding: 3px;
                    transform: translateY(-50%);
                    border: 0;
                    background: transparent;
                    color: var(--si-muted);
                    font-size: 21px;
                    line-height: 1;
                    cursor: pointer;
                }

                .si-clear-btn:hover {
                    color: var(--si-primary);
                }

                /* BUTTON ALIGNED BESIDE CUSTOMER FIELDS */
                .si-customer-action-field {
                    display: flex;
                    align-items: flex-end;
                    justify-content: flex-start;
                    min-height: 44px;
                }

                .si-view-details-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    min-height: 44px;
                    padding: 0 15px;
                    border: 1px solid var(--si-border);
                    border-radius: 7px;
                    background: var(--si-card);
                    color: var(--si-primary-dark);
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 600;
                    white-space: nowrap;
                    cursor: pointer;
                    transition: background-color .18s ease, border-color .18s ease;
                }

                .si-view-details-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                }

                .si-field-hint {
                    margin-top: 8px;
                    color: var(--si-muted);
                    font-size: 11px;
                    line-height: 1.45;
                }

                /* CUSTOMER DROPDOWN */
                .si-dropdown {
                    position: absolute;
                    z-index: 50;
                    top: calc(100% + 7px);
                    right: 0;
                    left: 0;
                    max-height: 280px;
                    overflow-y: auto;
                    overflow-x: hidden;
                    border: 1px solid var(--si-border);
                    border-radius: 9px;
                    background: var(--si-popover);
                    color: var(--si-popover-text);
                    box-shadow: 0 9px 26px color-mix(in srgb, var(--si-text) 15%, transparent);
                }

                .si-dropdown-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 11px 14px;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-muted);
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: .6px;
                    text-transform: uppercase;
                }

                .si-dropdown-heading span {
                    padding: 3px 8px;
                    border-radius: 10px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-dropdown-item {
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    width: 100%;
                    padding: 12px 14px;
                    border: 0;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-popover);
                    color: var(--si-popover-text);
                    text-align: left;
                    cursor: pointer;
                    font-family: inherit;
                    transition: background-color .15s ease;
                }

                .si-dropdown-item:last-child {
                    border-bottom: 0;
                }

                .si-dropdown-item:hover,
                .si-dropdown-active {
                    background: var(--si-primary-soft);
                }

                .si-customer-avatar {
                    display: flex;
                    flex: 0 0 34px;
                    align-items: center;
                    justify-content: center;
                    width: 34px;
                    height: 34px;
                    border-radius: 8px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary);
                    font-size: 13px;
                    font-weight: 700;
                }

                .si-dropdown-details {
                    display: flex;
                    flex: 1;
                    flex-direction: column;
                    gap: 4px;
                    min-width: 0;
                }

                .si-dropdown-details strong {
                    color: var(--si-popover-text);
                    font-size: 12px;
                    font-weight: 700;
                }

                .si-dropdown-details span {
                    color: var(--si-muted);
                    font-size: 11px;
                }

                .si-dropdown-item > svg {
                    flex-shrink: 0;
                    color: var(--si-muted);
                }

                .si-no-results {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 7px;
                    padding: 24px 12px;
                    text-align: center;
                    background: var(--si-popover);
                }

                .si-no-results-icon {
                    color: var(--si-muted);
                    font-size: 25px;
                }

                .si-no-results strong {
                    color: var(--si-popover-text);
                    font-size: 12px;
                }

                .si-no-results span {
                    color: var(--si-muted);
                    font-size: 11px;
                }

                /* DIVIDER AND INVOICE HEADING */
                .si-panel-divider {
                    width: 100%;
                    height: 1px;
                    margin: 27px 0 23px;
                    background: var(--si-border);
                }

                .si-section-heading {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    padding-bottom: 19px;
                    margin-bottom: 21px;
                    border-bottom: 1px solid var(--si-border);
                }

                .si-section-icon {
                    display: flex;
                    flex: 0 0 42px;
                    align-items: center;
                    justify-content: center;
                    width: 42px;
                    height: 42px;
                    border-radius: 9px;
                    background: var(--si-primary-soft);
                    color: var(--si-primary);
                }

                .si-section-heading h2 {
                    margin: 0;
                    color: var(--si-text);
                    font-size: 16px;
                    font-weight: 700;
                    line-height: 1.35;
                }

                .si-section-heading p {
                    margin: 5px 0 0;
                    color: var(--si-muted);
                    font-size: 12px;
                    line-height: 1.45;
                }

                .si-notes-field {
                    grid-column: 1 / 2;
                }

                /* FORM ACTIONS */
                .si-form-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                    padding: 2px 0 8px;
                }

                .si-form-actions button {
                    min-width: 120px;
                    height: 41px;
                    padding: 0 18px;
                    border-radius: 7px;
                    font-family: inherit;
                    font-size: 13px;
                    font-weight: 650;
                    cursor: pointer;
                    transition: background-color .18s ease, border-color .18s ease, color .18s ease;
                }

                .si-secondary-btn {
                    border: 1px solid var(--si-border);
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-secondary-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-muted-surface);
                }

                .si-primary-btn {
                    border: 1px solid var(--si-primary);
                    background: var(--si-primary);
                    color: var(--si-primary-foreground);
                    box-shadow: 0 2px 5px color-mix(in srgb, var(--si-primary) 20%, transparent);
                }

                .si-primary-btn:hover:not(:disabled) {
                    border-color: var(--si-primary-dark);
                    background: var(--si-primary-dark);
                }

                .si-primary-btn:disabled {
                    border-color: var(--si-border);
                    background: var(--si-muted-surface);
                    color: var(--si-muted);
                    cursor: not-allowed;
                    box-shadow: none;
                }

                /* CUSTOMER DETAILS MODAL */
                .si-modal-backdrop {
                    position: fixed;
                    inset: 0;
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    background: rgba(15, 23, 18, .52);
                }

                .si-details-modal {
                    width: min(100%, 620px);
                    max-height: min(680px, calc(100vh - 40px));
                    overflow-y: auto;
                    border: 1px solid #e1e6e2;
                    border-radius: 14px;
                    background: #ffffff;
                    color: #202820;
                    box-shadow: 0 22px 70px rgba(0, 0, 0, .24);
                }

                .si-modal-header {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 16px;
                    padding: 22px 24px 18px;
                    border-bottom: 1px solid #e7ebe8;
                }

                .si-modal-eyebrow {
                    color: #68756c;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: .8px;
                }

                .si-modal-header h2 {
                    margin: 6px 0 4px;
                    color: #202820;
                    font-size: 19px;
                    font-weight: 700;
                }

                .si-modal-header p {
                    margin: 0;
                    color: #68756c;
                    font-size: 12px;
                }

                .si-modal-close {
                    width: 32px;
                    height: 32px;
                    border: 0;
                    border-radius: 7px;
                    background: #f1f4f2;
                    color: #364139;
                    font-size: 23px;
                    line-height: 1;
                    cursor: pointer;
                }

                .si-details-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 0 18px;
                    padding: 10px 24px 18px;
                }

                .si-detail-item {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 0;
                    padding: 13px 0;
                    border-bottom: 1px solid #edf0ee;
                }

                .si-detail-item span {
                    color: #737d76;
                    font-size: 11px;
                }

                .si-detail-item strong {
                    overflow-wrap: anywhere;
                    color: #202820;
                    font-size: 13px;
                    font-weight: 600;
                }

                .si-modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    padding: 14px 24px 20px;
                }

                .si-modal-done {
                    min-width: 90px;
                    height: 37px;
                    border: 1px solid var(--si-primary);
                    border-radius: 7px;
                    background: var(--si-primary);
                    color: #fff;
                    font-size: 12px;
                    font-weight: 650;
                    cursor: pointer;
                }

                @media (max-width: 1050px) {
                    .si-item-search-panel { grid-template-columns: 1fr 2fr; }
                    .si-sales-employee-field { grid-column: 1 / -1; }
                    .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-customer-action-field {
                        justify-content: flex-start;
                    }
                }

                @media (max-width: 900px) {
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 600px) {
                    .si-page {
                        padding: 18px 14px 24px;
                    }

                    .si-main-panel {
                        padding: 17px;
                    }

                    .si-item-search-panel { grid-template-columns: 1fr; }
                    .si-sales-employee-field { grid-column: auto; }
                    .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
                    .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: 1fr;
                        gap: 18px;
                    }

                    .si-customer-action-field {
                        justify-content: stretch;
                    }

                    .si-view-details-btn {
                        width: 100%;
                    }

                    .si-section-heading {
                        padding-bottom: 16px;
                        margin-bottom: 18px;
                    }

                    .si-form-actions {
                        flex-direction: column-reverse;
                    }

                    .si-form-actions button {
                        width: 100%;
                    }

                    .si-notes-field {
                        grid-column: auto;
                    }

                    .si-details-grid {
                        grid-template-columns: 1fr;
                        padding-left: 18px;
                        padding-right: 18px;
                    }

                    .si-modal-header {
                        padding-left: 18px;
                        padding-right: 18px;
                    }

                    .si-modal-footer {
                        padding-left: 18px;
                        padding-right: 18px;
                    }
                }

                /* SINGLE-VIEWPORT INVOICE LAYOUT */
                .si-page {
                    height: 100dvh;
                    min-height: 0;
                    max-height: 100dvh;
                    padding: 12px 24px 10px;
                    overflow: hidden;
                }

                .si-form {
                    height: 100%;
                    min-height: 0;
                    gap: 8px;
                    overflow: hidden;
                }

                .si-main-panel {
                    padding: 11px 15px;
                    border-radius: 9px;
                }

                .si-customer-panel {
                    flex: 0 0 auto;
                }

                .si-customer-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 8px 12px;
                    align-items: end;
                }

                .si-section-heading {
                    gap: 9px;
                    padding-bottom: 8px;
                    margin-bottom: 9px;
                }

                .si-section-icon {
                    flex-basis: 30px;
                    width: 30px;
                    height: 30px;
                    border-radius: 7px;
                }

                .si-section-icon svg {
                    width: 17px;
                    height: 17px;
                }

                .si-section-heading h2 {
                    font-size: 13px;
                }

                .si-section-heading p {
                    margin-top: 2px;
                    font-size: 10px;
                }

                .si-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                    line-height: 1.2;
                }

                .si-field input,
                .si-field select {
                    height: 31px;
                    padding: 0 9px;
                    border-radius: 5px;
                    font-size: 11px;
                }

                .si-input-wrapper input {
                    padding-left: 32px;
                    padding-right: 29px;
                }

                .si-search-icon {
                    left: 9px;
                    width: 15px;
                    height: 15px;
                }

                .si-clear-btn {
                    right: 6px;
                    font-size: 18px;
                }

                .si-customer-action-field {
                    min-height: 31px;
                }

                .si-view-details-btn {
                    min-height: 31px;
                    padding: 0 10px;
                    gap: 5px;
                    border-radius: 5px;
                    font-size: 10px;
                }

                .si-field-hint {
                    margin-top: 4px;
                    font-size: 10px;
                }

                .si-invoice-panel {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 0;
                    overflow: hidden;
                }

                .si-invoice-panel > .si-section-heading,
                .si-invoice-panel > .si-item-search-panel,
                .si-invoice-panel > .si-field-hint,
                .si-invoice-panel > .si-invoice-grid {
                    flex: 0 0 auto;
                }

                .si-item-search-panel {
                    grid-template-columns: minmax(130px, .7fr) minmax(220px, 2fr) minmax(170px, 1fr);
                    gap: 10px;
                    margin: 0 0 8px;
                    padding: 8px 10px;
                    border-radius: 7px;
                }

                .si-item-search-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                }

                .si-item-search-field input,
                .si-item-search-field select {
                    height: 31px;
                    padding: 0 9px;
                    font-size: 11px;
                }

                .si-item-search-wrap > svg {
                    top: 8px;
                    left: 9px;
                    width: 15px;
                    height: 15px;
                }

                .si-item-search-wrap input {
                    padding-left: 30px;
                    padding-right: 29px;
                }

                .si-item-clear {
                    top: 2px;
                    font-size: 19px;
                }

                .si-items-grid-wrap {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 90px;
                    margin: 0 0 8px;
                    overflow: hidden;
                }

                .si-items-grid-heading {
                    flex: 0 0 auto;
                    padding: 7px 10px;
                }

                .si-items-table-scroll {
                    flex: 1 1 auto;
                    min-height: 0;
                    max-height: none;
                    overflow: auto;
                    overscroll-behavior: contain;
                }

                .si-items-table {
                    border-collapse: separate;
                    border-spacing: 0;
                }

                .si-items-table thead th {
                    position: sticky;
                    top: 0;
                    z-index: 4;
                    padding: 7px 10px;
                    background: var(--si-card);
                }

                .si-items-table td {
                    padding: 7px 10px;
                    font-size: 10px;
                }

                .si-items-table .si-items-empty-row {
                    padding: 16px 10px;
                }

                .si-item-delete-btn {
                    min-height: 24px;
                    padding: 3px 7px;
                    font-size: 9px;
                }

                .si-invoice-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 8px 12px;
                    align-items: end;
                }

                .si-invoice-grid .si-field input,
                .si-invoice-grid .si-field select {
                    height: 31px;
                }

                .si-notes-field {
                    grid-column: auto;
                }

                .si-form-actions {
                    flex: 0 0 auto;
                    gap: 8px;
                    padding: 0;
                }

                .si-form-actions button {
                    min-width: 105px;
                    height: 33px;
                    padding: 0 13px;
                    font-size: 11px;
                }

                @media (max-width: 1050px) {
                    .si-customer-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }

                    .si-item-search-panel {
                        grid-template-columns: minmax(110px, .8fr) minmax(180px, 2fr) minmax(145px, 1fr);
                    }
                }

                @media (max-width: 700px) {
                    .si-page {
                        height: 100dvh;
                        padding: 8px;
                    }

                    .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-item-search-panel {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .si-item-lookup-field {
                        grid-column: 1 / -1;
                    }

                    .si-form-actions button {
                        min-width: 0;
                    }
                }

                @media (max-height: 720px) and (min-width: 701px) {
                    .si-page {
                        padding-top: 7px;
                        padding-bottom: 6px;
                    }

                    .si-main-panel {
                        padding-top: 8px;
                        padding-bottom: 8px;
                    }

                    .si-section-heading {
                        padding-bottom: 5px;
                        margin-bottom: 6px;
                    }

                    .si-item-search-panel {
                        padding-top: 6px;
                        padding-bottom: 6px;
                        margin-bottom: 6px;
                    }

                    .si-items-grid-heading {
                        padding-top: 5px;
                        padding-bottom: 5px;
                    }
                }


                /* COMPACT CUSTOMER RIBBON — keeps customer data on one slim row */
                .si-customer-ribbon {
                    flex: 0 0 auto;
                    padding: 8px 10px !important;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
                    border-left: 3px solid var(--si-primary) !important;
                    border-radius: 7px !important;
                    background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card)) !important;
                    box-shadow: none !important;
                }

                .si-customer-ribbon .si-customer-grid {
                    display: grid;
                    grid-template-columns:
                        minmax(115px, 1fr)
                        minmax(135px, 1.15fr)
                        minmax(105px, .85fr)
                        minmax(135px, 1.1fr)
                        minmax(115px, .95fr)
                        minmax(95px, .75fr)
                        minmax(115px, .9fr)
                        max-content;
                    gap: 6px 8px;
                    align-items: end;
                }

                .si-customer-ribbon .si-field label {
                    margin: 0 0 3px !important;
                    color: var(--si-muted) !important;
                    font-size: 8px !important;
                    font-weight: 750 !important;
                    letter-spacing: .055em;
                    line-height: 1.1 !important;
                    text-transform: uppercase;
                }

                .si-customer-ribbon .si-field input,
                .si-customer-ribbon .si-field select {
                    height: 27px !important;
                    min-height: 27px;
                    padding: 0 7px !important;
                    border-radius: 4px !important;
                    font-size: 10px !important;
                    line-height: 25px;
                }

                .si-customer-ribbon .si-input-wrapper input {
                    padding-left: 27px !important;
                    padding-right: 24px !important;
                }

                .si-customer-ribbon .si-search-icon {
                    left: 7px;
                    width: 13px;
                    height: 13px;
                }

                .si-customer-ribbon .si-clear-btn {
                    right: 4px;
                    font-size: 16px;
                }

                .si-customer-ribbon .si-readonly-input {
                    background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card)) !important;
                    border-color: color-mix(in srgb, var(--si-primary) 15%, var(--si-border)) !important;
                    font-weight: 550;
                }

                .si-customer-ribbon .si-customer-action-field {
                    min-height: 27px;
                    align-items: end;
                }

                .si-customer-ribbon .si-view-details-btn {
                    min-height: 27px !important;
                    height: 27px;
                    padding: 0 8px !important;
                    border-radius: 4px !important;
                    background: var(--si-primary-soft) !important;
                    border-color: color-mix(in srgb, var(--si-primary) 25%, var(--si-border)) !important;
                    font-size: 9px !important;
                    font-weight: 700;
                }

                .si-customer-ribbon .si-field-hint {
                    margin-top: 4px;
                    font-size: 9px;
                }

                @media (max-width: 1250px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(4, minmax(0, 1fr));
                    }
                }

                @media (max-width: 760px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 6px;
                    }

                    .si-customer-ribbon .si-customer-action-field {
                        grid-column: 1 / -1;
                    }
                }

                @media (max-width: 420px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: 1fr;
                    }
                }


                /* =========================================================
                   SALES INVOICE — DESKTOP WORKSPACE REDESIGN
                   Keep the full workflow in one viewport; only item rows scroll.
                ========================================================= */
                .si-page {
                    width: 100% !important;
                    max-width: 100%;
                    height: calc(100dvh - 104px);
                    min-height: 0;
                    margin: 0 !important;
                    padding: 14px 18px 12px !important;
                    overflow: hidden;
                    background:
                        radial-gradient(ellipse at 4% 0%, color-mix(in srgb, var(--si-primary) 7%, transparent), transparent 38%),
                        var(--si-bg);
                }

                .si-form {
                    height: 100%;
                    min-height: 0;
                    gap: 10px;
                    overflow: hidden;
                }

                .si-main-panel {
                    padding: 13px 16px;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 13%, var(--si-border));
                    border-radius: 11px;
                    box-shadow: 0 3px 12px rgba(25, 45, 35, .045);
                }

                .si-customer-ribbon {
                    padding: 13px 15px !important;
                    border-left: 4px solid var(--si-primary) !important;
                    background: var(--si-card) !important;
                }

                .si-customer-ribbon .si-customer-grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 11px 13px;
                }

                .si-customer-ribbon .si-field label,
                .si-field label {
                    margin-bottom: 5px !important;
                    color: var(--si-muted) !important;
                    font-size: 11px !important;
                    font-weight: 700 !important;
                    letter-spacing: .015em;
                    line-height: 1.25 !important;
                }

                .si-customer-ribbon .si-field input,
                .si-customer-ribbon .si-field select,
                .si-field input,
                .si-field select {
                    height: 38px !important;
                    min-height: 38px;
                    padding: 0 11px !important;
                    border-radius: 6px !important;
                    font-size: 13px !important;
                    line-height: normal;
                }

                .si-customer-ribbon .si-input-wrapper input {
                    padding-left: 35px !important;
                    padding-right: 30px !important;
                }

                .si-customer-ribbon .si-search-icon {
                    left: 10px;
                    width: 17px;
                    height: 17px;
                }

                .si-customer-ribbon .si-readonly-input {
                    background: color-mix(in srgb, var(--si-primary) 4%, var(--si-card)) !important;
                    border-color: var(--si-border) !important;
                    font-weight: 600;
                }

                .si-customer-ribbon .si-customer-action-field {
                    min-height: 38px;
                    align-items: end;
                }

                .si-customer-ribbon .si-view-details-btn {
                    height: 38px;
                    min-height: 38px !important;
                    padding: 0 13px !important;
                    border-radius: 6px !important;
                    font-size: 12px !important;
                }

                .si-invoice-panel {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 0;
                    overflow: hidden;
                    padding: 12px 14px 10px;
                }

                .si-item-search-panel {
                    flex: 0 0 auto;
                    grid-template-columns: minmax(150px, .72fr) minmax(300px, 2.4fr) minmax(210px, 1fr);
                    gap: 12px;
                    margin: 0 0 9px;
                    padding: 10px 12px;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: color-mix(in srgb, var(--si-primary) 4%, var(--si-muted-surface));
                }

                .si-item-search-field label {
                    margin-bottom: 5px;
                    color: var(--si-muted);
                    font-size: 11px;
                    font-weight: 700;
                }

                .si-item-search-field input,
                .si-item-search-field select {
                    height: 39px;
                    padding: 0 11px;
                    border-radius: 6px;
                    font-size: 13px;
                }

                .si-item-search-wrap > svg {
                    top: 11px;
                    left: 11px;
                    width: 17px;
                    height: 17px;
                }

                .si-item-search-wrap input {
                    padding-left: 37px;
                    padding-right: 34px;
                }

                .si-item-result {
                    min-height: 40px;
                    padding: 9px 12px;
                    font-size: 13px;
                }

                .si-item-result small,
                .si-item-dropdown-message {
                    font-size: 11px;
                }

                .si-items-grid-wrap {
                    display: flex;
                    flex: 1 1 auto;
                    flex-direction: column;
                    min-height: 100px;
                    margin: 0 0 9px;
                    overflow: hidden;
                    border-radius: 8px;
                }

                .si-items-grid-heading {
                    flex: 0 0 auto;
                    min-height: 42px;
                    padding: 8px 12px;
                }

                .si-items-grid-heading strong {
                    font-size: 14px;
                }

                .si-items-grid-heading span,
                .si-items-grid-hint {
                    font-size: 11px;
                }

                .si-items-table-scroll {
                    flex: 1 1 auto;
                    min-height: 0;
                    overflow: auto;
                    overscroll-behavior: contain;
                }

                .si-items-table {
                    width: 100%;
                    border-collapse: separate;
                    border-spacing: 0;
                }

                .si-items-table thead th {
                    position: sticky;
                    top: 0;
                    z-index: 4;
                    padding: 10px 12px;
                    background: color-mix(in srgb, var(--si-primary) 5%, var(--si-card));
                    color: var(--si-muted);
                    font-size: 11px;
                    letter-spacing: .035em;
                    text-transform: uppercase;
                }

                .si-items-table td {
                    padding: 10px 12px;
                    border-top: 1px solid var(--si-border);
                    font-size: 13px;
                    line-height: 1.35;
                }

                .si-items-table tbody tr:hover td {
                    background: color-mix(in srgb, var(--si-primary) 3%, var(--si-card));
                }

                .si-items-table .si-items-empty-row {
                    padding: 30px 14px;
                    font-size: 13px;
                }

                .si-item-delete-btn {
                    min-height: 30px;
                    padding: 4px 10px;
                    border-radius: 5px;
                    font-size: 11px;
                }

                .si-invoice-grid {
                    flex: 0 0 auto;
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 9px 12px;
                    align-items: end;
                    margin-top: 0;
                    padding: 10px 12px;
                    border: 1px solid var(--si-border);
                    border-radius: 8px;
                    background: var(--si-muted-surface);
                }

                .si-invoice-grid .si-field input,
                .si-invoice-grid .si-field select {
                    height: 37px !important;
                }

                .si-invoice-grid .si-notes-field {
                    grid-column: span 1;
                }

                .si-form-actions {
                    flex: 0 0 auto;
                    display: flex;
                    justify-content: flex-end;
                    align-items: center;
                    gap: 10px;
                    min-height: 48px;
                    padding: 0 2px;
                }

                .si-form-actions button {
                    min-width: 125px;
                    height: 40px;
                    padding: 0 18px;
                    border-radius: 7px;
                    font-size: 13px;
                    font-weight: 700;
                }

                .si-primary-btn {
                    box-shadow: 0 3px 8px color-mix(in srgb, var(--si-primary) 20%, transparent);
                }

                .si-field-hint {
                    flex: 0 0 auto;
                    margin: 0 0 7px;
                    font-size: 12px;
                }

                .si-dropdown {
                    max-height: 260px;
                }

                .si-dropdown-item {
                    min-height: 44px;
                }

                .si-dropdown-details strong {
                    font-size: 13px;
                }

                .si-dropdown-details span {
                    font-size: 11px;
                }

                @media (max-height: 820px) and (min-width: 761px) {
                    .si-page {
                        height: calc(100dvh - 90px);
                        padding-top: 8px !important;
                        padding-bottom: 7px !important;
                    }

                    .si-form { gap: 7px; }
                    .si-main-panel { padding-top: 9px; padding-bottom: 9px; }
                    .si-customer-ribbon { padding: 9px 12px !important; }
                    .si-customer-ribbon .si-customer-grid { gap: 7px 10px; }
                    .si-customer-ribbon .si-field input,
                    .si-customer-ribbon .si-field select,
                    .si-field input,
                    .si-field select { height: 35px !important; min-height: 35px; }
                    .si-customer-ribbon .si-customer-action-field,
                    .si-customer-ribbon .si-view-details-btn { min-height: 35px !important; height: 35px; }
                    .si-item-search-panel { padding-top: 7px; padding-bottom: 7px; margin-bottom: 6px; }
                    .si-item-search-field input,
                    .si-item-search-field select { height: 35px; }
                    .si-items-grid-heading { min-height: 36px; padding-top: 6px; padding-bottom: 6px; }
                    .si-items-table thead th { padding-top: 7px; padding-bottom: 7px; }
                    .si-items-table td { padding-top: 7px; padding-bottom: 7px; }
                    .si-invoice-grid { padding: 7px 10px; gap: 6px 10px; }
                    .si-invoice-grid .si-field input,
                    .si-invoice-grid .si-field select { height: 34px !important; }
                    .si-form-actions { min-height: 40px; }
                    .si-form-actions button { height: 35px; }
                }

                @media (max-width: 1100px) and (min-width: 761px) {
                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                    .si-item-search-panel {
                        grid-template-columns: minmax(125px, .8fr) minmax(220px, 2fr) minmax(160px, 1fr);
                    }
                }

                @media (max-width: 760px) {
                    .si-page {
                        width: 100% !important;
                        height: auto;
                        min-height: 100dvh;
                        padding: 12px !important;
                        overflow: visible;
                    }
                    .si-form { height: auto; overflow: visible; }
                    .si-customer-ribbon .si-customer-grid,
                    .si-invoice-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    .si-item-search-panel {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    .si-item-lookup-field { grid-column: 1 / -1; }
                    .si-invoice-panel { min-height: 420px; }
                    .si-items-grid-wrap { min-height: 220px; }
                    .si-items-table-scroll { max-height: 42vh; }
                    .si-form-actions {
                        position: sticky;
                        bottom: 0;
                        z-index: 10;
                        padding: 9px 0;
                        background: var(--si-bg);
                    }
                }

                @media (max-width: 430px) {
                    .si-customer-ribbon .si-customer-grid,
                    .si-invoice-grid,
                    .si-item-search-panel {
                        grid-template-columns: 1fr;
                    }
                    .si-item-lookup-field { grid-column: auto; }
                    .si-items-grid-heading { align-items: flex-start; flex-direction: column; }
                    .si-form-actions button { flex: 1; min-width: 0; }
                }

                /* Full redesign: 2-column POS workspace, single-viewport, app-theme matched */
                @media (min-width: 761px) {
                    .si-page {
                        width: 100% !important;
                        max-width: none !important;
                        height: calc(100dvh - 50px) !important;
                        min-height: 0 !important;
                        max-height: calc(100dvh - 50px) !important;
                        margin: 0 !important;
                        padding: 4px !important;
                        overflow: hidden !important;
                        font-size: 11px !important;
                        background: var(--si-bg) !important;
                    }

                    .si-form {
                        height: 100% !important;
                        min-height: 0 !important;
                        display: grid !important;
                        grid-template-columns: minmax(0, 1fr) 320px !important;
                        grid-template-rows: auto 1fr auto !important;
                        gap: 6px !important;
                        overflow: hidden !important;
                    }

                    .si-main-panel {
                        padding: 8px 10px !important;
                        border-radius: 9px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-card) !important;
                        box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
                    }

                    /* Left workspace: Item search + full-width items table + invoice payment strip */
                    .si-invoice-panel {
                        grid-column: 1 !important;
                        grid-row: 1 / -1 !important;
                        min-height: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        gap: 10px !important;
                        padding: 6px 8px !important;
                        overflow: hidden !important;
                    }

                    .si-item-search-panel {
                        flex: 0 0 auto !important;
                        margin: 0 !important;
                        padding: 8px 10px !important;
                        gap: 8px !important;
                        border-radius: 8px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-muted-surface) !important;
                    }

                    .si-item-search-field label {
                        margin-bottom: 3px !important;
                        font-size: 10px !important;
                        font-weight: 700 !important;
                        color: var(--si-muted) !important;
                    }

                    .si-item-search-field input,
                    .si-item-search-field select {
                        height: 30px !important;
                        padding: 0 8px !important;
                        font-size: 11px !important;
                        border-radius: 6px !important;
                    }

                    .si-item-search-wrap > svg {
                        top: 7px !important;
                        left: 9px !important;
                        width: 15px !important;
                        height: 15px !important;
                    }

                    .si-item-search-wrap input {
                        padding-left: 30px !important;
                        padding-right: 28px !important;
                    }

                    .si-items-grid-wrap {
                        flex: 1 1 0 !important;
                        min-height: 0 !important;
                        margin: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        overflow: hidden !important;
                        border: 1px solid var(--si-border) !important;
                        border-radius: 8px !important;
                        background: var(--si-card) !important;
                    }

                    .si-items-grid-heading {
                        flex: 0 0 auto !important;
                        min-height: 34px !important;
                        padding: 6px 10px !important;
                        background: var(--si-primary-soft) !important;
                        border-bottom: 1px solid var(--si-border) !important;
                    }

                    .si-items-grid-heading strong {
                        font-size: 11px !important;
                        color: var(--si-primary-dark) !important;
                    }

                    .si-items-grid-heading span,
                    .si-items-grid-hint {
                        font-size: 10px !important;
                        color: var(--si-muted) !important;
                    }

                    .si-items-table-scroll {
                        flex: 1 1 0 !important;
                        min-height: 0 !important;
                        max-height: none !important;
                        overflow: auto !important;
                        scrollbar-width: thin;
                        scrollbar-color: var(--si-border) transparent;
                    }

                    .si-items-table thead th {
                        position: sticky !important;
                        top: 0 !important;
                        z-index: 4 !important;
                        padding: 7px 10px !important;
                        font-size: 10px !important;
                        font-weight: 700 !important;
                        letter-spacing: 0.04em !important;
                        text-transform: uppercase !important;
                        background: var(--si-muted-surface) !important;
                        color: var(--si-muted) !important;
                        border-bottom: 1px solid var(--si-border) !important;
                    }

                    .si-items-table td {
                        padding: 6px 10px !important;
                        font-size: 11px !important;
                        font-variant-numeric: tabular-nums;
                        border-top: 1px solid var(--si-border) !important;
                    }

                    .si-items-table tbody tr:hover td {
                        background: color-mix(in srgb, var(--si-primary-soft) 50%, var(--si-card)) !important;
                    }

                    .si-invoice-grid {
                        flex: 0 0 auto !important;
                        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                        gap: 6px 8px !important;
                        padding: 8px 10px !important;
                        border-radius: 8px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-muted-surface) !important;
                    }

                    /* Right sidebar: Compact customer panel on top + Invoice Totals + action footer */
                    .si-customer-panel {
                        grid-column: 2 !important;
                        grid-row: 1 !important;
                        align-self: start !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                        padding: 7px 11px !important;
                        border-top: 3px solid var(--si-primary) !important;
                        font-size: 11px !important;
                    }

                    .si-customer-ribbon .si-customer-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 5px 8px !important;
                        align-items: end !important;
                    }

                    /* Make Customer Code, Customer Name, Trans Type, and Details button span full width of sidebar */
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(1),
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(2),
                    .si-customer-ribbon .si-customer-grid > .si-field:nth-child(7),
                    .si-customer-ribbon .si-customer-action-field {
                        grid-column: 1 / -1 !important;
                    }

                    .si-customer-ribbon .si-field label {
                        margin-bottom: 2px !important;
                        font-size: 9.5px !important;
                        line-height: 1.15 !important;
                    }

                    .si-customer-ribbon .si-field input,
                    .si-customer-ribbon .si-field select {
                        height: 25px !important;
                        min-height: 25px !important;
                        padding: 0 7px !important;
                        font-size: 10.5px !important;
                        border-radius: 5px !important;
                    }

                    .si-customer-ribbon .si-input-wrapper input {
                        padding-left: 24px !important;
                        padding-right: 22px !important;
                    }

                    .si-customer-ribbon .si-dropdown-details strong {
                        font-size: 11px !important;
                    }

                    .si-customer-ribbon .si-dropdown-details span,
                    .si-customer-ribbon .si-field-hint {
                        font-size: 10px !important;
                    }

                    .si-customer-action-field {
                        min-height: 26px !important;
                        margin-top: 1px !important;
                    }

                    .si-customer-ribbon .si-view-details-btn,
                    .si-view-details-btn {
                        width: 100% !important;
                        min-height: 26px !important;
                        height: 26px !important;
                        padding: 0 10px !important;
                        font-size: 10.5px !important;
                        font-weight: 600 !important;
                        border-radius: 5px !important;
                        border: 1px solid color-mix(in srgb, var(--si-primary) 28%, var(--si-border)) !important;
                        background: var(--si-primary-soft) !important;
                        color: var(--si-primary-dark) !important;
                    }

                    .si-view-details-btn:hover {
                        border-color: var(--si-primary) !important;
                        background: color-mix(in srgb, var(--si-primary) 16%, var(--si-card)) !important;
                    }

                    .si-field label {
                        margin-bottom: 3px !important;
                        font-size: 10px !important;
                        font-weight: 650 !important;
                        color: var(--si-muted) !important;
                    }

                    .si-field input,
                    .si-field select {
                        height: 30px !important;
                        min-height: 30px !important;
                        padding: 0 8px !important;
                        font-size: 11px !important;
                        border-radius: 6px !important;
                        border-color: var(--si-input) !important;
                        background: var(--si-card) !important;
                        color: var(--si-text) !important;
                    }

                    .si-field input:focus,
                    .si-field select:focus {
                        border-color: var(--si-primary) !important;
                        box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent) !important;
                    }

                    .si-input-wrapper input {
                        padding-left: 28px !important;
                        padding-right: 26px !important;
                    }

                    .si-search-icon {
                        left: 8px !important;
                        width: 14px !important;
                        height: 14px !important;
                    }

                    .si-summary-panel {
                        grid-column: 2 !important;
                        grid-row: 2 !important;
                        align-self: stretch !important;
                        min-height: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: flex-start !important;
                        gap: 8px !important;
                        padding: 8px 11px !important;
                        border-top: 2px solid color-mix(in srgb, var(--si-primary) 55%, var(--si-border)) !important;
                        overflow: visible !important;
                    }

                    .si-summary-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 1px;
                       
                    }

                    .si-summary-title {
                        font-size: 10px;
                        font-weight: 700;
                        letter-spacing: 0.04em;
                        text-transform: uppercase;
                        color: var(--si-muted);
                    }

                    .si-summary-badge {
                        padding: 2px 8px;
                        border-radius: 999px;
                        background: var(--si-primary-soft);
                        color: var(--si-primary-dark);
                        font-size: 9.5px;
                        font-weight: 700;
                    }

                    .si-totals-grid {
                        display: flex;
                        flex-direction: column;
                        gap: 4px;
                    }

                    .si-total-row {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) 142px;
                        align-items: center;
                        gap: 8px;
                    }

                    .si-total-row label {
                        margin: 0;
                        font-size: 10.5px;
                        font-weight: 600;
                        color: var(--si-muted);
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }

                    .si-total-row input {
                        width: 100%;
                        height: 23px;
                        padding: 0 7px;
                        border: 1px solid var(--si-input);
                        border-radius: 5px;
                        background: var(--si-card);
                        color: var(--si-text);
                        font-family: inherit;
                        font-size: 10.5px;
                        font-variant-numeric: tabular-nums;
                        text-align: right;
                        outline: none;
                    }

                    .si-total-row input:focus {
                        border-color: var(--si-primary);
                        box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
                    }

                    .si-total-readonly {
                        background: var(--si-muted-surface) !important;
                        border-color: var(--si-border) !important;
                        font-weight: 650;
                    }

                    .si-total-highlight label {
                        color: var(--si-text);
                        font-weight: 700;
                    }

                    .si-total-grand-input {
                        background: var(--si-primary-soft) !important;
                        border-color: color-mix(in srgb, var(--si-primary) 30%, var(--si-border)) !important;
                        color: var(--si-primary-dark) !important;
                        font-weight: 750 !important;
                        font-size: 11.5px !important;
                    }

                    .si-discount-inputs {
                        display: grid;
                        grid-template-columns: 44px auto minmax(0, 1fr);
                        align-items: center;
                        gap: 4px;
                    }

                    .si-discount-inputs span {
                        font-size: 10px;
                        font-weight: 700;
                        color: var(--si-muted);
                    }

                    .si-payment-trigger-btn {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        width: 100%;
                        min-height: 36px;
                        padding: 8px 14px;
                        border: 1px solid color-mix(in srgb, var(--si-primary) 30%, var(--si-border));
                        border-radius: 6px;
                        background: var(--si-primary-soft);
                        color: var(--si-primary-dark);
                        font-family: inherit;
                        font-size: 11px;
                        font-weight: 650;
                        cursor: pointer;
                        transition: background-color 0.15s ease, border-color 0.15s ease;
                    }

                    .si-payment-trigger-btn:hover {
                        border-color: var(--si-primary);
                        background: color-mix(in srgb, var(--si-primary) 16%, var(--si-card));
                    }

                    .si-form-actions {
                        grid-column: 2 !important;
                        grid-row: 3 !important;
                        display: flex !important;
                        gap: 8px !important;
                        min-height: 0 !important;
                        padding: 9px 10px !important;
                        border-radius: 10px !important;
                        border: 1px solid var(--si-border) !important;
                        background: var(--si-card) !important;
                        box-shadow: 0 1px 4px rgb(25 43 31 / 4%) !important;
                    }

                    .si-form-actions button {
                        flex: 1 !important;
                        min-width: 0 !important;
                        height: 32px !important;
                        padding: 0 10px !important;
                        font-size: 11px !important;
                        font-weight: 650 !important;
                        border-radius: 6px !important;
                    }

                    .si-primary-btn {
                        border-color: var(--si-primary) !important;
                        background: var(--si-primary) !important;
                        color: var(--si-primary-foreground) !important;
                        box-shadow: 0 2px 6px color-mix(in srgb, var(--si-primary) 24%, transparent) !important;
                    }

                    .si-primary-btn:hover:not(:disabled) {
                        border-color: var(--si-primary-dark) !important;
                        background: var(--si-primary-dark) !important;
                    }

                    .si-secondary-btn {
                        border-color: var(--si-border) !important;
                        background: var(--si-card) !important;
                        color: var(--si-text) !important;
                    }

                    .si-secondary-btn:hover {
                        background: var(--si-primary-soft) !important;
                        border-color: var(--si-primary) !important;
                        color: var(--si-primary-dark) !important;
                    }
                }

                .si-details-modal {
                    max-width: 520px !important;
                    border-color: color-mix(in srgb, var(--si-primary) 24%, var(--si-border)) !important;
                    border-radius: 10px !important;
                    background: var(--si-card) !important;
                    color: var(--si-text) !important;
                }

                .si-modal-header {
                    padding: 12px 16px !important;
                    border-bottom-color: var(--si-border) !important;
                    background: var(--si-primary-soft) !important;
                }

                .si-modal-eyebrow {
                    font-size: 9px !important;
                    color: var(--si-primary-dark) !important;
                }
                .si-modal-header h2 {
                    font-size: 13px !important;
                    color: var(--si-text) !important;
                }
                .si-modal-header p,
                .si-detail-item span {
                    font-size: 10px !important;
                    color: var(--si-muted) !important;
                }
                .si-modal-close {
                    width: 26px !important;
                    height: 26px !important;
                    font-size: 15px !important;
                    border: 1px solid color-mix(in srgb, var(--si-primary) 18%, var(--si-border)) !important;
                    background: var(--si-card) !important;
                    color: var(--si-primary-dark) !important;
                }
                .si-modal-close:hover {
                    background: var(--si-primary-soft) !important;
                }
                .si-details-grid {
                    padding: 10px 16px !important;
                    gap: 4px 14px !important;
                }
                .si-detail-item {
                    padding: 7px 0 !important;
                    border-bottom-color: var(--si-border) !important;
                }
                .si-detail-item strong {
                    font-size: 11px !important;
                    color: var(--si-text) !important;
                }
                .si-modal-footer {
                    padding: 10px 16px !important;
                }
                .si-modal-done {
                    height: 30px !important;
                    padding: 0 14px !important;
                    font-size: 11px !important;
                    border-color: var(--si-primary) !important;
                    background: var(--si-primary) !important;
                    color: var(--si-primary-foreground) !important;
                }

                .si-payment-modal {
                    max-width: 440px !important;
                }

                .si-payment-modal-body {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 10px 12px;
                    padding: 14px 16px;
                }

                .si-payment-modal-body .si-field label {
                    margin-bottom: 4px;
                    font-size: 10px;
                    font-weight: 650;
                    color: var(--si-muted);
                }

                .si-payment-modal-body .si-field input,
                .si-payment-modal-body .si-field select {
                    height: 32px;
                    padding: 0 9px;
                    font-size: 11px;
                    border-radius: 6px;
                    border: 1px solid var(--si-input);
                    background: var(--si-card);
                    color: var(--si-text);
                }

                .si-payment-notes-full {
                    grid-column: 1 / -1;
                }

                .si-grid-center {
                    text-align: center;
                }

                .si-grid-checkbox {
                    width: 14px;
                    height: 14px;
                    accent-color: var(--si-primary);
                    cursor: pointer;
                }

                .si-grid-btn {
                    height: 24px;
                    padding: 0 8px;
                    border: 1px solid var(--si-border);
                    border-radius: 4px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 10px;
                    font-weight: 650;
                    cursor: pointer;
                    white-space: nowrap;
                }

                .si-grid-btn:hover {
                    border-color: var(--si-primary);
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-grid-select,
                .si-grid-input {
                    height: 22px;
                    padding: 0 4px;
                    border: 1px solid var(--si-input);
                    border-radius: 4px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 10px;
                    outline: none;
                }

                .si-grid-select {
                    width: 72px;
                    min-width: 0;
                    max-width: 76px;
                }

                .si-grid-select-sm {
                    width: 58px;
                    min-width: 0;
                    max-width: 62px;
                }

                .si-grid-input {
                    width: 66px;
                }

                .si-items-table-scroll {
                    overflow-x: hidden !important;
                    overflow-y: auto !important;
                }

                .si-items-dynamic-table {
                    width: 100% !important;
                    min-width: 0 !important;
                    table-layout: auto;
                }

                .si-items-dynamic-table th,
                .si-items-dynamic-table td {
                    padding: 5px 4px !important;
                    text-align: center !important;
                    vertical-align: middle !important;
                    font-size: 10px !important;
                    white-space: nowrap;
                }

                .si-item-details-modal {
                    max-width: 520px !important;
                }

                .si-label-trigger {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 0;
                    border: 0;
                    background: transparent;
                    color: var(--si-primary-dark);
                    font-family: inherit;
                    font-size: inherit;
                    font-weight: 700;
                    cursor: pointer;
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }

                .si-label-trigger:hover {
                    color: var(--si-primary);
                }

                .si-clickable-input {
                    cursor: pointer !important;
                }

                .si-clickable-input:hover {
                    border-color: var(--si-primary) !important;
                }

                .si-modal-backdrop-top {
                    z-index: 1100 !important;
                }

                .si-invoice-list-modal {
                    max-width: 480px !important;
                }

                .si-invoice-list-search-wrap {
                    padding: 10px 16px 8px;
                    border-bottom: 1px solid var(--si-border);
                    background: var(--si-card);
                }

                .si-invoice-list-search {
                    width: 100%;
                    height: 30px;
                    padding: 0 10px;
                    border: 1px solid var(--si-input);
                    border-radius: 6px;
                    background: var(--si-card);
                    color: var(--si-text);
                    font-family: inherit;
                    font-size: 11px;
                    outline: none;
                }

                .si-invoice-list-search:focus {
                    border-color: var(--si-primary);
                    box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 18%, transparent);
                }

                .si-invoice-list-scroll {
                    max-height: 260px;
                    overflow-y: auto;
                    scrollbar-width: thin;
                }

                .si-invoice-list-table {
                    width: 100%;
                    min-width: 0 !important;
                }

                .si-invoice-list-table th,
                .si-invoice-list-table td {
                    padding: 7px 12px !important;
                    text-align: center !important;
                    font-size: 11px !important;
                }

                .si-invoice-list-table tbody tr {
                    cursor: pointer;
                    transition: background-color 0.12s ease;
                }

                .si-invoice-list-table tbody tr:hover td {
                    background: var(--si-primary-soft) !important;
                }

                .si-invoice-row-selected td {
                    background: color-mix(in srgb, var(--si-primary) 16%, var(--si-card)) !important;
                    color: var(--si-primary-dark) !important;
                }

                .si-invoice-list-footer {
                    gap: 8px;
                }

                .si-modal-cancel {
                    height: 30px !important;
                    padding: 0 14px !important;
                    border-radius: 7px;
                    font-size: 11px !important;
                    font-weight: 650;
                    cursor: pointer;
                }

                .si-modal-done:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .si-items-dynamic-table .si-item-action-header,
                .si-items-dynamic-table .si-item-action-cell {
                    position: sticky !important;
                    right: 0 !important;
                    z-index: 3 !important;
                    background: var(--si-card) !important;
                    box-shadow: -4px 0 8px rgb(25 43 31 / 5%);
                }

                .si-items-dynamic-table .si-item-action-header {
                    z-index: 5 !important;
                    background: var(--si-muted-surface) !important;
                }

                .si-item-delete-icon-btn {
                    width: 24px !important;
                    min-width: 24px !important;
                    min-height: 24px !important;
                    height: 24px !important;
                    padding: 0 !important;
                }

                .si-grid-input-num {
                    width: 46px;
                    text-align: center;
                    font-variant-numeric: tabular-nums;
                }

                .si-qty-stepper {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    border: 1px solid var(--si-input);
                    border-radius: 4px;
                    background: var(--si-card);
                    overflow: hidden;
                }

                .si-qty-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 22px;
                    height: 22px;
                    border: 0;
                    background: var(--si-muted-surface);
                    color: var(--si-text);
                    font-size: 12px;
                    font-weight: 700;
                    line-height: 1;
                    cursor: pointer;
                    transition: background-color 0.14s ease, color 0.14s ease;
                }

                .si-qty-btn:hover {
                    background: var(--si-primary-soft);
                    color: var(--si-primary-dark);
                }

                .si-grid-input-qty {
                    width: 38px !important;
                    height: 22px !important;
                    padding: 0 2px !important;
                    border: 0 !important;
                    border-left: 1px solid var(--si-border) !important;
                    border-right: 1px solid var(--si-border) !important;
                    border-radius: 0 !important;
                    text-align: center;
                    font-variant-numeric: tabular-nums;
                }

                .si-grid-input-qty:focus {
                    box-shadow: none !important;
                }

                .si-grid-desc {
                    max-width: 180px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .si-grid-select:focus,
                .si-grid-input:focus {
                    border-color: var(--si-primary);
                    box-shadow: 0 0 0 2px color-mix(in srgb, var(--si-primary) 16%, transparent);
                }

            `}</style>
        </div>
    );
}
