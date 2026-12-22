// "use client";

// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { useToast } from "@/hooks/use-toast";
// import { useEffect, useMemo, useState, type FormEvent } from "react";
// import {
//   searchStockSupplierByName,
//   searchStockSupplierByCode,
//   type StockSupplier,
// } from "@/services/stock-supplier";
// import type {
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   StockTransferDetails,
//   StockTransferRow,
// } from "@/types/pos";

// type StockTransferFormProps = {
//   currentDate: string;
//   existingTransfers: BusinessTransaction[];
//   onCancel: () => void;
//   onFindTransfer: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };



// const products = [
//   { code: "ITM-001", name: "Grocery item" },
//   { code: "ITM-002", name: "Household item" },
//   { code: "ITM-003", name: "Kitchen item" },
//   { code: "ITM-004", name: "Cleaning item" },
//   { code: "ITM-005", name: "Personal care item" },
// ];

// export function StockTransferForm({
//   currentDate,
//   existingTransfers,
//   onCancel,
//   onFindTransfer,
//   onSave,
// }: StockTransferFormProps) {
//   const { notify } = useToast();
//   const [supplierCode, setSupplierCode] = useState("");
//   const [name, setName] = useState("");
//   const [fromWarehouse, setFromWarehouse] = useState<string>("TCR1-EGD");
//   const [toWarehouse, setToWarehouse] = useState<string>("TCR1-JMJ");
//   const [postingDate, setPostingDate] = useState(currentDate);
//   const [documentDate, setDocumentDate] = useState(currentDate);
//   const [serialNumber, setSerialNumber] = useState("");
//   const [inTransitDocumentNumber, setInTransitDocumentNumber] = useState("");
//   const [itemCode, setItemCode] = useState("");
//   const [itemQuery, setItemQuery] = useState("");
//   const [quantity, setQuantity] = useState("1");
//   const [rows, setRows] = useState<StockTransferRow[]>([]);
//   const [modeOfTransport, setModeOfTransport] = useState("");
//   const [mobileNumber, setMobileNumber] = useState("");
//   const [licenseNumber, setLicenseNumber] = useState("");
//   const [vehicleNumber, setVehicleNumber] = useState("");
//   const [driverName, setDriverName] = useState("");
//   const [remarks, setRemarks] = useState("");
//   const [searchNumber, setSearchNumber] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [supplierSuggestions, setSupplierSuggestions] =
//     useState<StockSupplier[]>([]);

//   const [supplierLoading, setSupplierLoading] = useState(false);

//   const [supplierDropdownOpen, setSupplierDropdownOpen] =
//     useState(false);

//   const [supplierSearchType, setSupplierSearchType] =
//     useState<"code" | "name">("name");

//   const [warehouses, setWarehouses] = useState<StockWarehouse[]>([]);

//   const [warehouseLoading, setWarehouseLoading] = useState(false);

//   const matchingProducts = useMemo(() => {
//     const query = itemQuery.trim().toLowerCase();
//     return products.filter((product) =>
//       !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
//     );
//   }, [itemQuery]);
//   const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);

//   function addItem() {
//     const product = products.find((candidate) => candidate.code === itemCode) ??
//       products.find((candidate) =>
//         candidate.code.toLowerCase() === itemQuery.trim().toLowerCase() ||
//         candidate.name.toLowerCase() === itemQuery.trim().toLowerCase(),
//       );
//     const itemQuantity = Number(quantity);
//     if (!product) {
//       notify("Select an item from the demo item catalog.");
//       return;
//     }
//     if (!Number.isFinite(itemQuantity) || itemQuantity <= 0 || itemQuantity > 1_000_000) {
//       notify("Enter a valid transfer quantity.");
//       return;
//     }
//     if (rows.length >= 50) {
//       notify("A stock transfer can contain at most 50 item rows.");
//       return;
//     }
//     setRows((current) => [
//       ...current,
//       {
//         lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
//         itemCode: product.code,
//         itemName: product.name,
//         quantity: itemQuantity,
//       },
//     ]);
//     setItemCode("");
//     setItemQuery("");
//     setQuantity("1");
//   }

//   function createSerial() {
//     setSerialNumber(
//       `ST-${currentDate.replace(/-/g, "")}-${String(existingTransfers.length + 1).padStart(3, "0")}`,
//     );
//   }

//   function handleSelectSupplier(supplier: StockSupplier) {
//     setSupplierCode(supplier.supplierCode);
//     setName(supplier.supplierName);

//     setSupplierSuggestions([]);
//     setSupplierDropdownOpen(false);
//   }

//   async function handleSupplierSearch(
//     value: string,
//     searchType: "code" | "name"
//   ) {
//     const searchValue = value.trim();

//     if (searchValue.length < 2) {
//       setSupplierSuggestions([]);
//       setSupplierDropdownOpen(false);
//       return;
//     }

//     try {
//       setSupplierLoading(true);
//       setSupplierSearchType(searchType);

//       let result: StockSupplier[];

//       if (searchType === "code") {
//         result = await searchStockSupplierByCode(
//           searchValue,
//           ""
//         );
//       } else {
//         result = await searchStockSupplierByName(
//           "",
//           searchValue
//         );
//       }

//       setSupplierSuggestions(result);
//       setSupplierDropdownOpen(result.length > 0);
//     } catch (error) {
//       console.error("Supplier search error:", error);

//       setSupplierSuggestions([]);
//       setSupplierDropdownOpen(false);

//       notify("Unable to search suppliers.");
//     } finally {
//       setSupplierLoading(false);
//     }
//   }

//   function searchTransfer() {
//     const query = searchNumber.trim().toLowerCase();
//     if (!query) {
//       notify("Enter a stock transfer number to search.");
//       return;
//     }
//     const record = existingTransfers.find((item) =>
//       item.id.toLowerCase() === query ||
//       item.stockTransfer?.serialNumber.toLowerCase() === query ||
//       item.reference.toLowerCase() === query,
//     );
//     if (!record) {
//       notify("No stock transfer found with that number.");
//       return;
//     }
//     onFindTransfer(record);
//   }

//   async function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     if (fromWarehouse === toWarehouse) {
//       notify("Choose different source and destination warehouses.");
//       return;
//     }
//     if (!rows.length || rows.some((row) =>
//       !row.itemCode.trim() || !row.itemName.trim() ||
//       !Number.isFinite(row.quantity) || row.quantity <= 0,
//     )) {
//       notify("Add at least one item and check each transfer quantity.");
//       return;
//     }
//     if (!postingDate || !documentDate) {
//       notify("Choose valid posting and document dates.");
//       return;
//     }

