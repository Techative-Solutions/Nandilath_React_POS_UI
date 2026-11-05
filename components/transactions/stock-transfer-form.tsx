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
import { useEffect, useMemo, useState, type FormEvent } from "react";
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
  StockTransferDetails,
  StockTransferRow,
} from "@/types/pos";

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
  const [fromWarehouse, setFromWarehouse] = useState<string>("TCR1-EGD");
  const [toWarehouse, setToWarehouse] = useState<string>("TCR1-JMJ");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [serialNumber, setSerialNumber] = useState("");
  const [inTransitDocumentNumber, setInTransitDocumentNumber] = useState("");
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
  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);
  const [supplierLoading, setSupplierLoading] = useState(false);

  const [supplierDropdownOpen, setSupplierDropdownOpen] =
    useState(false);

  const [supplierSearchType, setSupplierSearchType] =
    useState<"code" | "name">("name");

  const [warehouses, setWarehouses] = useState<StockWarehouse[]>([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [modeOfTransportoptions, setModeOfTransportoptions] = useState<ModeOfTransport[]>([]);
  const [modeOfTransportLoading, setModeOfTransportLoading] = useState(false);
  const [serialPopupOpen, setSerialPopupOpen] = useState(false);

  const [serialSearch1, setSerialSearch1] = useState("");
  const [serialSearch2, setSerialSearch2] = useState("");

  const [selectedSerial1, setSelectedSerial1] = useState<string | null>(null);
  const [selectedSerial2, setSelectedSerial2] = useState<string | null>(null);
  const matchingProducts = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return products.filter((product) =>
      !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
    );
  }, [itemQuery]);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);


  useEffect(() => {
    let cancelled = false;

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
  }, [itemQuery, type, fromWarehouse]);
  useEffect(() => {
    async function loadWarehouses() {
      try {
        setWarehouseLoading(true);

        const userId = "1"; // Replace with your logged-in user ID

        const result = await fillStockWarehouse(userId);

        setWarehouses(result);

        // Set default warehouse values
        if (result.length > 0) {
          setFromWarehouse(result[0].whsCode);

          if (result.length > 1) {
            setToWarehouse(result[1].whsCode);
          }
        }
      } catch (error) {
        console.error("Warehouse loading error:", error);
        notify("Unable to load warehouses.");
      } finally {
        setWarehouseLoading(false);
      }
    }

    loadWarehouses();
  }, []);
  useEffect(() => {
    async function loadModeOfTransport() {
      try {
        setWarehouseLoading(true);

        const result = await fillModeOfTransport();

        setModeOfTransportoptions(result);

        // Set default warehouse values
        if (result.length > 0) {
          setModeOfTransport(result[0].mode);

        }
      } catch (error) {
        console.error("Warehouse loading error:", error);
        notify("Unable to load warehouses.");
      } finally {
        setWarehouseLoading(false);
      }
    }

    loadModeOfTransport();
  }, []);

  function createSerial() {
    setSerialPopupOpen(true);
  }
  type SerialGridRow = {
    id: number;
    documentNo: string;
    itemCode: string;
    itemName: string;
    quantity: number;
  };

  const serialGrid1: SerialGridRow[] = [
    {
      id: 1,
      documentNo: "ST-001",
      itemCode: "ITEM001",
      itemName: "Product One",
      quantity: 10,
    },
    {
      id: 2,
      documentNo: "ST-002",
      itemCode: "ITEM002",
      itemName: "Product Two",
      quantity: 20,
    },
  ];

  const serialGrid2: SerialGridRow[] = [
    {
      id: 3,
      documentNo: "ST-003",
      itemCode: "ITEM003",
      itemName: "Product Three",
      quantity: 15,
    },
    {
      id: 4,
      documentNo: "ST-004",
      itemCode: "ITEM004",
      itemName: "Product Four",
      quantity: 25,
    },
  ];

  const filteredSerialGrid1 = useMemo(() => {
    const search = serialSearch1.trim().toLowerCase();

    return serialGrid1.filter((row) =>
      [
        row.documentNo,
        row.itemCode,
        row.itemName,
      ].some((value) => value.toLowerCase().includes(search)),
    );
  }, [serialSearch1]);

  const filteredSerialGrid2 = useMemo(() => {
    const search = serialSearch2.trim().toLowerCase();

    return serialGrid2.filter((row) =>
      [
        row.documentNo,
        row.itemCode,
        row.itemName,
      ].some((value) => value.toLowerCase().includes(search)),
    );
  }, [serialSearch2]);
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
      setSupplierDropdownOpen(result.length > 0);
    } catch (error) {
      console.error("Supplier search error:", error);

      setSupplierSuggestions([]);
      setSupplierDropdownOpen(false);

      notify("Unable to search suppliers.");
    } finally {
      setSupplierLoading(false);
    }
  }


  async function handleSelectItem(item: StockItem) {
    if (!fromWarehouse || !toWarehouse) {
      notify("Please select From Whs and To Whs.");
      return;
    }

    if (fromWarehouse === toWarehouse) {
      notify("Choose different source and destination warehouses.");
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
        notify("No item details found.");
        return;
      }

      const newRows: StockTransferRow[] = result.map(
        (detail, index) => ({
          lineId: Date.now() + index,
          itemCode: detail.Product,
          itemName: detail.Description,
          inStock: Number(detail.InStock) || 0,
          quantity: Number(detail.Quantity) || 0,
        })
      );

      setRows((current) => [
        ...current,
        ...newRows,
      ]);

      notify("Item details loaded successfully.");
    } catch (error) {
      console.error("Item details error:", error);
      notify("Unable to load item details.");
    } finally {
      setItemDetailsLoading(false);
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fromWarehouse === toWarehouse) {
      notify("Choose different source and destination warehouses.");
      return;
    }
    if (!rows.length || rows.some((row) =>
      !row.itemCode.trim() || !row.itemName.trim() ||
      !Number.isFinite(row.quantity) || row.quantity <= 0,
    )) {
      notify("Add at least one item and check each transfer quantity.");
      return;
    }
    if (!postingDate || !documentDate) {
      notify("Choose valid posting and document dates.");
      return;
    }

    const stockTransfer: StockTransferDetails = {
      supplierCode: supplierCode.trim(),
      name: name.trim(),
      fromWarehouse,
      toWarehouse,
      inTransitDocumentNumber: inTransitDocumentNumber.trim(),
      postingDate,
      documentDate,
      serialNumber: serialNumber.trim(),
      rows,
      modeOfTransport,
      mobileNumber: mobileNumber.trim(),
      licenseNumber: licenseNumber.trim(),
      vehicleNumber: vehicleNumber.trim(),
      driverName: driverName.trim(),
      remarks: remarks.trim(),
    };

    setSaving(true);
    try {
      await onSave({
        party: name.trim() || `${fromWarehouse} → ${toWarehouse}`,
        amount: totalQuantity,
        date: postingDate,
        reference: inTransitDocumentNumber.trim() || serialNumber.trim() || "Stock Transfer",
        details: `${rows.length} item${rows.length === 1 ? "" : "s"} · ${totalQuantity} units`,
        stockTransfer,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
      <FormTabs>
        <section className="grpo-section">
          <h3>Transfer and document details</h3>
          <div className="stock-transfer-fields">
            <div className="stock-transfer-supplier">

              {/* Supplier Code */}
              <div className="form-field supplier-search-field">
                <label htmlFor="supplier-code">
                  Supplier code
                </label>

                <Input
                  id="supplier-code"
                  value={supplierCode}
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
                  maxLength={50}
                  placeholder="Search supplier code"
                />

                {supplierSearchType === "code" &&
                  supplierDropdownOpen &&
                  supplierSuggestions.length > 0 && (
                    <div className="supplier-suggestion-list">

                      {supplierSuggestions.map((supplier) => (
                        <button
                          key={supplier.supplierCode}
                          type="button"
                          className="supplier-suggestion-item"
                          onClick={() =>
                            handleSelectSupplier(supplier)
                          }
                        >
                          <strong>{supplier.supplierCode}</strong>

                          <span>{supplier.supplierName}</span>
                        </button>
                      ))}

                    </div>
                  )}
              </div>

              {/* Supplier Name */}
              <div className="form-field supplier-search-field">
                <label htmlFor="supplier-name">
                  Supplier name
                </label>

                <Input
                  id="supplier-name"
                  value={name}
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
                  maxLength={100}
                  placeholder="Search supplier name"
                />

                {supplierSearchType === "name" &&
                  supplierDropdownOpen &&
                  supplierSuggestions.length > 0 && (
                    <div className="supplier-suggestion-list">

                      {supplierSuggestions.map((supplier) => (
                        <button
                          key={supplier.supplierCode}
                          type="button"
                          className="supplier-suggestion-item"
                          onClick={() =>
                            handleSelectSupplier(supplier)
                          }
                        >
                          <strong>{supplier.supplierCode}</strong>

                          <span>{supplier.supplierName}</span>
                        </button>
                      ))}

                    </div>
                  )}
              </div>

              {supplierLoading && (
                <div className="supplier-loading">
                  Searching suppliers...
                </div>
              )}

            </div>
            <div className="stock-transfer-serial">
              <Button
                type="button"
                variant="secondary"
                onClick={createSerial}
              >
                Serial
              </Button>
            </div>
            <label className="form-field">
              <span>From Whs</span>

              <Select
                value={fromWarehouse}
                onChange={(event) => setFromWarehouse(event.target.value)}
                disabled={warehouseLoading}
              >
                <option value="">
                  {warehouseLoading ? "Loading..." : "Select Warehouse"}
                </option>

                {warehouses.map((warehouse) => (
                  <option
                    key={warehouse.whsCode}
                    value={warehouse.whsCode}
                  >
                    {warehouse.whsCode}
                  </option>
                ))}
              </Select>
            </label>
            <label className="form-field">
              <span>To Whs</span>

              <Select
                value={toWarehouse}
                onChange={(event) => setToWarehouse(event.target.value)}
                disabled={warehouseLoading}
              >
                <option value="">
                  {warehouseLoading ? "Loading..." : "Select Warehouse"}
                </option>

                {warehouses.map((warehouse) => (
                  <option
                    key={warehouse.whsCode}
                    value={warehouse.whsCode}
                  >
                    {warehouse.whsCode}
                  </option>
                ))}
              </Select>
            </label>
            <label className="form-field"><span>InTransit DocNum</span><Input value={inTransitDocumentNumber} onChange={(event) => setInTransitDocumentNumber(event.target.value)} maxLength={100} /></label>
            <label className="form-field"><span>Document no.</span><Input value={serialNumber || "Generated on save"} readOnly /></label>
            <label className="form-field"><span>Posting date</span><Input type="date" value={postingDate} onChange={(event) => setPostingDate(event.target.value)} required /></label>
            <label className="form-field"><span>Document date</span><Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required /></label>
          </div>
        </section>

        <section className="grpo-section">
          <div className="grpo-item-entry stock-transfer-item-entry">
            <label className="form-field">
              <span>Choose Type</span>

              <Select
                value={type}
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
            <div className="form-field supplier-search-field">
              <label htmlFor="stock-item-search">
                Find Item
              </label>

              <Input
                id="stock-item-search"
                value={itemQuery}
                onChange={(event) => {
                  setItemQuery(event.target.value);
                  setItemCode("");
                }}
                placeholder="Search item code or name"
                autoComplete="off"
              />

              {itemSearchLoading && (
                <div className="supplier-loading">
                  Searching items...
                </div>
              )}

              {itemDropdownOpen && itemSuggestions.length > 0 && (
                <div className="supplier-suggestion-list">
                  {itemSuggestions.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      className="supplier-suggestion-item"
                      onClick={() => handleSelectItem(item)}
                    >

                      <span>{item.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {itemDetailsLoading && (
              <div className="supplier-loading">
                Loading item details...
              </div>
            )}
          </div>
          <div className="grpo-table-scroll">
            <table className="grpo-table stock-transfer-table">
              <thead>
                <tr>
                  <th>Delete</th>
                  <th>Line ID</th>
                  <th>Item code</th>
                  <th>Item name</th>
                  <th>In Stock</th>
                  <th>Quantity</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => (
                  <tr key={row.lineId}>
                    <td>
                      <Button
                        variant="plain"
                        onClick={() =>
                          setRows((current) =>
                            current.filter(
                              (item) => item.lineId !== row.lineId
                            )
                          )
                        }
                      >
                        <Icon name="close" size={15} />
                      </Button>
                    </td>

                    <td>{row.lineId}</td>
                    <td>{row.itemCode}</td>
                    <td>{row.itemName}</td>
                    <td>{row.inStock}</td>

                    <td>
                      <Input
                        type="number"
                        min="0.01"
                        value={row.quantity}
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
                    <td colSpan={5} className="grpo-empty-row">
                      Search and select an item to load item details.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stock-transfer-transport">
          <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} maxLength={500} /></label>

          <label className="form-field">
            <span>Mode of transport</span>

            <Select
              value={modeOfTransport}
              onChange={(event) => setModeOfTransport(event.target.value)}
              disabled={modeOfTransportLoading}
            >
              <option value="">
                {modeOfTransportLoading ? "Loading..." : "Select Mode of Transport"}
              </option>

              {modeOfTransportoptions.map((mode) => (
                <option
                  key={mode.mode}
                  value={mode.mode}
                >
                  {mode.mode}
                </option>
              ))}
            </Select>
          </label>


          <label className="form-field"><span>Mobile no.</span><Input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} maxLength={30} /></label>
          <label className="form-field"><span>License no.</span><Input value={licenseNumber} onChange={(event) => setLicenseNumber(event.target.value)} maxLength={50} /></label>
          <label className="form-field"><span>Vehicle no.</span><Input value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value)} maxLength={30} /></label>
          <label className="form-field"><span>Driver name</span><Input value={driverName} onChange={(event) => setDriverName(event.target.value)} maxLength={100} /></label>
        </div>

        <div className="grpo-actions stock-transfer-actions">
          <label className="form-field"><span>Search stock transfer</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="ST-20261013-001" /></label>
          <Button type="button" variant="secondary" onClick={searchTransfer}><Icon name="search" size={15} /> Search</Button>
          <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Stock Transfer"}</Button>
        </div>

        {/* Serial Popup */}
        {serialPopupOpen && (
          <div className="serial-popup-overlay">
            <div className="serial-popup">

              <div className="serial-popup-header">
                <h3>Serial Selection</h3>

                <Button
                  type="button"
                  variant="plain"
                  onClick={() => setSerialPopupOpen(false)}
                >
                  <Icon name="close" size={18} />
                </Button>
              </div>

              <div className="serial-popup-content">

                {/* GRID 1 */}
                <div className="serial-grid-section">

                  <h4>Grid 1 - Stock Transfer</h4>

                  <Input
                    value={serialSearch1}
                    onChange={(event) =>
                      setSerialSearch1(event.target.value)
                    }
                    placeholder="Search document no, item code or name"
                  />

                  <div className="serial-grid-scroll">
                    <table className="grpo-table">

                      <thead>
                        <tr>
                          <th>Select</th>
                          <th>Document No</th>
                          <th>Item Code</th>
                          <th>Item Name</th>
                          <th>Quantity</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSerialGrid1.map((row) => (
                          <tr
                            key={row.id}
                            onClick={() =>
                              setSelectedSerial1(row.documentNo)
                            }
                            className={
                              selectedSerial1 === row.documentNo
                                ? "serial-selected-row"
                                : ""
                            }
                          >
                            <td>
                              <input
                                type="radio"
                                name="serial-grid-1"
                                checked={
                                  selectedSerial1 === row.documentNo
                                }
                                onChange={() =>
                                  setSelectedSerial1(row.documentNo)
                                }
                              />
                            </td>

                            <td>{row.documentNo}</td>
                            <td>{row.itemCode}</td>
                            <td>{row.itemName}</td>
                            <td>{row.quantity}</td>
                          </tr>
                        ))}

                        {!filteredSerialGrid1.length && (
                          <tr>
                            <td colSpan={5}>
                              No records found.
                            </td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>

                </div>

                {/* GRID 2 */}
                <div className="serial-grid-section">

                  <h4>Grid 2 - In Transit</h4>

                  <Input
                    value={serialSearch2}
                    onChange={(event) =>
                      setSerialSearch2(event.target.value)
                    }
                    placeholder="Search document no, item code or name"
                  />

                  <div className="serial-grid-scroll">
                    <table className="grpo-table">

                      <thead>
                        <tr>
                          <th>Select</th>
                          <th>Document No</th>
                          <th>Item Code</th>
                          <th>Item Name</th>
                          <th>Quantity</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSerialGrid2.map((row) => (
                          <tr
                            key={row.id}
                            onClick={() =>
                              setSelectedSerial2(row.documentNo)
                            }
                            className={
                              selectedSerial2 === row.documentNo
                                ? "serial-selected-row"
                                : ""
                            }
                          >
                            <td>
                              <input
                                type="radio"
                                name="serial-grid-2"
                                checked={
                                  selectedSerial2 === row.documentNo
                                }
                                onChange={() =>
                                  setSelectedSerial2(row.documentNo)
                                }
                              />
                            </td>

                            <td>{row.documentNo}</td>
                            <td>{row.itemCode}</td>
                            <td>{row.itemName}</td>
                            <td>{row.quantity}</td>
                          </tr>
                        ))}

                        {!filteredSerialGrid2.length && (
                          <tr>
                            <td colSpan={5}>
                              No records found.
                            </td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>

                </div>

              </div>

              {/* POPUP ACTIONS */}
              <div className="serial-popup-actions">

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSerialPopupOpen(false)}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  onClick={() => {

                    if (!selectedSerial1 && !selectedSerial2) {
                      notify("Please select a record from either grid.");
                      return;
                    }

                    const selectedRows = [
                      ...serialGrid1.filter(
                        (row) =>
                          row.documentNo === selectedSerial1
                      ),
                      ...serialGrid2.filter(
                        (row) =>
                          row.documentNo === selectedSerial2
                      ),
                    ];

                    const newRows: StockTransferRow[] =
                      selectedRows.map((row, index) => ({
                        lineId: Date.now() + index,
                        itemCode: row.itemCode,
                        itemName: row.itemName,
                        inStock: row.quantity,
                        quantity: row.quantity,
                      }));

                    setRows((current) => [
                      ...current,
                      ...newRows,
                    ]);

                    setSerialPopupOpen(false);

                    notify("Selected records added successfully.");
                  }}
                >
                  Select
                </Button>

              </div>

            </div>
          </div>
        )}

      </FormTabs>
    </form>
  );
}