//     const stockTransfer: StockTransferDetails = {
//       supplierCode: supplierCode.trim(),
//       name: name.trim(),
//       fromWarehouse,
//       toWarehouse,
//       inTransitDocumentNumber: inTransitDocumentNumber.trim(),
//       postingDate,
//       documentDate,
//       serialNumber: serialNumber.trim(),
//       rows,
//       modeOfTransport,
//       mobileNumber: mobileNumber.trim(),
//       licenseNumber: licenseNumber.trim(),
//       vehicleNumber: vehicleNumber.trim(),
//       driverName: driverName.trim(),
//       remarks: remarks.trim(),
//     };

//     setSaving(true);
//     try {
//       await onSave({
//         party: name.trim() || `${fromWarehouse} → ${toWarehouse}`,
//         amount: totalQuantity,
//         date: postingDate,
//         reference: inTransitDocumentNumber.trim() || serialNumber.trim() || "Stock Transfer",
//         details: `${rows.length} item${rows.length === 1 ? "" : "s"} · ${totalQuantity} units`,
//         stockTransfer,
//       });
//     } finally {
//       setSaving(false);
//     }
//   }

//   return (
//     <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
//       <FormTabs>
//         <section className="grpo-section">
//           <h3>Transfer and document details</h3>
//           <div className="stock-transfer-fields">
//             <div className="stock-transfer-supplier">

//               {/* Supplier Code */}
//               <div className="form-field supplier-search-field">
//                 <label htmlFor="supplier-code">
//                   Supplier code
//                 </label>

//                 <Input
//                   id="supplier-code"
//                   value={supplierCode}
//                   onChange={(event) => {
//                     const value = event.target.value;

//                     setSupplierCode(value);
//                     setName("");

//                     setSupplierSearchType("code");

//                     handleSupplierSearch(value, "code");
//                   }}
//                   onFocus={() => {
//                     if (supplierSuggestions.length > 0) {
//                       setSupplierDropdownOpen(true);
//                     }
//                   }}
//                   maxLength={50}
//                   placeholder="Search supplier code"
//                 />

//                 {supplierSearchType === "code" &&
//                   supplierDropdownOpen &&
//                   supplierSuggestions.length > 0 && (
//                     <div className="supplier-suggestion-list">

//                       {supplierSuggestions.map((supplier) => (
//                         <button
//                           key={supplier.supplierCode}
//                           type="button"
//                           className="supplier-suggestion-item"
//                           onClick={() =>
//                             handleSelectSupplier(supplier)
//                           }
//                         >
//                           <strong>{supplier.supplierCode}</strong>

//                           <span>{supplier.supplierName}</span>
//                         </button>
//                       ))}

//                     </div>
//                   )}
//               </div>

//               {/* Supplier Name */}
//               <div className="form-field supplier-search-field">
//                 <label htmlFor="supplier-name">
//                   Supplier name
//                 </label>

//                 <Input
//                   id="supplier-name"
//                   value={name}
//                   onChange={(event) => {
//                     const value = event.target.value;

//                     setName(value);
//                     setSupplierCode("");

//                     setSupplierSearchType("name");

//                     handleSupplierSearch(value, "name");
//                   }}
//                   onFocus={() => {
//                     if (supplierSuggestions.length > 0) {
//                       setSupplierDropdownOpen(true);
//                     }
//                   }}
//                   maxLength={100}
//                   placeholder="Search supplier name"
//                 />

//                 {supplierSearchType === "name" &&
//                   supplierDropdownOpen &&
//                   supplierSuggestions.length > 0 && (
//                     <div className="supplier-suggestion-list">

//                       {supplierSuggestions.map((supplier) => (
//                         <button
//                           key={supplier.supplierCode}
//                           type="button"
//                           className="supplier-suggestion-item"
//                           onClick={() =>
//                             handleSelectSupplier(supplier)
//                           }
//                         >
//                           <strong>{supplier.supplierCode}</strong>

//                           <span>{supplier.supplierName}</span>
//                         </button>
//                       ))}

//                     </div>
//                   )}
//               </div>

//               {supplierLoading && (
//                 <div className="supplier-loading">
//                   Searching suppliers...
//                 </div>
//               )}

//             </div>
//             <div className="stock-transfer-serial">
//               <Button type="button" variant="secondary" onClick={createSerial}>Serial</Button>
//             </div>
//             <label className="form-field"><span>From Whs</span><Select value={fromWarehouse} onChange={(event) => setFromWarehouse(event.target.value)}>{warehouses.map((warehouse) => <option key={warehouse}>{warehouse}</option>)}</Select></label>
//             <label className="form-field"><span>To Whs</span><Select value={toWarehouse} onChange={(event) => setToWarehouse(event.target.value)}>{warehouses.map((warehouse) => <option key={warehouse}>{warehouse}</option>)}</Select></label>
//             <label className="form-field"><span>InTransit DocNum</span><Input value={inTransitDocumentNumber} onChange={(event) => setInTransitDocumentNumber(event.target.value)} maxLength={100} /></label>
//             <label className="form-field"><span>Document no.</span><Input value={serialNumber || "Generated on save"} readOnly /></label>
//             <label className="form-field"><span>Posting date</span><Input type="date" value={postingDate} onChange={(event) => setPostingDate(event.target.value)} required /></label>
//             <label className="form-field"><span>Document date</span><Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required /></label>
//           </div>
//         </section>

//         <section className="grpo-section">
//           <div className="grpo-item-entry stock-transfer-item-entry">
//             <label className="form-field"><span>Choose item</span><Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}><option value="">Item</option>{products.map((product) => <option key={product.code} value={product.code}>{product.code} · {product.name}</option>)}</Select></label>
//             <label className="form-field"><span>Find item</span><Input list="stock-transfer-items" value={itemQuery} onChange={(event) => setItemQuery(event.target.value)} placeholder="Search item code or name" /><datalist id="stock-transfer-items">{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.name}</option>)}</datalist></label>
//             <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" max="1000000" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
//             <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
//             <div className="grpo-total-row stock-transfer-quantity"><span>Total qty</span><strong>{totalQuantity}</strong></div>
//           </div>
//           <div className="grpo-table-scroll">
//             <table className="grpo-table stock-transfer-table">
//               <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th></tr></thead>
//               <tbody>
//                 {rows.map((row) => (
//                   <tr key={row.lineId}>
//                     <td><Button variant="plain" aria-label={`Delete transfer item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
//                     <td>{row.lineId}</td>
//                     <td>{row.itemCode}</td>
//                     <td>{row.itemName}</td>
//                     <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
//                   </tr>
//                 ))}
//                 {!rows.length && <tr><td colSpan={5} className="grpo-empty-row">Add items to transfer between warehouses.</td></tr>}
//               </tbody>
//             </table>
//           </div>
//         </section>

//         <div className="stock-transfer-transport">
//           <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} maxLength={500} /></label>
//           <label className="form-field"><span>Mode of transport</span><Select value={modeOfTransport} onChange={(event) => setModeOfTransport(event.target.value)}><option value="">Select mode</option><option>Road</option><option>Rail</option><option>Air</option><option>Courier</option><option>Own vehicle</option></Select></label>
//           <label className="form-field"><span>Mobile no.</span><Input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} maxLength={30} /></label>
//           <label className="form-field"><span>License no.</span><Input value={licenseNumber} onChange={(event) => setLicenseNumber(event.target.value)} maxLength={50} /></label>
//           <label className="form-field"><span>Vehicle no.</span><Input value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value)} maxLength={30} /></label>
//           <label className="form-field"><span>Driver name</span><Input value={driverName} onChange={(event) => setDriverName(event.target.value)} maxLength={100} /></label>
//         </div>

//         <div className="grpo-actions stock-transfer-actions">
//           <label className="form-field"><span>Search stock transfer</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="ST-20261013-001" /></label>
//           <Button type="button" variant="secondary" onClick={searchTransfer}><Icon name="search" size={15} /> Search</Button>
//           <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//         </div>
//         <div className="modal-actions">
//           <Button variant="secondary" onClick={onCancel}>Cancel</Button>
//           <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Stock Transfer"}</Button>
//         </div>
//       </FormTabs>
//     </form>
//   );
// }

"use client";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import {
  handleDropdownKeyNavigation,
  useTransactionShortcuts,
} from "@/hooks/use-transaction-shortcuts";
import { createSerialManagedChecker, getAuthCredentials } from "@/services/api";
import { useEffect, useMemo, useState, useRef, type FormEvent } from "react";
import {
  searchStockSupplierByName,
  searchStockSupplierByCode,
  fillStockWarehouse,
  fillModeOfTransport,
  searchItem,
  fillItemDetails,
  type StockSupplier,
  type StockWarehouse,
  type ModeOfTransport,
  type StockItem,
} from "@/services/stock-supplier";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  StockTransferRow,
  StockTransferSerialAllocation,
} from "@/types/pos";


import {
  GetSeries,
  GetSeries1,
  findStockTransferPopup,
  getDSStockTransferResponse,
  getFindStockTransferResponse,
  getStockTransferBatchDetails,
  saveStockTransfer,
  type GetSeriestype,
  type GetSeriestype1,
  type StockFindPopupItem,
  type StockTransferGridItem,
  type StockTransferSavePayload,
} from "@/services/stock-supplier";

function formatApiDateForInput(raw: string | undefined | null, fallback: string): string {
  const value = String(raw ?? "").trim();
  if (!value) return fallback;

  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const slashMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = slashMatch[3];
    const month = first > 12 ? second : first;
    const day = first > 12 ? first : second;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return fallback;
}

function formatPopupDisplayDate(raw: string | undefined | null): string {
  const value = String(raw ?? "").trim();
  if (!value) return "-";
  return value.replace(/\s+12:00:00\s*(AM|PM)?$/i, "").trim();
}
type SerialItemRow = {
  itemCode: string;
  itemName: string;
  warehouse: string;
  quantity: number;
};

type SerialNumberRow = {
  serialNo: string;
  quantity: number;
  warehouse: string;
  agingDays: number;
};
type StockTransferFormProps = {
  currentDate: string;
  existingTransfers: BusinessTransaction[];
  onCancel: () => void;
  onFindTransfer: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};



const products = [
  { code: "Item", name: "Item" },
  { code: "BarCode", name: "BarCode" },

];

export function StockTransferForm({
  currentDate,
  existingTransfers,
  onCancel,
  onFindTransfer,
  onSave,
}: StockTransferFormProps) {
  const { notify } = useToast();
  const [supplierCode, setSupplierCode] = useState("");
  const [name, setName] = useState("");
  const [fromWarehouse, setFromWarehouse] = useState<string>("");
  const [toWarehouse, setToWarehouse] = useState<string>("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [serialNumber, setSerialNumber] = useState("");
  const [inTransitDocumentNumber, setInTransitDocumentNumber] = useState("");
  const [inTransitDocEntry, setInTransitDocEntry] = useState("");
  const [inTransitLoading, setInTransitLoading] = useState(false);
  const [itemCode, setItemCode] = useState("");
  const [type, setType] = useState("Item");
  const [itemQuery, setItemQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rows, setRows] = useState<StockTransferRow[]>([]);
  const [modeOfTransport, setModeOfTransport] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverName, setDriverName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [supplierSuggestions, setSupplierSuggestions] =
    useState<StockSupplier[]>([]);


  const [itemSuggestions, setItemSuggestions] = useState<StockItem[]>([]);
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);
  const [supplierLoading, setSupplierLoading] = useState(false);

  const [supplierDropdownOpen, setSupplierDropdownOpen] =
    useState(false);
  const [activeSupplierIndex, setActiveSupplierIndex] = useState(0);

  const [supplierSearchType, setSupplierSearchType] =
    useState<"code" | "name">("name");

  const [warehouses, setWarehouses] = useState<StockWarehouse[]>([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [modeOfTransportoptions, setModeOfTransportoptions] = useState<ModeOfTransport[]>([]);
  const [modeOfTransportLoading, setModeOfTransportLoading] = useState(false);


  const [serialPopupOpen, setSerialPopupOpen] = useState(false);
  const [transportPopupOpen, setTransportPopupOpen] = useState(false);

  const [screenMode, setScreenMode] = useState<"add" | "find" | "view">("add");
  const [foundDocEntry, setFoundDocEntry] = useState("");
  const [findPopupOpen, setFindPopupOpen] = useState(false);
  const [findLoading, setFindLoading] = useState(false);
  const [findResponseLoading, setFindResponseLoading] = useState(false);
  const [findResults, setFindResults] = useState<StockFindPopupItem[]>([]);
  const [findSearchQuery, setFindSearchQuery] = useState("");
  const [selectedFindDocEntry, setSelectedFindDocEntry] = useState("");

  const [serialItemData, setSerialItemData] =
    useState<GetSeriestype[]>([]);

  const [serialNumberData, setSerialNumberData] =
    useState<GetSeriestype1[]>([]);

  const [selectedSerialItem, setSelectedSerialItem] =
    useState<GetSeriestype | null>(null);

  const [selectedSerialNumbers, setSelectedSerialNumbers] =
    useState<string[]>([]);

  const [serialFind, setSerialFind] = useState("");
  const [serialNumberSearch, setSerialNumberSearch] = useState("");

  const [requiredQuantity, setRequiredQuantity] = useState("0");

  const [serialGridLoading, setSerialGridLoading] = useState(false);
  const [serialDetailsLoading, setSerialDetailsLoading] = useState(false);
  const [allocatedSerialItems, setAllocatedSerialItems] = useState<
    StockTransferSerialAllocation[]
  >([]);
  const allocatedSerialItemsRef = useRef<StockTransferSerialAllocation[]>([]);

  const serialRequestId = useRef(0);
  const needsResetOnRevealRef = useRef(false);


  const [serialLoadType, setSerialLoadType] = useState("Load");

  function resetFormFields() {
    setScreenMode("add");
    setFoundDocEntry("");
    setFindPopupOpen(false);
    setFindLoading(false);
    setFindResponseLoading(false);
    setFindResults([]);
    setFindSearchQuery("");
    setSelectedFindDocEntry("");
    setSupplierCode("");
    setName("");
    setFromWarehouse(warehouses[0]?.whsCode ?? "");
    setToWarehouse(warehouses[1]?.whsCode ?? "");
    setPostingDate(currentDate);
    setDocumentDate(currentDate);
    setSerialNumber("");
    setInTransitDocumentNumber("");
    setInTransitDocEntry("");
    setInTransitLoading(false);
    setItemCode("");
    setType("Item");
    setItemQuery("");
    setQuantity("1");
    setRows([]);
    setModeOfTransport(modeOfTransportoptions[0]?.mode ?? "");
    setMobileNumber("");
    setLicenseNumber("");
    setVehicleNumber("");
    setDriverName("");
    setRemarks("");
    setSearchNumber("");
    setSaving(false);
    setSupplierSuggestions([]);
    setSupplierDropdownOpen(false);
    setSupplierSearchType("name");
    setItemSuggestions([]);
    setItemDropdownOpen(false);
    setSerialPopupOpen(false);
    setTransportPopupOpen(false);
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
  const matchingProducts = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return products.filter((product) =>
      !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
    );
  }, [itemQuery]);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);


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

        const result = await searchItem(
          searchText,
          type,
          fromWarehouse
        );

        if (!cancelled) {
          setItemSuggestions(result);
          setActiveItemIndex(0);
          setItemDropdownOpen(result.length > 0);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Item search error:", error);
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
  useEffect(() => {
    async function loadWarehouses() {
      try {
        setWarehouseLoading(true);

        const userId = "1"; // Replace with your logged-in user ID

        const result = await fillStockWarehouse(userId);

        setWarehouses(result);

        if (result.length > 0) {
          setFromWarehouse(result[0].whsCode);
          setToWarehouse(result.length > 1 ? result[1].whsCode : "");
        } else {
          setFromWarehouse("");
          setToWarehouse("");
        }
      } catch (error) {
        setWarehouses([]);
        setFromWarehouse("");
        setToWarehouse("");
        console.error("Warehouse loading error:", error);
        notify("Unable to load warehouses.", "error");
      } finally {
        setWarehouseLoading(false);
      }
    }

    loadWarehouses();
  }, []);
  useEffect(() => {
    async function loadModeOfTransport() {
      try {
        setModeOfTransportLoading(true);

        const result = await fillModeOfTransport();

        setModeOfTransportoptions(result);

        // Set default mode of transport value
        if (result.length > 0) {
          setModeOfTransport(result[0].mode);
        }
      } catch (error) {
        console.error("Mode of transport loading error:", error);
        notify("Unable to load modes of transport.", "error");
      } finally {
        setModeOfTransportLoading(false);
      }
    }

    loadModeOfTransport();
  }, []);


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

    // If the user unselected all serials for an already-updated item,
    // remove its previously stored selection so unselected rows do not remain.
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

    // Store strictly what is currently selected right now (discarding any previously unselected rows).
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

  async function createSerial() {
    debugger;

    if (rows.length === 0) {
      notify("Please add at least one item.", "warning");
      return;
    }

    if (!fromWarehouse || !toWarehouse) {
      notify("Please select From Whs and To Whs.", "warning");
      return;
    }

    try {

      setSerialGridLoading(true);

      setSerialPopupOpen(false);
      setTransportPopupOpen(false);

      setSerialItemData([]);
      setSerialNumberData([]);

      setSelectedSerialItem(null);
      setSelectedSerialNumbers([]);

      setSerialFind("");
      setSerialNumberSearch("");

      const grid: StockTransferGridItem[] = rows.map((row, index) => ({
        LineId: index + 1,
        BaseEntry: Number(row.baseEntry || inTransitDocEntry) || 0,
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
        inTransitDocEntry ||
        rows.find((row) => row.baseEntry?.trim())?.baseEntry?.trim() ||
        "";
      // First API call
      const result = await GetSeries(
        inTransitDocumentNumber,
        supplierCode,
        toWarehouse,
        fromWarehouse,
        "1",
        baseEntry,
        grid
      );

      const items = result?.data ?? [];

      if (items.length === 0) {
        notify("No serial item details found.");
        return;
      }

      // Keep only previously allocated entries that still match loaded grid rows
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


      // Open popup
      setSerialPopupOpen(true);

      // Automatically select first row
      const firstItem = items[0];

      setSelectedSerialItem(firstItem);

      const storedFirst = findStoredAllocation(firstItem);
      setRequiredQuantity(
        String(storedFirst ? storedFirst.requiredQuantity : firstItem.Quantity || "0")
      );

      // Automatically call second API for first row
      await loadSerialDetails(firstItem);

    } catch (error) {

      console.error("GetSeries error:", error);

      notify("Unable to load serial item details.");

    } finally {

      setSerialGridLoading(false);
    }
  }

  async function loadSerialDetails(item: GetSeriestype) {
    debugger;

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

      // Ignore an older API response.
      if (requestId !== serialRequestId.current) {
        return;
      }

      if (!result?.status) {
        setSerialNumberData([]);
        setSelectedSerialNumbers([]);
        notify(result?.message || "No serial details found.", "error");
        return;
      }

      // IMPORTANT: Extract the data array from the response object.
      const serialItems = Array.isArray(result?.data)
        ? result.data
        : [];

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
        console.error("Serial details error:", error);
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
  const filteredSerialItems = useMemo(() => {

    const search = serialFind.trim().toLowerCase();

    return serialItemData.filter((item) =>
      [
        item.ItemCode,
        item.ItemName,
        item.WhsCode,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );

  }, [serialFind, serialItemData]);


  const currentSerialNumbers = useMemo(() => {
    const search = serialNumberSearch.trim().toLowerCase();

    return serialNumberData.filter((item) =>
      [
        item.DistNumber,
        item.ItemCode,
        item.WhsCode,
        item.SysNumber
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [serialNumberData, serialNumberSearch]);






  const allocatedQuantity = serialNumberData
    .filter((item) =>
      selectedSerialNumbers.includes(item.DistNumber)
    )
    .reduce(
      (sum, item) => sum + (Number(item.Quantity) || 0),
      0
    );

  const balanceQuantity =
    (Number(requiredQuantity) || 0) - allocatedQuantity;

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

  function handleSelectSupplier(supplier: StockSupplier) {
    setSupplierCode(supplier.supplierCode);
    setName(supplier.supplierName);

    setSupplierSuggestions([]);
    setSupplierDropdownOpen(false);
  }

  async function handleSupplierSearch(
    value: string,
    searchType: "code" | "name"
  ) {
    const searchValue = value.trim();

    if (searchValue.length < 2) {
      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);
      return;
    }

    try {
      setSupplierLoading(true);
      setSupplierSearchType(searchType);

      let result: StockSupplier[];

      if (searchType === "code") {
        result = await searchStockSupplierByCode(
          searchValue,
          ""
        );
      } else {
        result = await searchStockSupplierByName(
          "",
          searchValue
        );
      }

      setSupplierSuggestions(result);
      setActiveSupplierIndex(0);
      setSupplierDropdownOpen(result.length > 0);
    } catch (error) {
      console.error("Supplier search error:", error);

      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);

      notify("Unable to search suppliers.", "error");
    } finally {
      setSupplierLoading(false);
    }
  }
  const filteredSerialNumbers = useMemo(() => {
    const search = serialNumberSearch.toLowerCase();

    return serialNumberData.filter((item) =>
      [
        item.DistNumber,
        item.ItemCode,
        item.WhsCode,
        item.SysNumber,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [serialNumberData, serialNumberSearch]);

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

      const userId = "1"; // Replace with logged-in user ID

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

      const newRows: StockTransferRow[] = result.map(
        (detail, index) => ({
          lineId: index + 1,
          itemCode: detail.Product,
          itemName: detail.Description,
          inStock: Number(detail.InStock) || 0,
          quantity: Number(detail.Quantity) || 0,
          baseEntry: String(detail.BaseKey ?? ""),
          baseLine: String(detail.BaseLine ?? ""),
        })
      );

      setRows((current) => [
        ...current,
        ...newRows,
      ]);

      setItemCode("");
      setItemQuery("");
      setItemSuggestions([]);
      setItemDropdownOpen(false);

      notify("Item details loaded successfully.");
    } catch (error) {
      console.error("Item details error:", error);
      notify("Unable to load item details.", "error");
    } finally {
      setItemDetailsLoading(false);
    }
  }

  async function handleInTransitLookup() {
    if (!fromWarehouse.trim().toUpperCase().includes("INTRANS")) {
      return;
    }

    const docNum = inTransitDocumentNumber.trim();
    if (!docNum) {
      notify("Please enter InTransit DocNum.", "warning");
      return;
    }

    try {
      setInTransitLoading(true);
      const userId = "1";
      const result = await getDSStockTransferResponse(docNum, userId);

      if (result.status.toLowerCase() !== "success" || !result.header) {
        setInTransitDocEntry("");
        notify(result.message || "InTransit details not found.", "error");
        return;
      }

      const { header, items } = result;

      setInTransitDocumentNumber(header.docNum || docNum);
      setInTransitDocEntry(header.docEntry || "");
      setVehicleNumber(header.vehicleNo || "");
      setDriverName(header.driverName || "");
      setMobileNumber(header.mobileNo || "");
      setLicenseNumber(header.licenseNo || "");
      setModeOfTransport(header.modeofTransp || "");

      const loadedRows: StockTransferRow[] = items.map((item, index) => ({
        lineId: Number(item.lineId) || index + 1,
        itemCode: item.itemCode,
        itemName: item.description,
        inStock: Number(item.inStock) || 0,
        quantity: Number(item.quantity) || 0,
        baseEntry: item.baseKey || header.docEntry || "",
        baseLine: item.baseLine ?? "",
      }));

      setRows(loadedRows);
      allocatedSerialItemsRef.current = [];
      setAllocatedSerialItems([]);

      notify(result.message || "InTransit Details Fetched");
    } catch (error) {
      console.error("DSStockTransferResponse error:", error);
      setInTransitDocEntry("");
      notify(
        error instanceof Error
          ? error.message
          : "Unable to fetch InTransit details.",
        "error"
      );
    } finally {
      setInTransitLoading(false);
    }
  }

  function enterFindMode() {
    resetFormFields();
    setScreenMode("find");
    setFromWarehouse("");
    setToWarehouse("");
    setPostingDate("");
    setDocumentDate("");
    setModeOfTransport("");
    requestAnimationFrame(() => {
      const docInput = document.getElementById("st-doc-no");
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
      setFindLoading(true);
      const userId = "1";
      const items = await findStockTransferPopup(serialNumber, userId);
      setFindResults(items);
      setFindSearchQuery("");
      setSelectedFindDocEntry(items[0]?.docEntry ?? "");
      setFindPopupOpen(true);
    } catch (error) {
      console.error("FindPoup error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load stock transfer list.",
        "error"
      );
    } finally {
      setFindLoading(false);
    }
  }

  async function handleConfirmFindSelection(targetDocEntry?: string) {
    const docEntry = (targetDocEntry ?? selectedFindDocEntry).trim();
    if (!docEntry) {
      notify("Please select a stock transfer row.", "error");
      return;
    }

    try {
      setFindResponseLoading(true);
      const result = await getFindStockTransferResponse(docEntry);

      if (result.status.toLowerCase() !== "success" || !result.header) {
        notify(result.message || "Stock transfer details not found.", "error");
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
      setFromWarehouse(header.fromWarehouse || "");
      setToWarehouse(header.toWarehouse || "");
      setVehicleNumber(header.vehicleNo || "");
      setDriverName(header.driverName || "");
      setMobileNumber(header.mobileNo || "");
      setLicenseNumber(header.licenseNo || "");
      setModeOfTransport(header.modeofTransp || "");
      setInTransitDocumentNumber("");
      setInTransitDocEntry("");

      const loadedRows: StockTransferRow[] = items.map((item, index) => ({
        lineId: Number(item.lineId) || index + 1,
        itemCode: item.itemCode,
        itemName: item.description,
        inStock: Number(item.inStock) || 0,
        quantity: Number(item.quantity) || 0,
        baseEntry: item.baseKey || header.docEntry || "",
        baseLine: item.baseLine ?? "",
      }));

      setRows(loadedRows);
      allocatedSerialItemsRef.current = [];
      setAllocatedSerialItems([]);
      setFindPopupOpen(false);
      setScreenMode("view");
    } catch (error) {
      console.error("FindStockTransferResponse error:", error);
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load stock transfer details.",
        "error"
      );
    } finally {
      setFindResponseLoading(false);
    }
  }

  function searchTransfer() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a stock transfer number to search.");
      return;
    }
    const record = existingTransfers.find((item) =>
      item.id.toLowerCase() === query ||
      item.stockTransfer?.serialNumber.toLowerCase() === query ||
      item.reference.toLowerCase() === query,
    );
    if (!record) {
      notify("No stock transfer found with that number.");
      return;
    }
    onFindTransfer(record);
  }

  async function validateStockTransfer(): Promise<boolean> {
    const trimmedFromWhs = fromWarehouse.trim();
    const trimmedToWhs = toWarehouse.trim();

    if (!trimmedFromWhs) {
      notify("Please select From Whs.", "error");
      return false;
    }

    if (!trimmedToWhs) {
      notify("Please select To Whs.", "error");
      return false;
    }

    if (trimmedFromWhs === trimmedToWhs) {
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

      const lineId = row.lineId || i + 1;
      const curQty = Number(row.quantity);
      const curStk = Number(row.inStock);

      if (!Number.isFinite(curQty) || curQty <= 0) {
        notify(`Must give Qty > 0 in LineId : ${lineId}`, "error");
        return false;
      }

      if (curQty > (Number.isFinite(curStk) ? curStk : 0)) {
        notify(`Given Qty Exceed InStock in LineId : ${lineId}`, "error");
        return false;
      }
    }

    if (!postingDate || !documentDate) {
      notify("Choose valid posting and document dates.", "error");
      return false;
    }

    const trimmedInTransit = inTransitDocumentNumber.trim();
    if (trimmedInTransit.length > 0) {
      let resolvedDocEntry = inTransitDocEntry.trim();

      if (!resolvedDocEntry) {
        try {
          const transitLookup = await getDSStockTransferResponse(
            trimmedInTransit,
            "1"
          );
          if (
            transitLookup.status.toLowerCase() === "success" &&
            transitLookup.header?.docEntry
          ) {
            resolvedDocEntry = transitLookup.header.docEntry.trim();
            setInTransitDocEntry(resolvedDocEntry);
          }
        } catch {
          // If the InTransit lookup fails or has no matching OWTR DocEntry, skip DE-dependent checks
        }
      }

      if (resolvedDocEntry.length > 0) {
        if (!supplierCode.trim()) {
          setSupplierCode("");
          setName("");
          notify("Kindly Select Supplier Code Related With This Branch", "error");
          return false;
        }

        if (trimmedToWhs.length < 4) {
          notify("Kindly Select To Warehouse Related With This Branch", "error");
          return false;
        }

        if (trimmedFromWhs.toUpperCase() !== "INTRANS") {
          notify("Kindly Select From Warehouse - INTRANS", "error");
          return false;
        }
      }
    }

    return true;
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (screenMode !== "add") {
      return;
    }

    setSaving(true);
    try {
      const isValid = await validateStockTransfer();
      if (!isValid) {
        return;
      }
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
        matchedLines.map(async ({ row, matchedAllocation }) => {
          const [batchNumbers, serialManaged] = await Promise.all([
            getStockTransferBatchDetails({
              FromWhs: fromWarehouse,
              InTransNo: inTransitDocumentNumber.trim(),
              BaseEntry: String(row.baseEntry ?? ""),
              BaseLineId: String(row.baseLine ?? ""),
              ItemCode: row.itemCode,
              Quantity: Number(row.quantity),
            }),
            checkSerialManaged(row.itemCode),
          ]);

          return {
            ItemCode: row.itemCode,
            Quantity: String(row.quantity),
            WarehouseCode: toWarehouse,
            FromWarehouseCode: fromWarehouse,
            U_DRtnDate: null,
            U_DStkLine: null,
            U_SerialNo: null,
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

      const payload: StockTransferSavePayload = {
        CardCode: supplierCode.trim() || null,
        CardName: name.trim() || null,
        DocDate: postingDate,
        FromWarehouse: fromWarehouse,
        ToWarehouse: toWarehouse,
        Comments: remarks.trim() || null,
        U_IWizard: "Y",
        U_VehilceNo: vehicleNumber.trim() || null,
        U_DriverName: driverName.trim() || null,
        U_LRM: licenseNumber.trim() || null,
        U_mobno: mobileNumber.trim() || null,
        U_MOT: modeOfTransport.trim() || null,
        U_OWTRDE: inTransitDocEntry || inTransitDocumentNumber.trim() || null,
        U_InvDN: null,
        U_InvDE: null,
        TaxDate: documentDate,
        userId: userId,
        // userName: userName ||"manager",
        // password: password || "Gain@916",
        userName: "manager",
        password: "Gain@916",
        Series: "",
        StockTransferLines,
      };

      const result = await saveStockTransfer(payload);
      notify(result.message || "Stock transfer saved successfully.");
      resetFormFields();
    } catch (error) {
      console.error("Stock transfer save error:", error);
      const message =
        error instanceof Error ? error.message : "Unable to save stock transfer.";
      if (message.includes("Supplier Code Related With This Branch")) {
        setSupplierCode("");
        setName("");
      }
      notify(message, "error");
    } finally {
      setSaving(false);
    }
  }

  const isFindOrViewMode = screenMode !== "add";
  const areFieldsDisabled = screenMode !== "add";

  const filteredFindResults = useMemo(() => {
    const query = findSearchQuery.trim().toLowerCase();
    if (!query) return findResults;
    return findResults.filter((item) =>
      [
        item.docEntry,
        item.docNum,
        item.docDate,
        item.fromWhs,
        item.toWhs,
        item.seriesName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [findResults, findSearchQuery]);

  const hasTransportDetails = Boolean(
    modeOfTransport.trim() ||
    vehicleNumber.trim() ||
    driverName.trim() ||
    mobileNumber.trim() ||
    licenseNumber.trim() ||
    remarks.trim()
  );

  useTransactionShortcuts({
    hasOpenModal: serialPopupOpen || transportPopupOpen || findPopupOpen,
    onEscape: () => {
      setSerialPopupOpen(false);
      setTransportPopupOpen(false);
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
      if (areFieldsDisabled) return;
      const input = document.getElementById("stock-item-search");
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
      setTransportPopupOpen(true);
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
                  <h3>Transfer items</h3>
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
                  disabled={areFieldsDisabled}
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
                <label htmlFor="stock-item-search">
                  Find Item <kbd className="st-kbd">F6</kbd>
                </label>
                <div
                  className={`st-input-wrap${itemSearchLoading || itemDetailsLoading ? " has-status" : ""
                    }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="stock-item-search"
                    value={itemQuery}
                    disabled={areFieldsDisabled}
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
                    aria-label="Item suggestions"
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
              <table className={`st-table${isFindOrViewMode ? " is-find-view" : ""}`}>
                <thead>
                  <tr>
                    {!isFindOrViewMode && <th>Delete</th>}
                    <th>Line ID</th>
                    <th>{isFindOrViewMode ? "Product code" : "Item code"}</th>
                    <th>Item name</th>
                    {!isFindOrViewMode && <th>In Stock</th>}
                    <th>Quantity</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => (
                    <tr key={row.lineId}>
                      {!isFindOrViewMode && (
                        <td>
                          <Button
                            variant="plain"
                            tabIndex={-1}
                            className="st-remove-btn"
                            aria-label={`Delete transfer item ${row.itemName}`}
                            disabled={areFieldsDisabled}
                            onClick={() => {
                              setRows((current) =>
                                current.filter((item) => item.lineId !== row.lineId)
                              );
                              const remaining = allocatedSerialItemsRef.current.filter(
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

                      <td>
                        <span className="st-line-badge">{row.lineId}</span>
                      </td>
                      <td>
                        <span className="st-code-pill">{row.itemCode}</span>
                      </td>
                      <td>{row.itemName}</td>
                      {!isFindOrViewMode && (
                        <td>
                          <span
                            className={`st-stock-pill${(Number(row.inStock) || 0) <= 0 ? " is-low" : ""
                              }`}
                          >
                            {row.inStock}
                          </span>
                        </td>
                      )}

                      <td>
                        <Input
                          type="number"
                          min="0.01"
                          className="st-qty-input"
                          value={row.quantity}
                          disabled={areFieldsDisabled}
                          onChange={(event) =>
                            setRows((current) =>
                              current.map((item) =>
                                item.lineId === row.lineId
                                  ? {
                                    ...item,
                                    quantity: Number(event.target.value) || 0,
                                  }
                                  : item
                              )
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}

                  {!rows.length && (
                    <tr>
                      <td colSpan={isFindOrViewMode ? 4 : 6} className="st-empty-cell">
                        <div className="st-empty-inner">
                          <span className="st-empty-icon">
                            <Icon name="package" size={18} />
                          </span>
                          <span>
                            {isFindOrViewMode
                              ? "Click Search / Find to load stock transfer items."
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
                  <h3>Transfer and document details</h3>

                </div>
              </div>

            </div>

            <div className="stock-transfer-fields">

              <div className="form-field st-field st-field-full">
                <label htmlFor="st-doc-no">Document no.</label>
                <div className="st-serial-group">
                  <Input
                    id="st-doc-no"
                    value={serialNumber}
                    readOnly={screenMode !== "find"}
                    tabIndex={screenMode === "find" ? undefined : -1}
                    disabled={screenMode === "view"}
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
              {/* Supplier Code */}
              <div className="form-field st-field st-autocomplete">
                <label htmlFor="supplier-code">Supplier code</label>
                <div
                  className={`st-input-wrap${supplierLoading && supplierSearchType === "code" ? " has-status" : ""
                    }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="supplier-code"
                    value={supplierCode}
                    disabled={areFieldsDisabled}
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
                    <div className="st-dropdown" role="listbox" aria-label="Supplier code suggestions">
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

              {/* Supplier Name */}


              <div className="form-field st-field st-autocomplete">
                <label htmlFor="supplier-name">Supplier name</label>
                <div
                  className={`st-input-wrap${supplierLoading && supplierSearchType === "name" ? " has-status" : ""
                    }`}
                >
                  <span className="st-input-icon" aria-hidden="true">
                    <Icon name="search" size={14} />
                  </span>
                  <Input
                    id="supplier-name"
                    value={name}
                    disabled={areFieldsDisabled}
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
                    <div className="st-dropdown st-dropdown-right" role="listbox" aria-label="Supplier name suggestions">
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
                    setInTransitDocEntry("");
                    allocatedSerialItemsRef.current = [];
                    setAllocatedSerialItems([]);
                  }}
                  disabled={warehouseLoading || areFieldsDisabled}
                >
                  <option value="">
                    {warehouseLoading
                      ? "Loading..."
                      : screenMode === "add" && warehouses.length > 0
                        ? "Select Warehouse"
                        : ""}
                  </option>
                  {fromWarehouse &&
                    !warehouses.some((w) => w.whsCode === fromWarehouse) && (
                      <option value={fromWarehouse}>{fromWarehouse}</option>
                    )}
                  {warehouses.map((warehouse) => (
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
                  disabled={warehouseLoading || areFieldsDisabled}
                >
                  <option value="">
                    {warehouseLoading
                      ? "Loading..."
                      : screenMode === "add" && warehouses.length > 0
                        ? "Select Warehouse"
                        : ""}
                  </option>
                  {toWarehouse &&
                    !warehouses.some((w) => w.whsCode === toWarehouse) && (
                      <option value={toWarehouse}>{toWarehouse}</option>
                    )}
                  {warehouses.map((warehouse) => (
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

              <label className="form-field st-field st-field-full">
                <span>InTransit DocNum</span>
                <div className={`st-input-wrap no-icon${inTransitLoading ? " has-status" : ""}`}>
                  <Input
                    value={inTransitDocumentNumber}
                    disabled={areFieldsDisabled}
                    onChange={(event) => {
                      setInTransitDocumentNumber(event.target.value);
                      setInTransitDocEntry("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        if (fromWarehouse.trim().toUpperCase().includes("INTRANS")) {
                          handleInTransitLookup();
                        }
                      }
                    }}
                    maxLength={100}
                    placeholder={
                      fromWarehouse.trim().toUpperCase().includes("INTRANS")
                        ? "Enter DocNum & press Enter"
                        : "Enter transit document no."
                    }
                  />
                  {inTransitLoading && (
                    <span className="st-input-status">Fetching...</span>
                  )}
                </div>
              </label>
              <div className="form-field st-field st-field-full">
                <Button
                  type="button"
                  variant="primary"
                  className="st-serial-btn st-panel-primary-btn"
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
              </div>

              <div className="form-field st-field st-field-full">
                <Button
                  type="button"
                  variant="primary"
                  className={`st-transport-trigger st-panel-primary-btn${hasTransportDetails ? " has-values" : ""}`}
                  onClick={() => setTransportPopupOpen(true)}
                >
                  <Icon name="clipboard" size={14} />
                  <span>Transport &amp; remarks</span>
                  {hasTransportDetails && (
                    <span className="st-trigger-dot" aria-hidden="true" />
                  )}
                  <kbd className="st-kbd">F8</kbd>
                </Button>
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
          {isFindOrViewMode ? (
            <Button
              type="button"
              disabled={screenMode !== "view" || !foundDocEntry || findResponseLoading}
              onClick={() => window.print()}
            >
              <Icon name="receipt" size={16} /> Print
            </Button>
          ) : (
            <Button type="submit" disabled={saving}>
              <Icon name="check" size={16} />{" "}
              {saving ? "Saving..." : "Add Stock Transfer"}{" "}
              <kbd className="st-kbd">F5</kbd>
            </Button>
          )}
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
            {/* HEADER */}
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="grid" size={19} />
                </div>
                <div>
                  <h4>Serial No Allocation</h4>
                  <p>Select an item row and allocate serial numbers for transfer</p>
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
              {/* FIRST PANE: ITEMS */}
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
                                className={`st-serial-status-pill${stored ? " is-done" : ""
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

              {/* FILTER & REQUIRED QTY BAR */}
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

                <label
                  htmlFor="st-serial-req-qty"
                  className="st-serial-req-label"
                >
                  Required Quantity
                </label>

                <Input
                  id="st-serial-req-qty"
                  type="number"
                  min="0"
                  className="st-serial-req-input"
                  value={requiredQuantity}
                  onChange={(e) => setRequiredQuantity(e.target.value)}
                />
              </div>

              {/* SECOND PANE: SERIAL NUMBERS */}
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

            {/* FOOTER SUMMARY & ACTIONS */}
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
                  className={`st-serial-kpi ${balanceQuantity > 0 ? "is-pending" : "is-balanced"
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

      {/* TRANSPORT & REMARKS DIALOG */}
      {transportPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Transport & remarks"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setTransportPopupOpen(false);
            }
          }}
        >
          <div className="st-serial-dialog st-transport-dialog">
            <div className="st-serial-header">
              <div className="st-serial-title-group">
                <div className="st-serial-icon">
                  <Icon name="clipboard" size={19} />
                </div>
                <div>
                  <h4>Transport &amp; remarks</h4>
                  <p>Carrier, driver credentials, and optional transfer remarks</p>
                </div>
              </div>

              <div className="st-serial-header-right">
                <button
                  type="button"
                  className="st-serial-close"
                  aria-label="Close Transport & remarks popup"
                  onClick={() => setTransportPopupOpen(false)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>

            <div className="st-transport-dialog-body">
              <div className="stock-transfer-transport">
                <div className="st-transport-grid">
                  <label className="form-field st-field">
                    <span>Mode of transport</span>
                    <Select
                      value={modeOfTransport}
                      onChange={(event) => setModeOfTransport(event.target.value)}
                      disabled={modeOfTransportLoading || areFieldsDisabled}
                    >
                      <option value="">
                        {modeOfTransportLoading ? "Loading..." : "Select Mode of Transport"}
                      </option>
                      {modeOfTransport &&
                        !modeOfTransportoptions.some((m) => m.mode === modeOfTransport) && (
                          <option value={modeOfTransport}>{modeOfTransport}</option>
                        )}
                      {modeOfTransportoptions.map((mode) => (
                        <option key={mode.mode} value={mode.mode}>
                          {mode.mode}
                        </option>
                      ))}
                    </Select>
                  </label>

                  <label className="form-field st-field">
                    <span>Vehicle no.</span>
                    <Input
                      value={vehicleNumber}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setVehicleNumber(event.target.value)}
                      maxLength={30}
                      placeholder="Vehicle registration"
                    />
                  </label>

                  <label className="form-field st-field">
                    <span>Driver name</span>
                    <Input
                      value={driverName}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setDriverName(event.target.value)}
                      maxLength={100}
                      placeholder="Driver full name"
                    />
                  </label>

                  <label className="form-field st-field">
                    <span>Mobile no.</span>
                    <Input
                      value={mobileNumber}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setMobileNumber(event.target.value)}
                      maxLength={30}
                      placeholder="Contact number"
                    />
                  </label>

                  <label className="form-field st-field">
                    <span>License no.</span>
                    <Input
                      value={licenseNumber}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setLicenseNumber(event.target.value)}
                      maxLength={50}
                      placeholder="Driving license number"
                    />
                  </label>
                </div>

                <div className="st-remarks-wrap">
                  <label className="form-field st-field">
                    <span>Remarks</span>
                    <textarea
                      value={remarks}
                      disabled={areFieldsDisabled}
                      onChange={(event) => setRemarks(event.target.value)}
                      rows={4}
                      maxLength={500}
                      placeholder="Add notes, seal numbers, or dispatch instructions..."
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="st-serial-footer">
              <div className="st-serial-kpis">
                <div className="st-serial-kpi">
                  <span>Mode</span>
                  <strong>{modeOfTransport || "Not selected"}</strong>
                </div>
                {vehicleNumber.trim() && (
                  <div className="st-serial-kpi is-allocated">
                    <span>Vehicle</span>
                    <strong>{vehicleNumber.trim()}</strong>
                  </div>
                )}
              </div>

              <div className="st-serial-actions">
                <Button
                  type="button"
                  onClick={() => setTransportPopupOpen(false)}
                >
                  <Icon name="check" size={15} />
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* FIND STOCK TRANSFER POPUP DIALOG */}
      {findPopupOpen && (
        <div
          className="st-serial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Find Stock Transfer"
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
                  <h4>Find Stock Transfer</h4>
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
                  aria-label="Close Find Stock Transfer popup"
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
                        placeholder="Search DocNum, DocEntry, warehouse, series..."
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
                  <table className="st-serial-table st-find-table">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Doc Entry</th>
                        <th>Doc Num</th>
                        <th>Doc Date</th>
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
                                name="findStockTransferSelection"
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
                            <td>{item.fromWhs}</td>
                            <td>{item.toWhs}</td>
                            <td>{item.seriesName || "-"}</td>
                          </tr>
                        );
                      })}
                      {!filteredFindResults.length && (
                        <tr>
                          <td colSpan={7} className="st-serial-empty">
                            No stock transfer records found.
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

