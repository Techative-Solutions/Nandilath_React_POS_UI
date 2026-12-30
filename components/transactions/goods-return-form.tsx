// "use client";

// import { useMemo, useState, type FormEvent } from "react";
// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { useToast } from "@/hooks/use-toast";
// import { formatCurrency } from "@/services/orders";
// import type {
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   GoodsReturnDetails,
//   GRPORow,
// } from "@/types/pos";

// type GoodsReturnFormProps = {
//   currentDate: string;
//   existingReturns: BusinessTransaction[];
//   goodsReceipts: BusinessTransaction[];
//   onCancel: () => void;
//   onFindReturn: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const supplierCatalog = [
//   { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", city: "Kochi", zipCode: "682001" },
//   { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", city: "Ernakulam", zipCode: "682011" },
//   { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", city: "Thrissur", zipCode: "680001" },
// ];

// const itemCatalog = [
//   { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
//   { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
//   { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
//   { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
//   { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
// ];  

// function numeric(value: string) {
//   const amount = Number(value);
//   return Number.isFinite(amount) ? amount : 0;
// }

// function newRow(lineId: number, product: typeof itemCatalog[number], quantity: number): GRPORow {
//   return {
//     lineId,
//     itemCode: product.code,
//     itemName: product.name,
//     quantity,
//     unitCost: product.cost,
//     taxCode: product.taxCode,
//     warehouse: "Main",
//   };
// }

// export function GoodsReturnForm({
//   currentDate,
//   existingReturns,
//   goodsReceipts,
//   onCancel,
//   onFindReturn,
//   onSave,
// }: GoodsReturnFormProps) {
//   const { notify } = useToast();
//   const [supplierName, setSupplierName] = useState("");
//   const [supplierCode, setSupplierCode] = useState("");
//   const [phone, setPhone] = useState("");
//   const [street, setStreet] = useState("");
//   const [block, setBlock] = useState("");
//   const [city, setCity] = useState("");
//   const [zipCode, setZipCode] = useState("");
//   const [shipFrom, setShipFrom] = useState("Main");
//   const [serialNumber, setSerialNumber] = useState("");
//   const [receivedDate, setReceivedDate] = useState(currentDate);
//   const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
//   const [itemCode, setItemCode] = useState("");
//   const [itemSearch, setItemSearch] = useState("");
//   const [itemQuantity, setItemQuantity] = useState("1");
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [vendorReference, setVendorReference] = useState("");
//   const [indicator, setIndicator] = useState("Default");
//   const [freight, setFreight] = useState("0");
//   const [discountPercent, setDiscountPercent] = useState("0");
//   const [rounding, setRounding] = useState("0");
//   const [remarks, setRemarks] = useState("");
//   const [searchNumber, setSearchNumber] = useState("");
//   const [saving, setSaving] = useState(false);

//   const matchingItems = useMemo(() => {
//     const query = itemSearch.trim().toLowerCase();
//     return itemCatalog.filter((item) =>
//       !query || [item.code, item.name].some((value) => value.toLowerCase().includes(query)),
//     );
//   }, [itemSearch]);
//   const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
//   const subtotal = Math.round(rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100) / 100;
//   const discountAmount = Math.round(subtotal * numeric(discountPercent)) / 100;
//   const tax = Math.round(rows.reduce((sum, row) => {
//     const rate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
//     return sum + row.quantity * row.unitCost * (1 - numeric(discountPercent) / 100) * rate / 100;
//   }, 0) * 100) / 100;
//   const total = Math.round((subtotal - discountAmount + numeric(freight) + numeric(rounding) + tax) * 100) / 100;

//   function selectSupplier(name: string) {
//     setSupplierName(name);
//     const selected = supplierCatalog.find((supplier) => supplier.name.toLowerCase() === name.trim().toLowerCase());
//     if (!selected) return;
//     setSupplierCode(selected.code);
//     setPhone(selected.phone);
//     setStreet(selected.street);
//     setBlock("");
//     setCity(selected.city);
//     setZipCode(selected.zipCode);
//   }

//   function addItem() {
//     const product = itemCatalog.find((item) => item.code === itemCode) ??
//       itemCatalog.find((item) => item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
//         item.name.toLowerCase() === itemSearch.trim().toLowerCase());
//     const quantity = Number(itemQuantity);
//     if (!product) {
//       notify("Select an item from the demo item catalog.");
//       return;
//     }
//     if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
//       notify("Enter a valid return quantity.");
//       return;
//     }
//     if (rows.length >= 50) {
//       notify("A goods return can contain at most 50 item rows.");
//       return;
//     }
//     setRows((current) => [...current, newRow(Math.max(0, ...current.map((row) => row.lineId)) + 1, product, quantity)]);
//     setItemCode("");
//     setItemSearch("");
//     setItemQuantity("1");
//   }

//   function copyFromGRPO() {
//     const source = goodsReceipts.find((receipt) => receipt.grpo?.rows.length);
//     if (!source?.grpo) {
//       notify("No saved GRPO item rows are available to copy.");
//       return;
//     }
//     setRows(source.grpo.rows.map((row) => ({ ...row })));
//     setSupplierName(source.party);
//     setSupplierCode(source.grpo.supplierCode);
//     setPhone(source.grpo.phone);
//     setStreet(source.grpo.street);
//     setBlock(source.grpo.block);
//     setCity(source.grpo.city);
//     setZipCode(source.grpo.zipCode);
//     setShipFrom(source.grpo.shipFrom);
//     setVendorReference(source.grpo.vendorReference || source.reference);
//     notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
//   }

//   function createSerial() {
//     setSerialNumber(`GRET-${currentDate.replace(/-/g, "")}-${String(existingReturns.length + 1).padStart(3, "0")}`);
//   }

//   async function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     if (supplierName.trim().length < 2) {
//       notify("Enter a supplier name.");
//       return;
//     }
//     if (!rows.length || rows.some((row) =>
//       !row.itemCode.trim() || !row.itemName.trim() || !Number.isFinite(row.quantity) ||
//       row.quantity <= 0 || !Number.isFinite(row.unitCost) || row.unitCost < 0,
//     )) {
//       notify("Add return items and check each item code, quantity, and unit cost.");
//       return;
//     }
//     if (subtotal <= 0 || total <= 0 || subtotal > 1_000_000_000) {
//       notify("Enter a valid return amount.");
//       return;
//     }
//     if (
//       numeric(discountPercent) < 0 || numeric(discountPercent) > 100 ||
//       numeric(freight) < 0 || Math.abs(numeric(rounding)) > 100_000
//     ) {
//       notify("Check freight, discount, and rounding values.");
//       return;
//     }

//     const goodsReturn: GoodsReturnDetails = {
//       supplierCode: supplierCode.trim(),
//       phone: phone.trim(),
//       street: street.trim(),
//       block: block.trim(),
//       city: city.trim(),
//       zipCode: zipCode.trim(),
//       shipFrom,
//       grnNumber: "",
//       serialNumber: serialNumber.trim(),
//       gstNumber: "",
//       receivedDate,
//       supplierInvoiceDate,
//       registerMode: "GoodsReturn",
//       indicator,
//       rows,
//       totalQuantity,
//       vendorReference: vendorReference.trim(),
//       totalBeforeDiscount: subtotal,
//       freight: numeric(freight),
//       discountPercent: numeric(discountPercent),
//       discountAmount,
//       rounding: numeric(rounding),
//       tax,
//       total,
//       remarks: remarks.trim(),
//     };
//     const input: CreateBusinessTransactionInput = {
//       party: supplierName.trim(),
//       amount: total,
//       date: receivedDate,
//       reference: vendorReference.trim() || serialNumber.trim() || "Goods Return",
//       details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//       goodsReturn,
//     };

//     setSaving(true);
//     try {
//       await onSave(input);
//     } finally {
//       setSaving(false);
//     }
//   }

//   function searchReturn() {
//     const query = searchNumber.trim().toLowerCase();
//     if (!query) {
//       notify("Enter a goods return number to search.");
//       return;
//     }
//     const found = existingReturns.find((record) =>
//       record.id.toLowerCase() === query ||
//       record.goodsReturn?.serialNumber.toLowerCase() === query ||
//       record.reference.toLowerCase() === query,
//     );
//     if (!found) {
//       notify("No goods return found with that number.");
//       return;
//     }
//     onFindReturn(found);
//   }

//   return (
//     <form noValidate className="grpo-form" onSubmit={submit}>
//       <FormTabs>
//       <section className="grpo-section">
//         <h3>Supplier and return details</h3>
//         <div className="grpo-fields">
//           <label className="form-field">
//             <span>Supplier code</span>
//             <Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} />
//           </label>
//           <label className="form-field">
//             <span>Supplier name</span>
//             <Input list="goods-return-suppliers" value={supplierName} onChange={(event) => selectSupplier(event.target.value)} maxLength={100} required />
//             <datalist id="goods-return-suppliers">{supplierCatalog.map((supplier) => <option key={supplier.code} value={supplier.name} />)}</datalist>
//           </label>
//           <label className="form-field">
//             <span>Mobile no.</span>
//             <Input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} />
//           </label>
//           <label className="form-field">
//             <span>Street</span>
//             <Input value={street} onChange={(event) => setStreet(event.target.value)} maxLength={100} />
//           </label>
//           <label className="form-field">
//             <span>Block</span>
//             <Input value={block} onChange={(event) => setBlock(event.target.value)} maxLength={100} />
//           </label>
//           <label className="form-field">
//             <span>City</span>
//             <Input value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} />
//           </label>
//           <label className="form-field">
//             <span>ZIP code</span>
//             <Input value={zipCode} onChange={(event) => setZipCode(event.target.value)} maxLength={20} />
//           </label>
//           <label className="form-field">
//             <span>Ship from</span>
//             <Select value={shipFrom} onChange={(event) => setShipFrom(event.target.value)}>
//               <option>Main</option><option>Branch</option><option>Supplier warehouse</option>
//             </Select>
//           </label>
//           <label className="form-field">
//             <span>Document no.</span>
//             <Input value="Generated on save" readOnly />
//           </label>
//           <label className="form-field">
//             <span>Received date</span>
//             <Input type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} required />
//           </label>
//           <label className="form-field">
//             <span>Supplier invoice date</span>
//             <Input type="date" value={supplierInvoiceDate} onChange={(event) => setSupplierInvoiceDate(event.target.value)} required />
//           </label>
//           <label className="form-field">
//             <span>Serial no.</span>
//             <span className="grpo-serial-control">
//               <Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} />
//               <Button type="button" variant="secondary" onClick={createSerial}>Serial</Button>
//             </span>
//           </label>
//           <label className="form-field">
//             <span>Register mode</span>
//             <Input value="GoodsReturn" readOnly />
//           </label>
//         </div>
//       </section>

//       <section className="grpo-section">
//         <div className="grpo-item-entry">
//           <label className="form-field">
//             <span>Choose from</span>
//             <Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}>
//               <option value="">Item</option>
//               {itemCatalog.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
//             </Select>
//           </label>
//           <label className="form-field">
//             <span>Find item</span>
//             <Input list="goods-return-items" value={itemSearch} onChange={(event) => setItemSearch(event.target.value)} placeholder="Search item code or name" />
//             <datalist id="goods-return-items">{matchingItems.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</datalist>
//           </label>
//           <label className="form-field">
//             <span>Return quantity</span>
//             <Input type="number" min="0.01" step="0.01" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} />
//           </label>
//           <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
//           <label className="form-field">
//             <span>Total quantity</span>
//             <Input value={totalQuantity} readOnly />
//           </label>
//         </div>
//         <div className="grpo-table-scroll">
//           <table className="grpo-table">
//             <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Return quantity</th><th>Unit cost</th><th>Tax code</th><th>Warehouse</th><th>Line total</th></tr></thead>
//             <tbody>
//               {rows.map((row) => (
//                 <tr key={row.lineId}>
//                   <td><Button variant="plain" aria-label={`Delete return item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
//                   <td>{row.lineId}</td>
//                   <td><Input value={row.itemCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemCode: event.target.value } : item))} maxLength={50} /></td>
//                   <td><Input value={row.itemName} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemName: event.target.value } : item))} maxLength={120} /></td>
//                   <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
//                   <td><Input type="number" min="0" max="1000000000" step="0.01" value={row.unitCost} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, unitCost: Number(event.target.value) || 0 } : item))} /></td>
//                   <td><Select value={row.taxCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, taxCode: event.target.value } : item))}><option>GST 0%</option><option>GST 5%</option><option>GST 12%</option><option>GST 18%</option><option>GST 28%</option></Select></td>
//                   <td><Select value={row.warehouse} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, warehouse: event.target.value } : item))}><option>Main</option><option>Branch</option><option>Supplier warehouse</option></Select></td>
//                   <td className="grpo-line-total">{formatCurrency(row.quantity * row.unitCost)}</td>
//                 </tr>
//               ))}
//               {rows.length === 0 && <tr><td colSpan={9} className="grpo-empty-row">Copy a GRPO or select items to record a return.</td></tr>}
//             </tbody>
//           </table>
//         </div>
//       </section>

//       <div className="grpo-bottom-grid">
//         <section className="grpo-section grpo-reference-fields">
//           <label className="form-field"><span>Vendor reference no.</span><Input value={vendorReference} onChange={(event) => setVendorReference(event.target.value)} maxLength={100} /></label>
//           <label className="form-field">
//             <span>Indicator</span>
//             <Select value={indicator} onChange={(event) => setIndicator(event.target.value)}><option>Default</option><option>Information</option><option>Warning</option></Select>
//           </label>
//           <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} /></label>
//         </section>
//         <section className="grpo-section grpo-totals">
//           <h3>Amount summary</h3>
//           <div className="grpo-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
//           <label className="form-field"><span>Freight</span><Input type="number" min="0" max="1000000000" step="0.01" value={freight} onChange={(event) => setFreight(event.target.value)} /></label>
//           <div className="grpo-discount-row">
//             <label className="form-field"><span>Discount %</span><Input type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} /></label>
//             <label className="form-field"><span>Discount amount</span><Input value={formatCurrency(discountAmount)} readOnly /></label>
//           </div>
//           <label className="form-field"><span>Rounding</span><Input type="number" min="-100000" max="100000" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} /></label>
//           <label className="form-field"><span>Tax amount</span><Input value={formatCurrency(tax)} readOnly /></label>
//           <div className="grpo-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
//         </section>
//       </div>

//       <div className="grpo-actions">
//         <Button type="button" variant="secondary" onClick={copyFromGRPO}>Copy from GRPO</Button>
//         <label className="form-field"><span>Search goods return</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="GRET-2026-0004" /></label>
//         <Button type="button" variant="secondary" onClick={searchReturn}><Icon name="search" size={15} /> Search</Button>
//         <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//       </div>
//       <div className="modal-actions">
//         <Button variant="secondary" onClick={onCancel}>Cancel</Button>
//         <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Goods Return"}</Button>
//       </div>
//       </FormTabs>
//     </form>
//   );
// }


// "use client";

// import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
// import { Button } from "@/components/ui/button";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { handleDropdownKeyNavigation, useTransactionShortcuts } from "@/hooks/use-transaction-shortcuts";
// import {
//   fillGRPOAPShipFrom,
//   fillGRPOShipFromList,
//   fillGRPOShiptoAddress,
//   fillGRPOTaxCodes,
//   fillGRPOWarehouses,
//   searchGRPOCustomer,
//   type GRPOCustomerSearchItem,
//   type GRPOShipToAddress,
// } from "@/services/grpo";
// import { formatCurrency } from "@/services/orders";
// import type { BusinessTransaction, CreateBusinessTransactionInput, GoodsReturnDetails, GRPORow } from "@/types/pos";

// type GoodsReturnFormProps = {
//   currentDate: string;
//   existingReturns: BusinessTransaction[];
//   goodsReceipts: BusinessTransaction[];
//   onCancel: () => void;
//   onFindReturn: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const products = [
//   { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
//   { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
//   { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
//   { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
//   { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
// ];
// type Product = (typeof products)[number];

// type FreightRow = { id: string; freightName: string; remarks: string; netAmount: string; taxCode: string };
// const newFreight = (): FreightRow => ({ id: `freight-${Date.now()}-${Math.random()}`, freightName: "", remarks: "", netAmount: "0.00", taxCode: "SG+CG@0" });

// const discountFields = [
//   ["cashDiscount", "Cash Discount", "grpo-col-cash-disc"],
//   ["discount1", "Discount1", "grpo-col-disc"],
//   ["discount2", "Discount2", "grpo-col-disc"],
//   ["discount3", "Discount3", "grpo-col-disc"],
//   ["discount4", "Discount4", "grpo-col-disc"],
// ] as const;

// const num = (value: string | number) => (Number.isFinite(Number(value)) ? Number(value) : 0);
// const round = (value: number) => Math.round(value * 100) / 100;
// const codeRate = (code: string) => Number(code.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
// const rowRate = (row: GRPORow) => (Number.isFinite(row.taxPercent) ? Number(row.taxPercent) : codeRate(row.taxCode));
// const lineTotal = (row: GRPORow) =>
//   round(discountFields.reduce(
//     (amount, [key]) => amount * (1 - Math.min(100, Math.max(0, num(row[key] ?? 0))) / 100),
//     num(row.quantity) * num(row.unitCost),
//   ));

// function Modal({ title, subtitle, onClose, footer, className = "st-transport-dialog", nested, children }: {
//   title: string; subtitle: string; onClose: () => void; footer?: ReactNode; className?: string; nested?: boolean; children: ReactNode;
// }) {
//   return (
//     <div
//       className={`st-serial-backdrop${nested ? " grpo-nested-backdrop" : ""}`}
//       role="dialog" aria-modal="true" aria-label={title}
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div className={`st-serial-dialog ${className}`}>
//         <div className="st-serial-header">
//           <div className="st-serial-title-group">
//             <div className="st-serial-icon"><Icon name="receipt" size={18} /></div>
//             <div><h4>{title}</h4><p>{subtitle}</p></div>
//           </div>
//           <div className="st-serial-header-right">
//             <button type="button" className="st-serial-close" aria-label={`Close ${title}`} onClick={onClose}>
//               <Icon name="close" size={16} />
//             </button>
//           </div>
//         </div>
//         <div className="st-transport-dialog-body">{children}</div>
//         <div className="st-serial-footer">
//           <div className="st-serial-actions">
//             {footer ?? <Button type="button" onClick={onClose}><Icon name="check" size={15} /> DONE</Button>}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// type SearchType = "code" | "name" | "phone";

// type SupplierSearchProps = {
//   supplierCode: string;
//   supplierName: string;
//   phone: string;
//   disabled?: boolean;
//   onType: (type: SearchType, value: string) => void;
//   onSelect: (item: GRPOCustomerSearchItem) => void;
// };

// function SupplierSearch({ supplierCode, supplierName, phone, disabled, onType, onSelect }: SupplierSearchProps) {
//   const { notify } = useToast();
//   // The field being typed in. null means don't search (e.g. just after selecting).
//   const [typing, setTyping] = useState<SearchType | null>(null);
//   const [results, setResults] = useState<GRPOCustomerSearchItem[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [activeIndex, setActiveIndex] = useState(0);
//   const values = { code: supplierCode, name: supplierName, phone };

//   useEffect(() => {
//     setResults([]);
//     setActiveIndex(0);
//     const custCode = supplierCode.trim();
//     const custName = supplierName.trim();
//     const mobileNo = phone.trim();
//     const searchText = typing === "code" ? custCode : typing === "name" ? custName : typing === "phone" ? mobileNo : "";
//     if (!typing || searchText.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setLoading(true);
//         const list = await searchGRPOCustomer(
//           // A mobile search must not be narrowed by the supplier already on screen.
//           typing === "phone"
//             ? { searchType: typing, searchText, mobileNo }
//             : { searchType: typing, searchText, custCode, custName, mobileNo },
//           controller.signal,
//         );
//         if (controller.signal.aborted) return;
//         // A full mobile number that belongs to one supplier fills the details without clicking.
//         const lastTen = (value: string) => value.replace(/\D/g, "").slice(-10);
//         const exact = list.filter((item) => item.custId && lastTen(item.phoneNo) === lastTen(mobileNo));
//         if (typing === "phone" && lastTen(mobileNo).length === 10 && new Set(exact.map((item) => item.custId)).size === 1) {
//           setTyping(null);
//           onSelect(exact[0]);
//           return;
//         }
//         setResults(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search suppliers.", "error");
//       } finally {
//         if (!controller.signal.aborted) setLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setLoading(false);
//     };
//     // onSelect is left out on purpose: it changes on every render and would restart the search.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [typing, supplierCode, supplierName, phone, notify]);

//   // One row per supplier; the mobile list also needs a number on each row.
//   const seen = new Set<string>();
//   const matches = results.filter((item) => {
//     if (typing === "phone" ? !item.phoneNo : !item.custId && !item.custName) return false;
//     const key = `${item.custId}|${item.custName}${typing === "phone" ? `|${item.phoneNo}` : ""}`.toLowerCase();
//     if (seen.has(key)) return false;
//     seen.add(key);
//     return true;
//   });

//   function select(item: GRPOCustomerSearchItem) {
//     setTyping(null);
//     setLoading(false);
//     onSelect(item);
//   }

//   function renderField(type: SearchType, label: string) {
//     const open = typing === type && matches.length > 0;
//     return (
//       <div className={`form-field st-field st-autocomplete${type === "phone" ? " st-field-full" : ""}`}>
//         <label htmlFor={`gret-supplier-${type}`}>{label}</label>
//         <div className={`st-input-wrap${loading && typing === type ? " has-status" : ""}`}>
//           <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//           <Input
//             id={`gret-supplier-${type}`}
//             value={values[type]}
//             disabled={disabled}
//             autoComplete="off"
//             placeholder={type === "phone" ? "Search mobile number" : label}
//             maxLength={type === "phone" ? 30 : 100}
//             onChange={(e) => { setTyping(type); onType(type, e.target.value); }}
//             onBlur={() => setTyping(null)}
//             onKeyDown={(e) => handleDropdownKeyNavigation(e, {
//               isOpen: open, items: matches, activeIndex, setActiveIndex,
//               onSelect: select, onClose: () => setTyping(null), onOpen: () => setTyping(type),
//             })}
//           />
//           {loading && typing === type && <span className="st-input-status">Searching...</span>}
//         </div>
//         {open && (
//           <div className={`st-dropdown${type === "code" ? "" : " st-dropdown-right"}`} role="listbox" aria-label={`${label} suggestions`}>
//             <div className="st-dropdown-header" aria-hidden="true">
//               <span>{type === "phone" ? "Matching mobile numbers" : "Matching suppliers"}</span>
//               <span className="st-dropdown-count">{matches.length}</span>
//             </div>
//             {matches.map((item, index) => (
//               <button
//                 key={`${item.custId}-${index}`} type="button" role="option" aria-selected={index === activeIndex}
//                 className={`st-dropdown-option${index === activeIndex ? " is-active" : ""}`}
//                 onMouseEnter={() => setActiveIndex(index)}
//                 onMouseDown={(e) => e.preventDefault()}
//                 onClick={() => select(item)}
//               >
//                 <span className="st-dropdown-code">{type === "phone" ? item.phoneNo : item.custId}</span>
//                 <span className="st-dropdown-name">{item.custName}</span>
//                 <Icon name="chevron-right" size={14} />
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     );
//   }

//   return (
//     <>
//       {renderField("code", "Supplier code")}
//       {renderField("name", "Name")}
//       {renderField("phone", "Mobile No")}
//     </>
//   );
// }

// export function GoodsReturnForm({ currentDate, existingReturns, goodsReceipts, onCancel, onFindReturn, onSave }: GoodsReturnFormProps) {
//   const { notify } = useToast();
//   const initial = {
//     supplierCode: "", supplierName: "", phone: "", street: "", block: "", city: "", zipCode: "", gstNumber: "",
//     shipFrom: "", grnNumber: "", serialNumber: "", receivedDate: currentDate, supplierInvoiceDate: currentDate,
//     vendorReference: "", indicator: "Default", freight: "0", discountPercent: "0", rounding: "0", remarks: "",
//   };
//   const [form, setForm] = useState(initial);
//   const set = (key: keyof typeof initial, value: string) => setForm((f) => ({ ...f, [key]: value }));

//   const [findMode, setFindMode] = useState(false);
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemQuery, setItemQuery] = useState("");
//   const [openList, setOpenList] = useState<"item" | null>(null);
//   const [active, setActive] = useState(0);
//   const [popup, setPopup] = useState<"supplier" | "summary" | "attachments" | "find" | null>(null);
//   const [freightRows, setFreightRows] = useState<FreightRow[]>([]);
//   const [freightDraft, setFreightDraft] = useState<FreightRow[] | null>(null);
//   const [files, setFiles] = useState<File[]>([]);
//   const [searchNumber, setSearchNumber] = useState("");
//   const [findQuery, setFindQuery] = useState("");
//   const [selectedId, setSelectedId] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [taxCodes, setTaxCodes] = useState(["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]);
//   const [warehouses, setWarehouses] = useState(["Main", "Branch", "Supplier warehouse"]);

//   const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
//   const [detailsLoading, setDetailsLoading] = useState(false);
//   // Ignores replies for a supplier that has since been changed.
//   const detailsRequest = useRef(0);

//   // Size the two panels to exactly the space left on screen, so the page doesn't scroll.
//   const splitRef = useRef<HTMLDivElement>(null);
//   const [splitHeight, setSplitHeight] = useState<number>();

//   useEffect(() => {
//     function fit() {
//       const split = splitRef.current;
//       const formElement = split?.closest("form");
//       if (!split || !formElement) return;
//       const box = split.getBoundingClientRect();
//       // Footer inside the form, plus the bottom spacing of everything around it.
//       let below = formElement.getBoundingClientRect().bottom - box.bottom;
//       for (let el = formElement.parentElement; el; el = el.parentElement) {
//         const css = getComputedStyle(el);
//         below += parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) + parseFloat(css.marginBottom);
//       }
//       setSplitHeight(Math.max(360, Math.floor(window.innerHeight - box.top - window.scrollY - below)));
//     }
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);

//   useEffect(() => {
//     let cancelled = false;
//     void Promise.allSettled([fillGRPOTaxCodes(1), fillGRPOWarehouses("GRPO", 1)]).then(([tax, whs]) => {
//       if (cancelled) return;
//       if (tax.status === "fulfilled" && tax.value.length) setTaxCodes(tax.value);
//       if (whs.status === "fulfilled" && whs.value.length) setWarehouses(whs.value);
//     });
//     return () => { cancelled = true; };
//   }, []);

//   const totalQuantity = round(rows.reduce((sum, row) => sum + num(row.quantity), 0));
//   const subtotal = round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
//   const discountAmount = round((subtotal * num(form.discountPercent)) / 100);
//   const freightTax = freightRows.reduce((sum, r) => sum + (num(r.netAmount) * codeRate(r.taxCode)) / 100, 0);
//   const tax = round(rows.reduce((sum, row) => sum + (lineTotal(row) * (1 - num(form.discountPercent) / 100) * rowRate(row)) / 100, 0) + freightTax);
//   const total = round(subtotal - discountAmount + num(form.freight) + num(form.rounding) + tax);

//   const query = itemQuery.trim().toLowerCase();
//   const itemMatches = products.filter((p) => `${p.code} ${p.name}`.toLowerCase().includes(query));
//   const findResults = existingReturns.filter((r) =>
//     [r.id, r.party, r.reference, r.goodsReturn?.serialNumber ?? ""].some((v) =>
//       v.toLowerCase().includes((findQuery || searchNumber).trim().toLowerCase())));

//   const clearedDetails = { street: "", block: "", city: "", zipCode: "", gstNumber: "", shipFrom: "" };

//   function cancelDetails() {
//     detailsRequest.current += 1;
//     setDetailsLoading(false);
//     setShipFromOptions([]);
//   }

//   function typeSupplier(type: "code" | "name" | "phone", value: string) {
//     if (type === "phone") {
//       // Entering a different number removes the previously chosen supplier.
//       if (form.supplierCode && form.supplierName) {
//         cancelDetails();
//         setForm((f) => ({ ...f, ...clearedDetails, supplierCode: "", supplierName: "", phone: value }));
//       } else {
//         set("phone", value);
//       }
//       return;
//     }
//     cancelDetails();
//     setForm((f) => ({
//       ...f,
//       // Retyping a chosen supplier also clears that supplier's mobile number.
//       ...(f.supplierCode && f.supplierName ? { phone: "" } : {}),
//       ...clearedDetails,
//       supplierCode: type === "code" ? value : "",
//       supplierName: type === "name" ? value : "",
//     }));
//   }

//   function applyAddress(detail: GRPOShipToAddress, includeGst: boolean) {
//     setForm((f) => ({
//       ...f,
//       supplierCode: detail.cardCode || f.supplierCode,
//       supplierName: detail.cardName || f.supplierName,
//       phone: detail.county.trim() || f.phone,
//       street: detail.street,
//       block: detail.block,
//       city: detail.city,
//       zipCode: detail.zipCode,
//       gstNumber: includeGst ? detail.gstinNo : "",
//     }));
//   }

//   async function selectSupplier(item: GRPOCustomerSearchItem) {
//     cancelDetails();
//     const request = detailsRequest.current;
//     setForm((f) => ({ ...f, ...clearedDetails, supplierCode: item.custId, supplierName: item.custName, phone: item.phoneNo || f.phone }));
//     setDetailsLoading(true);
//     const [address, shipList] = await Promise.allSettled([
//       fillGRPOShiptoAddress(item.custName, item.custId),
//       fillGRPOShipFromList(1, item.custId),
//     ]);
//     if (request !== detailsRequest.current) return;
//     if (address.status === "fulfilled") {
//       if (address.value[0]) applyAddress(address.value[0], false);
//     } else {
//       notify("Unable to load supplier address details.", "error");
//     }
//     if (shipList.status === "fulfilled") setShipFromOptions(shipList.value);
//     else notify("Unable to load Ship From addresses.", "error");
//     setDetailsLoading(false);
//   }

//   // Same as GRPO: choosing Ship From fills the address and GST number.
//   async function changeShipFrom(shipFrom: string) {
//     setForm((f) => ({ ...f, shipFrom, gstNumber: "" }));
//     const code = form.supplierCode.trim();
//     if (!shipFrom || !code) return;
//     const request = ++detailsRequest.current;
//     setDetailsLoading(true);
//     try {
//       const [detail] = await fillGRPOAPShipFrom(shipFrom, code);
//       if (request !== detailsRequest.current) return;
//       if (detail) applyAddress(detail, true);
//       else notify("Supplier Ship From details not found.", "warning");
//     } catch (error) {
//       if (request !== detailsRequest.current) return;
//       notify(error instanceof Error ? error.message : "Unable to load Ship From details.", "error");
//     } finally {
//       if (request === detailsRequest.current) setDetailsLoading(false);
//     }
//   }

//   function addItem(product: Product) {
//     const existing = rows.find((r) => r.itemCode === product.code);
//     if (existing) {
//       updateRow(existing.lineId, { quantity: round(existing.quantity + 1) });
//     } else if (rows.length >= 50) {
//       notify("A goods return can contain at most 50 item rows.", "warning");
//     } else {
//       setRows((current) => [...current, {
//         lineId: current.length + 1, itemCode: product.code, itemName: product.name, quantity: 1,
//         unitCost: product.cost, taxCode: product.taxCode, taxPercent: codeRate(product.taxCode),
//         warehouse: warehouses[0], cashDiscount: 0, discount1: 0, discount2: 0, discount3: 0, discount4: 0,
//       }]);
//     }
//     setItemQuery("");
//     setOpenList(null);
//   }

//   function updateRow(lineId: number, patch: Partial<GRPORow>) {
//     setRows((current) => current.map((r) => (r.lineId === lineId ? { ...r, ...patch } : r)));
//   }

//   function copyFromGRPO() {
//     const source = goodsReceipts.find((r) => r.grpo?.rows.length);
//     const grpo = source?.grpo;
//     if (!source || !grpo) {
//       notify("No saved GRPO item rows are available to copy.", "warning");
//       return;
//     }
//     cancelDetails();
//     setRows(grpo.rows.map((r, i) => ({ ...r, lineId: i + 1 })));
//     setForm((f) => ({
//       ...f, supplierName: source.party, supplierCode: grpo.supplierCode, phone: grpo.phone, street: grpo.street,
//       block: grpo.block, city: grpo.city, zipCode: grpo.zipCode, gstNumber: grpo.gstNumber, shipFrom: grpo.shipFrom,
//       grnNumber: grpo.grnNumber, vendorReference: grpo.vendorReference || source.reference,
//     }));
//     notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
//   }

//   function createSerial() {
//     if (findMode) return;
//     set("serialNumber", `GRET-${currentDate.replace(/-/g, "")}-${String(existingReturns.length + 1).padStart(3, "0")}`);
//     notify("Goods return serial number generated.", "success");
//   }

//   function reset(nextFindMode = false) {
//     cancelDetails();
//     setForm(initial);
//     setRows([]);
//     setFreightRows([]);
//     setFreightDraft(null);
//     setFiles([]);
//     setItemQuery("");
//     setSearchNumber("");
//     setPopup(null);
//     setFindMode(nextFindMode);
//     if (nextFindMode) requestAnimationFrame(() => document.getElementById("gret-doc-no")?.focus());
//   }

//   function openFind() {
//     setFindQuery(searchNumber);
//     setSelectedId(findResults[0]?.id ?? "");
//     setPopup("find");
//   }

//   function confirmFind(id = selectedId) {
//     const found = existingReturns.find((r) => r.id === id);
//     if (!found) {
//       notify("Select a goods return from the list.", "warning");
//       return;
//     }
//     setPopup(null);
//     setFindMode(false);
//     onFindReturn(found);
//   }

//   async function submit(event?: FormEvent<HTMLFormElement>) {
//     event?.preventDefault();
//     if (findMode) return openFind();
//     if (saving) return;
//     if (form.supplierName.trim().length < 2) return notify("Enter a supplier name.", "error");
//     if (!rows.length || rows.some((r) => !(r.quantity > 0) || !(r.unitCost >= 0))) {
//       return notify("Add return items and check each quantity and price.", "error");
//     }
//     if (total <= 0 || subtotal > 1_000_000_000) return notify("Enter a valid return amount.", "error");
//     if (num(form.discountPercent) < 0 || num(form.discountPercent) > 100 || num(form.freight) < 0 || Math.abs(num(form.rounding)) > 100_000) {
//       return notify("Check freight, discount, and rounding values.", "error");
//     }

//     const goodsReturn: GoodsReturnDetails = {
//       ...form,
//       registerMode: "GoodsReturn",
//       rows, totalQuantity, totalBeforeDiscount: subtotal, discountAmount, tax, total,
//       freight: num(form.freight),
//       discountPercent: num(form.discountPercent),
//       rounding: num(form.rounding),
//     };
//     setSaving(true);
//     try {
//       await onSave({
//         party: form.supplierName.trim(),
//         amount: total,
//         date: form.receivedDate,
//         reference: form.vendorReference.trim() || form.serialNumber.trim() || "Goods Return",
//         details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//         goodsReturn,
//       });
//     } finally {
//       setSaving(false);
//     }
//   }

//   useTransactionShortcuts({
//     hasOpenModal: popup !== null || freightDraft !== null,
//     onEscape: () => (freightDraft ? setFreightDraft(null) : setPopup(null)),
//     onSearch: () => reset(true),
//     onFind: () => (findMode ? openFind() : reset(true)),
//     onCancel: () => (findMode ? reset() : onCancel()),
//     onSave: () => { if (!findMode) void submit(); },
//     onFocusItemSearch: () => document.getElementById("gret-item-search")?.focus(),
//     onSerial: createSerial,
//     onRemarks: () => setPopup("supplier"),
//   });

//   function field(label: string, key: keyof typeof initial, type = "text", full = false) {
//     return (
//       <label className={`form-field st-field${full ? " st-field-full" : ""}`}>
//         <span>{label}</span>
//         <Input type={type} step={type === "number" ? "0.01" : undefined} value={form[key]} disabled={findMode} onChange={(e) => set(key, e.target.value)} />
//       </label>
//     );
//   }

//   function readOnlyField(label: string, value: string) {
//     return (
//       <label className="form-field st-field">
//         <span>{label}</span>
//         <Input value={value} readOnly tabIndex={-1} className="grpo-num-readonly" />
//       </label>
//     );
//   }

//   const itemOpen = openList === "item" && !findMode && itemMatches.length > 0;

//   return (
//     <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
//       <FormTabs>
//         <div className="st-hero-bar">
//           <div className="st-route-summary">
//             <span className="st-route-label">MODE</span>
//             <span className="st-route-chip">Goods Return</span>
//             {(form.supplierCode || form.supplierName) && (
//               <span className="st-supplier-chip">{[form.supplierCode, form.supplierName].filter(Boolean).join(" · ")}</span>
//             )}
//             {form.city && <span className="st-route-chip">{form.city}</span>}
//           </div>
//           <div className="st-hero-metrics">
//             <Button type="button" variant="primary" className={`st-hero-search-btn${findMode ? " is-active" : ""}`} onClick={() => reset(true)}>
//               <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
//             </Button>
//             <div className="grpo-hero-doc-group">
//               <Input
//                 id="gret-doc-no" aria-label="DocNum" className="grpo-hero-doc-input" value={searchNumber} readOnly={!findMode}
//                 placeholder={findMode ? "Enter DocNum" : "DocNum"} onChange={(e) => setSearchNumber(e.target.value)}
//                 onKeyDown={(e) => { if (e.key === "Enter" && findMode) { e.preventDefault(); openFind(); } }}
//               />
//               <Button type="button" variant="primary" className="st-hero-search-btn" disabled={!findMode} onClick={openFind}>
//                 <Icon name="search" size={13} /> Find <kbd className="st-kbd">F3</kbd>
//               </Button>
//             </div>
//           </div>
//         </div>

//         <div ref={splitRef} className="st-main-split" style={{ height: splitHeight, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
//           <section className="st-card st-items-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="grid" size={17} /></span>
//                 <div><h3>Goods return items</h3></div>
//               </div>
//               <div className="st-card-badges">
//                 <span className="st-metric-pill"><span>Lines</span><strong>{rows.length}</strong></span>
//                 <span className="st-metric-pill"><span>Total Qty</span><strong>{totalQuantity}</strong></span>
//                 <span className="st-metric-pill is-accent"><span>Total</span><strong>{formatCurrency(total)}</strong></span>
//               </div>
//             </div>

//             <div className="st-item-toolbar">
//               <label className="form-field st-field st-inline-field">
//                 <span>Choose From</span>
//                 <Select value={chooseFrom} disabled={findMode} onChange={(e) => setChooseFrom(e.target.value)}>
//                   <option value="Item">Item</option>
//                   <option value="BarCode">BarCode</option>
//                 </Select>
//               </label>
//               <div className="form-field st-field st-inline-field st-autocomplete">
//                 <label htmlFor="gret-item-search">Find Item <kbd className="st-kbd">F6</kbd></label>
//                 <div className="st-input-wrap">
//                   <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//                   <Input
//                     id="gret-item-search" value={itemQuery} disabled={findMode} autoComplete="off" placeholder="Search item code or name"
//                     onChange={(e) => { setItemQuery(e.target.value); setOpenList("item"); setActive(0); }}
//                     onFocus={() => { setOpenList("item"); setActive(0); }}
//                     onBlur={() => setOpenList(null)}
//                     onKeyDown={(e) => handleDropdownKeyNavigation(e, {
//                       isOpen: itemOpen, items: itemMatches, activeIndex: active, setActiveIndex: setActive,
//                       onSelect: addItem, onClose: () => setOpenList(null), onOpen: () => setOpenList("item"),
//                     })}
//                   />
//                 </div>
//                 {itemOpen && (
//                   <div className="st-dropdown st-dropdown-wide" role="listbox">
//                     {itemMatches.map((p, i) => (
//                       <button
//                         key={p.code} type="button" role="option" aria-selected={i === active}
//                         className={`st-dropdown-option${i === active ? " is-active" : ""}`}
//                         onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => addItem(p)}
//                       >
//                         <span className="st-dropdown-code">{p.code}</span>
//                         <span className="st-dropdown-name">{p.name} · {formatCurrency(p.cost)}</span>
//                         <Icon name="plus" size={14} />
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>

//             <div className="st-table-wrap" style={{ flex: "1 1 0", minHeight: 0, maxHeight: "none", overflow: "auto" }}>
//               <table className="data-table st-table grpo-items-table">
//                 <thead>
//                   <tr>
//                     <th className="grpo-col-delete">Delete</th>
//                     <th className="grpo-col-line">LineId</th>
//                     <th className="grpo-col-tax">Tax Code</th>
//                     <th className="grpo-col-code">Product</th>
//                     <th className="grpo-col-whs">Warehouse</th>
//                     <th className="grpo-col-desc">Description</th>
//                     <th className="grpo-col-tax-rate">Tax</th>
//                     <th className="grpo-col-cost">Price</th>
//                     <th className="grpo-col-total">Line Total</th>
//                     {discountFields.map(([key, label, cls]) => <th key={key} className={cls}>{label}</th>)}
//                     <th className="grpo-col-qty">Quantity</th>
//                     <th className="grpo-col-branch-stock">Branch Stock</th>
//                     <th className="grpo-col-whs-stock">Warehouse Stock</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rows.length === 0 && (
//                     <tr>
//                       <td colSpan={17} className="st-empty-cell">
//                         <div className="st-empty-inner">
//                           <span className="st-empty-icon"><Icon name="package" size={18} /></span>
//                           <span>Search items above or use Copy From GRPO.</span>
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                   {rows.map((row) => {
//                     const numberInput = (key: "taxPercent" | "unitCost" | "quantity" | (typeof discountFields)[number][0], label: string) => (
//                       <Input
//                         type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                         aria-label={`${label} for ${row.itemName}`} disabled={findMode}
//                         value={key === "taxPercent" ? rowRate(row) : row[key] ?? 0}
//                         onChange={(e) => updateRow(row.lineId, { [key]: Math.max(0, num(e.target.value)) })}
//                       />
//                     );
//                     return (
//                       <tr key={row.lineId}>
//                         <td className="grpo-col-delete">
//                           <button
//                             type="button" tabIndex={-1} className="st-remove-btn" disabled={findMode} aria-label={`Delete ${row.itemName}`}
//                             onClick={() => setRows((c) => c.filter((r) => r.lineId !== row.lineId).map((r, i) => ({ ...r, lineId: i + 1 })))}
//                           >×</button>
//                         </td>
//                         <td className="grpo-col-line"><span className="st-line-badge">{row.lineId}</span></td>
//                         <td className="grpo-col-tax">
//                           <Select className="st-grid-select" value={row.taxCode} disabled={findMode}
//                             onChange={(e) => updateRow(row.lineId, { taxCode: e.target.value, taxPercent: codeRate(e.target.value) })}>
//                             {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                           </Select>
//                         </td>
//                         <td className="grpo-col-code"><span className="st-code-pill">{row.itemCode}</span></td>
//                         <td className="grpo-col-whs">
//                           <Select className="st-grid-select" value={row.warehouse} disabled={findMode}
//                             onChange={(e) => updateRow(row.lineId, { warehouse: e.target.value })}>
//                             {[...new Set([row.warehouse, ...warehouses])].map((w) => <option key={w} value={w}>{w}</option>)}
//                           </Select>
//                         </td>
//                         <td className="grpo-col-desc" title={row.itemName}>{row.itemName}</td>
//                         <td className="grpo-col-tax-rate">{numberInput("taxPercent", "Tax %")}</td>
//                         <td className="grpo-col-cost">{numberInput("unitCost", "Price")}</td>
//                         <td className="grpo-col-total">{formatCurrency(lineTotal(row))}</td>
//                         {discountFields.map(([key, label, cls]) => <td key={key} className={cls}>{numberInput(key, label)}</td>)}
//                         <td className="grpo-col-qty">{numberInput("quantity", "Quantity")}</td>
//                         <td className="grpo-col-branch-stock"><span className="st-stock-pill">{(row.branchStock ?? 0).toFixed(2)}</span></td>
//                         <td className="grpo-col-whs-stock"><span className="st-stock-pill">{(row.warehouseStock ?? 0).toFixed(2)}</span></td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           </section>

//           <section className="st-card st-details-card" style={{ minHeight: 0, overflowY: "auto" }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="package" size={17} /></span>
//                 <div><h3>Goods return details</h3></div>
//               </div>
//             </div>
//             <div className="stock-transfer-fields">
//               <SupplierSearch
//                 supplierCode={form.supplierCode}
//                 supplierName={form.supplierName}
//                 phone={form.phone}
//                 disabled={findMode}
//                 onType={typeSupplier}
//                 onSelect={selectSupplier}
//               />
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-action-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn ds-remarks-btn" onClick={() => setPopup("supplier")}>
//                     <Icon name="users" size={14} /><span>Supplier details</span><kbd className="st-kbd">F8</kbd>
//                   </Button>
//                   <Button type="button" variant="primary" className="st-serial-btn st-panel-primary-btn ds-serial-btn" disabled={findMode} onClick={createSerial}>
//                     <Icon name="grid" size={14} /><span>Serial</span><kbd className="st-kbd">F7</kbd>
//                   </Button>
//                 </div>
//               </div>
//               {field("GRN No", "grnNumber")}
//               <label className="form-field st-field">
//                 <span>Register Mode</span>
//                 <Input value="GoodsReturn" readOnly tabIndex={-1} />
//               </label>
//               {field("Received Date", "receivedDate", "date")}
//               {field("Supplier Invoice Date", "supplierInvoiceDate", "date")}
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="secondary" className="st-panel-primary-btn" disabled={findMode} onClick={copyFromGRPO}>Copy From GRPO</Button>
//                 </div>
//               </div>
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn" onClick={() => setPopup("summary")}>
//                     <Icon name="receipt" size={14} /><span>Tax &amp; Summary</span>
//                   </Button>
//                   <Button type="button" variant="primary" className={`st-transport-trigger st-panel-primary-btn${files.length ? " has-values" : ""}`} onClick={() => setPopup("attachments")}>
//                     <Icon name="clipboard" size={14} /><span>Attachments{files.length ? ` (${files.length})` : ""}</span>
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </section>
//         </div>

//         <div className="modal-actions st-modal-actions">
//           <Button type="button" variant="secondary" onClick={() => (findMode ? reset() : onCancel())}>Cancel <kbd className="st-kbd">F4</kbd></Button>
//           <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//           <Button type="submit" disabled={saving}>
//             <Icon name="check" size={16} /> {saving ? "Saving..." : findMode ? "Find" : "Add Goods Return"}{" "}
//             <kbd className="st-kbd">{findMode ? "F3" : "F5"}</kbd>
//           </Button>
//         </div>
//       </FormTabs>

//       {popup === "supplier" && (
//         <Modal title="Supplier Details" subtitle="Address, GST, Mobile No and Ship From" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Mobile No", "phone")}
//             {field("GST No", "gstNumber")}
//             {field("Street", "street")}
//             {field("Block", "block")}
//             {field("City", "city")}
//             {field("ZipCode", "zipCode")}
//             <label className="form-field st-field st-field-full">
//               <span>Ship From</span>
//               <Select value={form.shipFrom} disabled={findMode || detailsLoading} onChange={(e) => void changeShipFrom(e.target.value)}>
//                 <option value="">
//                   {detailsLoading ? "Loading Ship From..." : shipFromOptions.length ? "Select Ship From" : "No Ship From address"}
//                 </option>
//                 {[...new Set([form.shipFrom, ...shipFromOptions])].filter(Boolean).map((a) => <option key={a} value={a}>{a}</option>)}
//               </Select>
//             </label>
//           </div>
//         </Modal>
//       )}

//       {popup === "summary" && (
//         <Modal title="Vendor Ref, Remarks & Tax Details" subtitle="Freight, discount, rounding and totals" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Vendor Ref.No", "vendorReference")}
//             {field("Serial No", "serialNumber")}
//             {readOnlyField("Total Before Discount", formatCurrency(subtotal))}
//             <div className="form-field st-field">
//               <label htmlFor="gret-freight">Freight</label>
//               <div className="grpo-freight-wrap">
//                 <Button type="button" variant="primary" className="grpo-freight-more" aria-label="Freight details" disabled={findMode}
//                   onClick={() => setFreightDraft(freightRows.length ? freightRows : [newFreight()])}>...</Button>
//                 <Input id="gret-freight" type="number" min="0" step="0.01" className="grpo-num-readonly" value={form.freight} disabled={findMode} onChange={(e) => set("freight", e.target.value)} />
//               </div>
//             </div>
//             {field("Discount %", "discountPercent", "number")}
//             {readOnlyField("Discount Amount", formatCurrency(discountAmount))}
//             {field("Rounding", "rounding", "number")}
//             {readOnlyField("Tax", formatCurrency(tax))}
//             <label className="form-field st-field">
//               <span>Indicator</span>
//               <Select value={form.indicator} disabled={findMode} onChange={(e) => set("indicator", e.target.value)}>
//                 <option>Default</option><option>Information</option><option>Warning</option>
//               </Select>
//             </label>
//             {field("Remarks", "remarks", "text", true)}
//             <label className="form-field st-field st-field-full">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly className="grpo-num-readonly grpo-total-highlight" />
//             </label>
//           </div>
//         </Modal>
//       )}

//       {freightDraft && (
//         <Modal
//           title="Freight" subtitle="Add freight charges, tax codes, and amounts" nested
//           className="st-transport-dialog grpo-freight-dialog" onClose={() => setFreightDraft(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft([...freightDraft, newFreight()])}><Icon name="plus" size={13} /> Add Row</Button>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft(null)}>CANCEL</Button>
//             <Button type="button" onClick={() => {
//               setFreightRows(freightDraft);
//               set("freight", String(round(freightDraft.reduce((s, r) => s + num(r.netAmount), 0))));
//               setFreightDraft(null);
//             }}><Icon name="check" size={15} /> ADD</Button>
//           </>}
//         >
//           <div className="st-serial-table-box">
//             <table className="st-serial-table grpo-freight-table">
//               <thead><tr><th>Delete</th><th>FreightName</th><th>Remarks</th><th>NetAmount</th><th>TaxCode</th><th>TaxAmount</th></tr></thead>
//               <tbody>
//                 {freightDraft.map((row) => {
//                   const edit = (patch: Partial<FreightRow>) => setFreightDraft(freightDraft.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
//                   return (
//                     <tr key={row.id}>
//                       <td><button type="button" className="st-remove-btn" aria-label="Delete freight row" onClick={() => setFreightDraft(freightDraft.filter((r) => r.id !== row.id))}>×</button></td>
//                       <td><Input className="st-grid-text-input" value={row.freightName} onChange={(e) => edit({ freightName: e.target.value })} /></td>
//                       <td><Input className="st-grid-text-input" value={row.remarks} onChange={(e) => edit({ remarks: e.target.value })} /></td>
//                       <td><Input type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input" value={row.netAmount} onChange={(e) => edit({ netAmount: e.target.value })} /></td>
//                       <td>
//                         <Select className="st-grid-select" value={row.taxCode} onChange={(e) => edit({ taxCode: e.target.value })}>
//                           {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-freight-tax-amt">{((num(row.netAmount) * codeRate(row.taxCode)) / 100).toFixed(2)}</td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "attachments" && (
//         <Modal title="Attachments" subtitle="Browse or remove supporting documents" onClose={() => setPopup(null)}>
//           <Input type="file" multiple disabled={findMode} onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
//           <div className="st-serial-table-box" style={{ minHeight: 180 }}>
//             <table className="st-serial-table">
//               <thead><tr><th>File Name</th><th>Type</th><th>Delete</th></tr></thead>
//               <tbody>
//                 {files.length === 0 && <tr><td colSpan={3} className="st-serial-empty">No attachments added yet.</td></tr>}
//                 {files.map((file, i) => (
//                   <tr key={`${file.name}-${i}`}>
//                     <td>{file.name}</td>
//                     <td>{file.name.split(".").pop()?.toUpperCase()}</td>
//                     <td><button type="button" className="st-remove-btn" aria-label={`Delete ${file.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "find" && (
//         <Modal
//           title="Find Goods Return" subtitle="Select a record and click OK to open it" className="st-find-dialog" onClose={() => setPopup(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setPopup(null)}>Cancel</Button>
//             <Button type="button" disabled={!selectedId} onClick={() => confirmFind()}><Icon name="check" size={15} /> OK</Button>
//           </>}
//         >
//           <Input autoFocus placeholder="Search DocNum, supplier, serial..." value={findQuery}
//             onChange={(e) => { setFindQuery(e.target.value); setSelectedId(""); }}
//             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmFind(selectedId || findResults[0]?.id); } }} />
//           <div className="st-serial-table-box">
//             <table className="st-serial-table st-find-table">
//               <thead><tr><th>Select</th><th>Doc No</th><th>Date</th><th>Supplier</th><th>Serial No</th><th>Total</th></tr></thead>
//               <tbody>
//                 {findResults.length === 0 && <tr><td colSpan={6} className="st-serial-empty">No matching goods returns found.</td></tr>}
//                 {findResults.map((r) => (
//                   <tr key={r.id} className={selectedId === r.id ? "is-selected" : undefined} onClick={() => setSelectedId(r.id)} onDoubleClick={() => confirmFind(r.id)}>
//                     <td><input type="radio" className="st-serial-checkbox" checked={selectedId === r.id} onChange={() => setSelectedId(r.id)} /></td>
//                     <td><strong>{r.id}</strong></td>
//                     <td>{r.date}</td>
//                     <td>{r.party}</td>
//                     <td>{r.goodsReturn?.serialNumber || "-"}</td>
//                     <td>{formatCurrency(r.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}
//     </form>
//   );
// }
// "use client";

// import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
// import { Button } from "@/components/ui/button";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { handleDropdownKeyNavigation, useTransactionShortcuts } from "@/hooks/use-transaction-shortcuts";
// import {
//   fillGRPOAPShipFrom,
//   fillGRPOShipFromList,
//   fillGRPOShiptoAddress,
//   fillGRPOTaxCodes,
//   fillGRPOWarehouses,
//   searchGRPOCustomer,
//   type GRPOCustomerSearchItem,
//   type GRPOShipToAddress,
// } from "@/services/grpo";
// import { formatCurrency } from "@/services/orders";
// import {
//   fillGoodsReceiptItemDetails,
//   searchGoodsReceiptItem,
//   type GoodsReceiptItem,
// } from "@/services/goods-receipt";
// import type { BusinessTransaction, CreateBusinessTransactionInput, GoodsReturnDetails, GRPORow } from "@/types/pos";

// type GoodsReturnFormProps = {
//   currentDate: string;
//   existingReturns: BusinessTransaction[];
//   goodsReceipts: BusinessTransaction[];
//   onCancel: () => void;
//   onFindReturn: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const USER_ID = "1"; // Replace with the logged-in user's ID.

// type FreightRow = { id: string; freightName: string; remarks: string; netAmount: string; taxCode: string };
// const newFreight = (): FreightRow => ({ id: `freight-${Date.now()}-${Math.random()}`, freightName: "", remarks: "", netAmount: "0.00", taxCode: "SG+CG@0" });

// const discountFields = [
//   ["cashDiscount", "Cash Discount", "grpo-col-cash-disc"],
//   ["discount1", "Discount1", "grpo-col-disc"],
//   ["discount2", "Discount2", "grpo-col-disc"],
//   ["discount3", "Discount3", "grpo-col-disc"],
//   ["discount4", "Discount4", "grpo-col-disc"],
// ] as const;

// const num = (value: string | number) => (Number.isFinite(Number(value)) ? Number(value) : 0);
// const round = (value: number) => Math.round(value * 100) / 100;
// const codeRate = (code: string) => Number(code.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
// const rowRate = (row: GRPORow) => (Number.isFinite(row.taxPercent) ? Number(row.taxPercent) : codeRate(row.taxCode));
// const lineTotal = (row: GRPORow) =>
//   round(discountFields.reduce(
//     (amount, [key]) => amount * (1 - Math.min(100, Math.max(0, num(row[key] ?? 0))) / 100),
//     num(row.quantity) * num(row.unitCost),
//   ));

// function Modal({ title, subtitle, onClose, footer, className = "st-transport-dialog", nested, children }: {
//   title: string; subtitle: string; onClose: () => void; footer?: ReactNode; className?: string; nested?: boolean; children: ReactNode;
// }) {
//   return (
//     <div
//       className={`st-serial-backdrop${nested ? " grpo-nested-backdrop" : ""}`}
//       role="dialog" aria-modal="true" aria-label={title}
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div className={`st-serial-dialog ${className}`}>
//         <div className="st-serial-header">
//           <div className="st-serial-title-group">
//             <div className="st-serial-icon"><Icon name="receipt" size={18} /></div>
//             <div><h4>{title}</h4><p>{subtitle}</p></div>
//           </div>
//           <div className="st-serial-header-right">
//             <button type="button" className="st-serial-close" aria-label={`Close ${title}`} onClick={onClose}>
//               <Icon name="close" size={16} />
//             </button>
//           </div>
//         </div>
//         <div className="st-transport-dialog-body">{children}</div>
//         <div className="st-serial-footer">
//           <div className="st-serial-actions">
//             {footer ?? <Button type="button" onClick={onClose}><Icon name="check" size={15} /> DONE</Button>}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// type SearchType = "code" | "name" | "phone";

// type SupplierSearchProps = {
//   supplierCode: string;
//   supplierName: string;
//   phone: string;
//   disabled?: boolean;
//   onType: (type: SearchType, value: string) => void;
//   onSelect: (item: GRPOCustomerSearchItem) => void;
// };

// function SupplierSearch({ supplierCode, supplierName, phone, disabled, onType, onSelect }: SupplierSearchProps) {
//   const { notify } = useToast();
//   // The field being typed in. null means don't search (e.g. just after selecting).
//   const [typing, setTyping] = useState<SearchType | null>(null);
//   const [results, setResults] = useState<GRPOCustomerSearchItem[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [activeIndex, setActiveIndex] = useState(0);
//   const values = { code: supplierCode, name: supplierName, phone };

//   useEffect(() => {
//     setResults([]);
//     setActiveIndex(0);
//     const custCode = supplierCode.trim();
//     const custName = supplierName.trim();
//     const mobileNo = phone.trim();
//     const searchText = typing === "code" ? custCode : typing === "name" ? custName : typing === "phone" ? mobileNo : "";
//     if (!typing || searchText.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setLoading(true);
//         const list = await searchGRPOCustomer(
//           // A mobile search must not be narrowed by the supplier already on screen.
//           typing === "phone"
//             ? { searchType: typing, searchText, mobileNo }
//             : { searchType: typing, searchText, custCode, custName, mobileNo },
//           controller.signal,
//         );
//         if (controller.signal.aborted) return;
//         // A full mobile number that belongs to one supplier fills the details without clicking.
//         const lastTen = (value: string) => value.replace(/\D/g, "").slice(-10);
//         const exact = list.filter((item) => item.custId && lastTen(item.phoneNo) === lastTen(mobileNo));
//         if (typing === "phone" && lastTen(mobileNo).length === 10 && new Set(exact.map((item) => item.custId)).size === 1) {
//           setTyping(null);
//           onSelect(exact[0]);
//           return;
//         }
//         setResults(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search suppliers.", "error");
//       } finally {
//         if (!controller.signal.aborted) setLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setLoading(false);
//     };
//     // onSelect is left out on purpose: it changes on every render and would restart the search.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [typing, supplierCode, supplierName, phone, notify]);

//   // One row per supplier; the mobile list also needs a number on each row.
//   const seen = new Set<string>();
//   const matches = results.filter((item) => {
//     if (typing === "phone" ? !item.phoneNo : !item.custId && !item.custName) return false;
//     const key = `${item.custId}|${item.custName}${typing === "phone" ? `|${item.phoneNo}` : ""}`.toLowerCase();
//     if (seen.has(key)) return false;
//     seen.add(key);
//     return true;
//   });

//   function select(item: GRPOCustomerSearchItem) {
//     setTyping(null);
//     setLoading(false);
//     onSelect(item);
//   }

//   function renderField(type: SearchType, label: string) {
//     const open = typing === type && matches.length > 0;
//     return (
//       <div className={`form-field st-field st-autocomplete${type === "phone" ? " st-field-full" : ""}`}>
//         <label htmlFor={`gret-supplier-${type}`}>{label}</label>
//         <div className={`st-input-wrap${loading && typing === type ? " has-status" : ""}`}>
//           <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//           <Input
//             id={`gret-supplier-${type}`}
//             value={values[type]}
//             disabled={disabled}
//             autoComplete="off"
//             placeholder={type === "phone" ? "Search mobile number" : label}
//             maxLength={type === "phone" ? 30 : 100}
//             onChange={(e) => { setTyping(type); onType(type, e.target.value); }}
//             onBlur={() => setTyping(null)}
//             onKeyDown={(e) => handleDropdownKeyNavigation(e, {
//               isOpen: open, items: matches, activeIndex, setActiveIndex,
//               onSelect: select, onClose: () => setTyping(null), onOpen: () => setTyping(type),
//             })}
//           />
//           {loading && typing === type && <span className="st-input-status">Searching...</span>}
//         </div>
//         {open && (
//           <div className={`st-dropdown${type === "code" ? "" : " st-dropdown-right"}`} role="listbox" aria-label={`${label} suggestions`}>
//             <div className="st-dropdown-header" aria-hidden="true">
//               <span>{type === "phone" ? "Matching mobile numbers" : "Matching suppliers"}</span>
//               <span className="st-dropdown-count">{matches.length}</span>
//             </div>
//             {matches.map((item, index) => (
//               <button
//                 key={`${item.custId}-${index}`} type="button" role="option" aria-selected={index === activeIndex}
//                 className={`st-dropdown-option${index === activeIndex ? " is-active" : ""}`}
//                 onMouseEnter={() => setActiveIndex(index)}
//                 onMouseDown={(e) => e.preventDefault()}
//                 onClick={() => select(item)}
//               >
//                 <span className="st-dropdown-code">{type === "phone" ? item.phoneNo : item.custId}</span>
//                 <span className="st-dropdown-name">{item.custName}</span>
//                 <Icon name="chevron-right" size={14} />
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     );
//   }

//   return (
//     <>
//       {renderField("code", "Supplier code")}
//       {renderField("name", "Name")}
//       {renderField("phone", "Mobile No")}
//     </>
//   );
// }

// export function GoodsReturnForm({ currentDate, existingReturns, goodsReceipts, onCancel, onFindReturn, onSave }: GoodsReturnFormProps) {
//   const { notify } = useToast();
//   const initial = {
//     supplierCode: "", supplierName: "", phone: "", street: "", block: "", city: "", zipCode: "", gstNumber: "",
//     shipFrom: "", grnNumber: "", serialNumber: "", receivedDate: currentDate, supplierInvoiceDate: currentDate,
//     vendorReference: "", indicator: "Default", freight: "0", discountPercent: "0", rounding: "0", remarks: "",
//   };
//   const [form, setForm] = useState(initial);
//   const set = (key: keyof typeof initial, value: string) => setForm((f) => ({ ...f, [key]: value }));

//   const [findMode, setFindMode] = useState(false);
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemQuery, setItemQuery] = useState("");
//   const [openList, setOpenList] = useState<"item" | null>(null);
//   const [active, setActive] = useState(0);
//   const [popup, setPopup] = useState<"supplier" | "summary" | "attachments" | "find" | null>(null);
//   const [freightRows, setFreightRows] = useState<FreightRow[]>([]);
//   const [freightDraft, setFreightDraft] = useState<FreightRow[] | null>(null);
//   const [files, setFiles] = useState<File[]>([]);
//   const [searchNumber, setSearchNumber] = useState("");
//   const [findQuery, setFindQuery] = useState("");
//   const [selectedId, setSelectedId] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [itemMatches, setItemMatches] = useState<GoodsReceiptItem[]>([]);
//   const [itemLoading, setItemLoading] = useState(false);
//   // Ignores item details that arrive after the form has been reset.
//   const formVersion = useRef(0);
//   const [taxCodes, setTaxCodes] = useState(["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]);
//   const [warehouses, setWarehouses] = useState(["Main", "Branch", "Supplier warehouse"]);

//   const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
//   const [detailsLoading, setDetailsLoading] = useState(false);
//   // Ignores replies for a supplier that has since been changed.
//   const detailsRequest = useRef(0);

//   // Size the two panels to exactly the space left on screen, so the page doesn't scroll.
//   const splitRef = useRef<HTMLDivElement>(null);
//   const [splitHeight, setSplitHeight] = useState<number>();

//   useEffect(() => {
//     function fit() {
//       const split = splitRef.current;
//       const formElement = split?.closest("form");
//       if (!split || !formElement) return;
//       const box = split.getBoundingClientRect();
//       // Footer inside the form, plus the bottom spacing of everything around it.
//       let below = formElement.getBoundingClientRect().bottom - box.bottom;
//       for (let el = formElement.parentElement; el; el = el.parentElement) {
//         const css = getComputedStyle(el);
//         below += parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) + parseFloat(css.marginBottom);
//       }
//       setSplitHeight(Math.max(360, Math.floor(window.innerHeight - box.top - window.scrollY - below)));
//     }
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);

//   useEffect(() => {
//     let cancelled = false;
//     void Promise.allSettled([fillGRPOTaxCodes(1), fillGRPOWarehouses("GRPO", 1)]).then(([tax, whs]) => {
//       if (cancelled) return;
//       if (tax.status === "fulfilled" && tax.value.length) setTaxCodes(tax.value);
//       if (whs.status === "fulfilled" && whs.value.length) setWarehouses(whs.value);
//     });
//     return () => { cancelled = true; };
//   }, []);

//   const totalQuantity = round(rows.reduce((sum, row) => sum + num(row.quantity), 0));
//   const subtotal = round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
//   const discountAmount = round((subtotal * num(form.discountPercent)) / 100);
//   const freightTax = freightRows.reduce((sum, r) => sum + (num(r.netAmount) * codeRate(r.taxCode)) / 100, 0);
//   const tax = round(rows.reduce((sum, row) => sum + (lineTotal(row) * (1 - num(form.discountPercent) / 100) * rowRate(row)) / 100, 0) + freightTax);
//   const total = round(subtotal - discountAmount + num(form.freight) + num(form.rounding) + tax);

//   const searchType = chooseFrom === "BarCode" ? "Barcode" : "Item";

//   useEffect(() => {
//     setItemMatches([]);
//     setActive(0);
//     const text = itemQuery.trim();
//     if (openList !== "item" || text.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setItemLoading(true);
//         const list = await searchGoodsReceiptItem(text, searchType, controller.signal);
//         if (!controller.signal.aborted) setItemMatches(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//       } finally {
//         if (!controller.signal.aborted) setItemLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setItemLoading(false);
//     };
//   }, [itemQuery, searchType, openList, notify]);

//   const findResults = existingReturns.filter((r) =>
//     [r.id, r.party, r.reference, r.goodsReturn?.serialNumber ?? ""].some((v) =>
//       v.toLowerCase().includes((findQuery || searchNumber).trim().toLowerCase())));

//   const clearedDetails = { street: "", block: "", city: "", zipCode: "", gstNumber: "", shipFrom: "" };

//   function cancelDetails() {
//     detailsRequest.current += 1;
//     setDetailsLoading(false);
//     setShipFromOptions([]);
//   }

//   function typeSupplier(type: "code" | "name" | "phone", value: string) {
//     if (type === "phone") {
//       // Entering a different number removes the previously chosen supplier.
//       if (form.supplierCode && form.supplierName) {
//         cancelDetails();
//         setForm((f) => ({ ...f, ...clearedDetails, supplierCode: "", supplierName: "", phone: value }));
//       } else {
//         set("phone", value);
//       }
//       return;
//     }
//     cancelDetails();
//     setForm((f) => ({
//       ...f,
//       // Retyping a chosen supplier also clears that supplier's mobile number.
//       ...(f.supplierCode && f.supplierName ? { phone: "" } : {}),
//       ...clearedDetails,
//       supplierCode: type === "code" ? value : "",
//       supplierName: type === "name" ? value : "",
//     }));
//   }

//   function applyAddress(detail: GRPOShipToAddress, includeGst: boolean) {
//     setForm((f) => ({
//       ...f,
//       supplierCode: detail.cardCode || f.supplierCode,
//       supplierName: detail.cardName || f.supplierName,
//       phone: detail.county.trim() || f.phone,
//       street: detail.street,
//       block: detail.block,
//       city: detail.city,
//       zipCode: detail.zipCode,
//       gstNumber: includeGst ? detail.gstinNo : "",
//     }));
//   }

//   async function selectSupplier(item: GRPOCustomerSearchItem) {
//     cancelDetails();
//     const request = detailsRequest.current;
//     setForm((f) => ({ ...f, ...clearedDetails, supplierCode: item.custId, supplierName: item.custName, phone: item.phoneNo || f.phone }));
//     setDetailsLoading(true);
//     const [address, shipList] = await Promise.allSettled([
//       fillGRPOShiptoAddress(item.custName, item.custId),
//       fillGRPOShipFromList(1, item.custId),
//     ]);
//     if (request !== detailsRequest.current) return;
//     if (address.status === "fulfilled") {
//       if (address.value[0]) applyAddress(address.value[0], false);
//     } else {
//       notify("Unable to load supplier address details.", "error");
//     }
//     if (shipList.status === "fulfilled") setShipFromOptions(shipList.value);
//     else notify("Unable to load Ship From addresses.", "error");
//     setDetailsLoading(false);
//   }

//   // Same as GRPO: choosing Ship From fills the address and GST number.
//   async function changeShipFrom(shipFrom: string) {
//     setForm((f) => ({ ...f, shipFrom, gstNumber: "" }));
//     const code = form.supplierCode.trim();
//     if (!shipFrom || !code) return;
//     const request = ++detailsRequest.current;
//     setDetailsLoading(true);
//     try {
//       const [detail] = await fillGRPOAPShipFrom(shipFrom, code);
//       if (request !== detailsRequest.current) return;
//       if (detail) applyAddress(detail, true);
//       else notify("Supplier Ship From details not found.", "warning");
//     } catch (error) {
//       if (request !== detailsRequest.current) return;
//       notify(error instanceof Error ? error.message : "Unable to load Ship From details.", "error");
//     } finally {
//       if (request === detailsRequest.current) setDetailsLoading(false);
//     }
//   }

//   async function addItem(item: GoodsReceiptItem) {
//     setItemQuery("");
//     setOpenList(null);
//     const version = formVersion.current;
//     // Assumption: the branch is the first 4 characters of the warehouse code, as in Stock Transfer.
//     const branch = (warehouses[0] ?? "").slice(0, 4);
//     try {
//       const [detail] = await fillGoodsReceiptItemDetails(item.code, USER_ID, branch);
//       if (version !== formVersion.current) return;
//       if (!detail) {
//         notify(`No details found for ${item.code}.`, "warning");
//         return;
//       }
//       const itemCode = detail.Product || item.code;
//       const taxCode = taxCodes[0] ?? "GST 0%";
//       setRows((current) => {
//         if (current.some((r) => r.itemCode === itemCode)) {
//           return current.map((r) => (r.itemCode === itemCode ? { ...r, quantity: round(r.quantity + 1) } : r));
//         }
//         if (current.length >= 50) return current;
//         return [...current, {
//           lineId: current.length + 1, itemCode, itemName: detail.Description || item.desc,
//           quantity: detail.Quantity > 0 ? detail.Quantity : 1, unitCost: detail.Price,
//           taxCode, taxPercent: codeRate(taxCode), warehouse: detail.WhsCode || warehouses[0],
//           cashDiscount: 0, discount1: 0, discount2: 0, discount3: 0, discount4: 0,
//           branchStock: num(detail.BranchStock), warehouseStock: detail.InStock,
//         }];
//       });
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to load item details.", "error");
//     }
//   }

//   // Enter before the list appears (for example from a barcode scanner) searches straight away.
//   async function searchAndAdd() {
//     const text = itemQuery.trim();
//     if (text.length < 2) return;
//     setOpenList(null);
//     try {
//       const [first] = await searchGoodsReceiptItem(text, searchType);
//       if (first) await addItem(first);
//       else notify("No matching item found.", "warning");
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//     }
//   }

//   function updateRow(lineId: number, patch: Partial<GRPORow>) {
//     setRows((current) => current.map((r) => (r.lineId === lineId ? { ...r, ...patch } : r)));
//   }

//   function copyFromGRPO() {
//     const source = goodsReceipts.find((r) => r.grpo?.rows.length);
//     const grpo = source?.grpo;
//     if (!source || !grpo) {
//       notify("No saved GRPO item rows are available to copy.", "warning");
//       return;
//     }
//     cancelDetails();
//     setRows(grpo.rows.map((r, i) => ({ ...r, lineId: i + 1 })));
//     setForm((f) => ({
//       ...f, supplierName: source.party, supplierCode: grpo.supplierCode, phone: grpo.phone, street: grpo.street,
//       block: grpo.block, city: grpo.city, zipCode: grpo.zipCode, gstNumber: grpo.gstNumber, shipFrom: grpo.shipFrom,
//       grnNumber: grpo.grnNumber, vendorReference: grpo.vendorReference || source.reference,
//     }));
//     notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
//   }

//   function createSerial() {
//     if (findMode) return;
//     set("serialNumber", `GRET-${currentDate.replace(/-/g, "")}-${String(existingReturns.length + 1).padStart(3, "0")}`);
//     notify("Goods return serial number generated.", "success");
//   }

//   function reset(nextFindMode = false) {
//     cancelDetails();
//     formVersion.current += 1;
//     setForm(initial);
//     setRows([]);
//     setFreightRows([]);
//     setFreightDraft(null);
//     setFiles([]);
//     setItemQuery("");
//     setSearchNumber("");
//     setPopup(null);
//     setFindMode(nextFindMode);
//     if (nextFindMode) requestAnimationFrame(() => document.getElementById("gret-doc-no")?.focus());
//   }

//   function openFind() {
//     setFindQuery(searchNumber);
//     setSelectedId(findResults[0]?.id ?? "");
//     setPopup("find");
//   }

//   function confirmFind(id = selectedId) {
//     const found = existingReturns.find((r) => r.id === id);
//     if (!found) {
//       notify("Select a goods return from the list.", "warning");
//       return;
//     }
//     setPopup(null);
//     setFindMode(false);
//     onFindReturn(found);
//   }

//   async function submit(event?: FormEvent<HTMLFormElement>) {
//     event?.preventDefault();
//     if (findMode) return openFind();
//     if (saving) return;
//     if (form.supplierName.trim().length < 2) return notify("Enter a supplier name.", "error");
//     if (!rows.length || rows.some((r) => !(r.quantity > 0) || !(r.unitCost >= 0))) {
//       return notify("Add return items and check each quantity and price.", "error");
//     }
//     if (total <= 0 || subtotal > 1_000_000_000) return notify("Enter a valid return amount.", "error");
//     if (num(form.discountPercent) < 0 || num(form.discountPercent) > 100 || num(form.freight) < 0 || Math.abs(num(form.rounding)) > 100_000) {
//       return notify("Check freight, discount, and rounding values.", "error");
//     }

//     const goodsReturn: GoodsReturnDetails = {
//       ...form,
//       registerMode: "GoodsReturn",
//       rows, totalQuantity, totalBeforeDiscount: subtotal, discountAmount, tax, total,
//       freight: num(form.freight),
//       discountPercent: num(form.discountPercent),
//       rounding: num(form.rounding),
//     };
//     setSaving(true);
//     try {
//       await onSave({
//         party: form.supplierName.trim(),
//         amount: total,
//         date: form.receivedDate,
//         reference: form.vendorReference.trim() || form.serialNumber.trim() || "Goods Return",
//         details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//         goodsReturn,
//       });
//     } finally {
//       setSaving(false);
//     }
//   }

//   useTransactionShortcuts({
//     hasOpenModal: popup !== null || freightDraft !== null,
//     onEscape: () => (freightDraft ? setFreightDraft(null) : setPopup(null)),
//     onSearch: () => reset(true),
//     onFind: () => (findMode ? openFind() : reset(true)),
//     onCancel: () => (findMode ? reset() : onCancel()),
//     onSave: () => { if (!findMode) void submit(); },
//     onFocusItemSearch: () => document.getElementById("gret-item-search")?.focus(),
//     onSerial: createSerial,
//     onRemarks: () => setPopup("supplier"),
//   });

//   function field(label: string, key: keyof typeof initial, type = "text", full = false) {
//     return (
//       <label className={`form-field st-field${full ? " st-field-full" : ""}`}>
//         <span>{label}</span>
//         <Input type={type} step={type === "number" ? "0.01" : undefined} value={form[key]} disabled={findMode} onChange={(e) => set(key, e.target.value)} />
//       </label>
//     );
//   }

//   function readOnlyField(label: string, value: string) {
//     return (
//       <label className="form-field st-field">
//         <span>{label}</span>
//         <Input value={value} readOnly tabIndex={-1} className="grpo-num-readonly" />
//       </label>
//     );
//   }

//   const itemOpen = openList === "item" && !findMode && itemMatches.length > 0;

//   return (
//     <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
//       <FormTabs>
//         <div className="st-hero-bar">
//           <div className="st-route-summary">
//             <span className="st-route-label">MODE</span>
//             <span className="st-route-chip">Goods Return</span>
//             {(form.supplierCode || form.supplierName) && (
//               <span className="st-supplier-chip">{[form.supplierCode, form.supplierName].filter(Boolean).join(" · ")}</span>
//             )}
//             {form.city && <span className="st-route-chip">{form.city}</span>}
//           </div>
//           <div className="st-hero-metrics">
//             <Button type="button" variant="primary" className={`st-hero-search-btn${findMode ? " is-active" : ""}`} onClick={() => reset(true)}>
//               <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
//             </Button>
//             <div className="grpo-hero-doc-group">
//               <Input
//                 id="gret-doc-no" aria-label="DocNum" className="grpo-hero-doc-input" value={searchNumber} readOnly={!findMode}
//                 placeholder={findMode ? "Enter DocNum" : "DocNum"} onChange={(e) => setSearchNumber(e.target.value)}
//                 onKeyDown={(e) => { if (e.key === "Enter" && findMode) { e.preventDefault(); openFind(); } }}
//               />
//               <Button type="button" variant="primary" className="st-hero-search-btn" disabled={!findMode} onClick={openFind}>
//                 <Icon name="search" size={13} /> Find <kbd className="st-kbd">F3</kbd>
//               </Button>
//             </div>
//           </div>
//         </div>

//         <div ref={splitRef} className="st-main-split" style={{ height: splitHeight, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
//           <section className="st-card st-items-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="grid" size={17} /></span>
//                 <div><h3>Goods return items</h3></div>
//               </div>
//               <div className="st-card-badges">
//                 <span className="st-metric-pill"><span>Lines</span><strong>{rows.length}</strong></span>
//                 <span className="st-metric-pill"><span>Total Qty</span><strong>{totalQuantity}</strong></span>
//                 <span className="st-metric-pill is-accent"><span>Total</span><strong>{formatCurrency(total)}</strong></span>
//               </div>
//             </div>

//             <div className="st-item-toolbar">
//               <label className="form-field st-field st-inline-field">
//                 <span>Choose From</span>
//                 <Select value={chooseFrom} disabled={findMode} onChange={(e) => setChooseFrom(e.target.value)}>
//                   <option value="Item">Item</option>
//                   <option value="BarCode">BarCode</option>
//                 </Select>
//               </label>
//               <div className="form-field st-field st-inline-field st-autocomplete">
//                 <label htmlFor="gret-item-search">Find Item <kbd className="st-kbd">F6</kbd></label>
//                 <div className="st-input-wrap">
//                   <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//                   <Input
//                     id="gret-item-search" value={itemQuery} disabled={findMode} autoComplete="off" placeholder="Search item code or name"
//                     onChange={(e) => { setItemQuery(e.target.value); setOpenList("item"); setActive(0); }}
//                     onFocus={() => { setOpenList("item"); setActive(0); }}
//                     onBlur={() => setOpenList(null)}
//                     onKeyDown={(e) => {
//                       if (e.key === "Enter" && !itemOpen) {
//                         e.preventDefault();
//                         void searchAndAdd();
//                         return;
//                       }
//                       handleDropdownKeyNavigation(e, {
//                         isOpen: itemOpen, items: itemMatches, activeIndex: active, setActiveIndex: setActive,
//                         onSelect: addItem, onClose: () => setOpenList(null), onOpen: () => setOpenList("item"),
//                       });
//                     }}
//                   />
//                   {itemLoading && <span className="st-input-status">Searching...</span>}
//                 </div>
//                 {itemOpen && (
//                   <div className="st-dropdown st-dropdown-wide" role="listbox">
//                     {itemMatches.map((p, i) => (
//                       <button
//                         key={p.code} type="button" role="option" aria-selected={i === active}
//                         className={`st-dropdown-option${i === active ? " is-active" : ""}`}
//                         onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => addItem(p)}
//                       >
//                         <span className="st-dropdown-code">{p.code}</span>
//                         <span className="st-dropdown-name">{p.desc}</span>
//                         <Icon name="plus" size={14} />
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>

//             <div className="st-table-wrap" style={{ flex: "1 1 0", minHeight: 0, maxHeight: "none", overflow: "auto" }}>
//               <table className="data-table st-table grpo-items-table">
//                 <thead>
//                   <tr>
//                     <th className="grpo-col-delete">Delete</th>
//                     <th className="grpo-col-line">LineId</th>
//                     {/* <th className="grpo-col-tax">Tax Code</th> */}
//                     <th className="grpo-col-code">Product</th>
//                     <th className="grpo-col-whs">Warehouse</th>
//                     <th className="grpo-col-desc">Description</th>
//                     {/* <th className="grpo-col-tax-rate">Tax</th> */}
//                     <th className="grpo-col-cost">Price</th>
//                     <th className="grpo-col-cost">Instock </th>
//                     <th className="grpo-col-total">Line Total</th>
//                     {discountFields.map(([key, label, cls]) => <th key={key} className={cls}>{label}</th>)}
//                     <th className="grpo-col-qty">Quantity</th>
//                     <th className="grpo-col-branch-stock">Branch Stock</th>
//                     {/* <th className="grpo-col-whs-stock">Warehouse Stock</th> */}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rows.length === 0 && (
//                     <tr>
//                       <td colSpan={17} className="st-empty-cell">
//                         <div className="st-empty-inner">
//                           <span className="st-empty-icon"><Icon name="package" size={18} /></span>
//                           <span>Search items above or use Copy From GRPO.</span>
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                   {rows.map((row) => {
//                     const numberInput = (key: "taxPercent" | "unitCost" | "quantity" | (typeof discountFields)[number][0], label: string) => (
//                       <Input
//                         type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                         aria-label={`${label} for ${row.itemName}`} disabled={findMode}
//                         value={key === "taxPercent" ? rowRate(row) : row[key] ?? 0}
//                         onChange={(e) => updateRow(row.lineId, { [key]: Math.max(0, num(e.target.value)) })}
//                       />
//                     );
//                     return (
//                       <tr key={row.lineId}>
//                         <td className="grpo-col-delete">
//                           <button
//                             type="button" tabIndex={-1} className="st-remove-btn" disabled={findMode} aria-label={`Delete ${row.itemName}`}
//                             onClick={() => setRows((c) => c.filter((r) => r.lineId !== row.lineId).map((r, i) => ({ ...r, lineId: i + 1 })))}
//                           >×</button>
//                         </td>
//                         <td className="grpo-col-line"><span className="st-line-badge">{row.lineId}</span></td>
//                         <td className="grpo-col-tax">
//                           <Select className="st-grid-select" value={row.taxCode} disabled={findMode}
//                             onChange={(e) => updateRow(row.lineId, { taxCode: e.target.value, taxPercent: codeRate(e.target.value) })}>
//                             {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                           </Select>
//                         </td>
//                         <td className="grpo-col-code"><span className="st-code-pill">{row.itemCode}</span></td>
//                         <td className="grpo-col-whs">
//                           <Select className="st-grid-select" value={row.warehouse} disabled={findMode}
//                             onChange={(e) => updateRow(row.lineId, { warehouse: e.target.value })}>
//                             {[...new Set([row.warehouse, ...warehouses])].map((w) => <option key={w} value={w}>{w}</option>)}
//                           </Select>
//                         </td>
//                         <td className="grpo-col-desc" title={row.itemName}>{row.itemName}</td>
//                         <td className="grpo-col-tax-rate">{numberInput("taxPercent", "Tax %")}</td>
//                         <td className="grpo-col-cost">{numberInput("unitCost", "Price")}</td>
//                         <td className="grpo-col-total">{formatCurrency(lineTotal(row))}</td>
//                         {discountFields.map(([key, label, cls]) => <td key={key} className={cls}>{numberInput(key, label)}</td>)}
//                         <td className="grpo-col-qty">{numberInput("quantity", "Quantity")}</td>
//                         <td className="grpo-col-branch-stock"><span className="st-stock-pill">{(row.branchStock ?? 0).toFixed(2)}</span></td>
//                         <td className="grpo-col-whs-stock"><span className="st-stock-pill">{(row.warehouseStock ?? 0).toFixed(2)}</span></td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           </section>

//           <section className="st-card st-details-card" style={{ minHeight: 0, overflowY: "auto" }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="package" size={17} /></span>
//                 <div><h3>Goods return details</h3></div>
//               </div>
//             </div>
//             <div className="stock-transfer-fields">
//               <SupplierSearch
//                 supplierCode={form.supplierCode}
//                 supplierName={form.supplierName}
//                 phone={form.phone}
//                 disabled={findMode}
//                 onType={typeSupplier}
//                 onSelect={selectSupplier}
//               />
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-action-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn ds-remarks-btn" onClick={() => setPopup("supplier")}>
//                     <Icon name="users" size={14} /><span>Supplier details</span><kbd className="st-kbd">F8</kbd>
//                   </Button>
//                   <Button type="button" variant="primary" className="st-serial-btn st-panel-primary-btn ds-serial-btn" disabled={findMode} onClick={createSerial}>
//                     <Icon name="grid" size={14} /><span>Serial</span><kbd className="st-kbd">F7</kbd>
//                   </Button>
//                 </div>
//               </div>
//               {field("GRN No", "grnNumber")}
//               <label className="form-field st-field">
//                 <span>Register Mode</span>
//                 <Input value="GoodsReturn" readOnly tabIndex={-1} />
//               </label>
//               {field("Received Date", "receivedDate", "date")}
//               {field("Supplier Invoice Date", "supplierInvoiceDate", "date")}
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="secondary" className="st-panel-primary-btn" disabled={findMode} onClick={copyFromGRPO}>Copy From GRPO</Button>
//                 </div>
//               </div>
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn" onClick={() => setPopup("summary")}>
//                     <Icon name="receipt" size={14} /><span>Tax &amp; Summary</span>
//                   </Button>
//                   <Button type="button" variant="primary" className={`st-transport-trigger st-panel-primary-btn${files.length ? " has-values" : ""}`} onClick={() => setPopup("attachments")}>
//                     <Icon name="clipboard" size={14} /><span>Attachments{files.length ? ` (${files.length})` : ""}</span>
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </section>
//         </div>

//         <div className="modal-actions st-modal-actions">
//           <Button type="button" variant="secondary" onClick={() => (findMode ? reset() : onCancel())}>Cancel <kbd className="st-kbd">F4</kbd></Button>
//           <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//           <Button type="submit" disabled={saving}>
//             <Icon name="check" size={16} /> {saving ? "Saving..." : findMode ? "Find" : "Add Goods Return"}{" "}
//             <kbd className="st-kbd">{findMode ? "F3" : "F5"}</kbd>
//           </Button>
//         </div>
//       </FormTabs>

//       {popup === "supplier" && (
//         <Modal title="Supplier Details" subtitle="Address, GST, Mobile No and Ship From" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Mobile No", "phone")}
//             {field("GST No", "gstNumber")}
//             {field("Street", "street")}
//             {field("Block", "block")}
//             {field("City", "city")}
//             {field("ZipCode", "zipCode")}
//             <label className="form-field st-field st-field-full">
//               <span>Ship From</span>
//               <Select value={form.shipFrom} disabled={findMode || detailsLoading} onChange={(e) => void changeShipFrom(e.target.value)}>
//                 <option value="">
//                   {detailsLoading ? "Loading Ship From..." : shipFromOptions.length ? "Select Ship From" : "No Ship From address"}
//                 </option>
//                 {[...new Set([form.shipFrom, ...shipFromOptions])].filter(Boolean).map((a) => <option key={a} value={a}>{a}</option>)}
//               </Select>
//             </label>
//           </div>
//         </Modal>
//       )}

//       {popup === "summary" && (
//         <Modal title="Vendor Ref, Remarks & Tax Details" subtitle="Freight, discount, rounding and totals" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Vendor Ref.No", "vendorReference")}
//             {field("Serial No", "serialNumber")}
//             {readOnlyField("Total Before Discount", formatCurrency(subtotal))}
//             <div className="form-field st-field">
//               <label htmlFor="gret-freight">Freight</label>
//               <div className="grpo-freight-wrap">
//                 <Button type="button" variant="primary" className="grpo-freight-more" aria-label="Freight details" disabled={findMode}
//                   onClick={() => setFreightDraft(freightRows.length ? freightRows : [newFreight()])}>...</Button>
//                 <Input id="gret-freight" type="number" min="0" step="0.01" className="grpo-num-readonly" value={form.freight} disabled={findMode} onChange={(e) => set("freight", e.target.value)} />
//               </div>
//             </div>
//             {field("Discount %", "discountPercent", "number")}
//             {readOnlyField("Discount Amount", formatCurrency(discountAmount))}
//             {field("Rounding", "rounding", "number")}
//             {readOnlyField("Tax", formatCurrency(tax))}
//             <label className="form-field st-field">
//               <span>Indicator</span>
//               <Select value={form.indicator} disabled={findMode} onChange={(e) => set("indicator", e.target.value)}>
//                 <option>Default</option><option>Information</option><option>Warning</option>
//               </Select>
//             </label>
//             {field("Remarks", "remarks", "text", true)}
//             <label className="form-field st-field st-field-full">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly className="grpo-num-readonly grpo-total-highlight" />
//             </label>
//           </div>
//         </Modal>
//       )}

//       {freightDraft && (
//         <Modal
//           title="Freight" subtitle="Add freight charges, tax codes, and amounts" nested
//           className="st-transport-dialog grpo-freight-dialog" onClose={() => setFreightDraft(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft([...freightDraft, newFreight()])}><Icon name="plus" size={13} /> Add Row</Button>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft(null)}>CANCEL</Button>
//             <Button type="button" onClick={() => {
//               setFreightRows(freightDraft);
//               set("freight", String(round(freightDraft.reduce((s, r) => s + num(r.netAmount), 0))));
//               setFreightDraft(null);
//             }}><Icon name="check" size={15} /> ADD</Button>
//           </>}
//         >
//           <div className="st-serial-table-box">
//             <table className="st-serial-table grpo-freight-table">
//               <thead><tr><th>Delete</th><th>FreightName</th><th>Remarks</th><th>NetAmount</th><th>TaxCode</th><th>TaxAmount</th></tr></thead>
//               <tbody>
//                 {freightDraft.map((row) => {
//                   const edit = (patch: Partial<FreightRow>) => setFreightDraft(freightDraft.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
//                   return (
//                     <tr key={row.id}>
//                       <td><button type="button" className="st-remove-btn" aria-label="Delete freight row" onClick={() => setFreightDraft(freightDraft.filter((r) => r.id !== row.id))}>×</button></td>
//                       <td><Input className="st-grid-text-input" value={row.freightName} onChange={(e) => edit({ freightName: e.target.value })} /></td>
//                       <td><Input className="st-grid-text-input" value={row.remarks} onChange={(e) => edit({ remarks: e.target.value })} /></td>
//                       <td><Input type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input" value={row.netAmount} onChange={(e) => edit({ netAmount: e.target.value })} /></td>
//                       <td>
//                         <Select className="st-grid-select" value={row.taxCode} onChange={(e) => edit({ taxCode: e.target.value })}>
//                           {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-freight-tax-amt">{((num(row.netAmount) * codeRate(row.taxCode)) / 100).toFixed(2)}</td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "attachments" && (
//         <Modal title="Attachments" subtitle="Browse or remove supporting documents" onClose={() => setPopup(null)}>
//           <Input type="file" multiple disabled={findMode} onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
//           <div className="st-serial-table-box" style={{ minHeight: 180 }}>
//             <table className="st-serial-table">
//               <thead><tr><th>File Name</th><th>Type</th><th>Delete</th></tr></thead>
//               <tbody>
//                 {files.length === 0 && <tr><td colSpan={3} className="st-serial-empty">No attachments added yet.</td></tr>}
//                 {files.map((file, i) => (
//                   <tr key={`${file.name}-${i}`}>
//                     <td>{file.name}</td>
//                     <td>{file.name.split(".").pop()?.toUpperCase()}</td>
//                     <td><button type="button" className="st-remove-btn" aria-label={`Delete ${file.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "find" && (
//         <Modal
//           title="Find Goods Return" subtitle="Select a record and click OK to open it" className="st-find-dialog" onClose={() => setPopup(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setPopup(null)}>Cancel</Button>
//             <Button type="button" disabled={!selectedId} onClick={() => confirmFind()}><Icon name="check" size={15} /> OK</Button>
//           </>}
//         >
//           <Input autoFocus placeholder="Search DocNum, supplier, serial..." value={findQuery}
//             onChange={(e) => { setFindQuery(e.target.value); setSelectedId(""); }}
//             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmFind(selectedId || findResults[0]?.id); } }} />
//           <div className="st-serial-table-box">
//             <table className="st-serial-table st-find-table">
//               <thead><tr><th>Select</th><th>Doc No</th><th>Date</th><th>Supplier</th><th>Serial No</th><th>Total</th></tr></thead>
//               <tbody>
//                 {findResults.length === 0 && <tr><td colSpan={6} className="st-serial-empty">No matching goods returns found.</td></tr>}
//                 {findResults.map((r) => (
//                   <tr key={r.id} className={selectedId === r.id ? "is-selected" : undefined} onClick={() => setSelectedId(r.id)} onDoubleClick={() => confirmFind(r.id)}>
//                     <td><input type="radio" className="st-serial-checkbox" checked={selectedId === r.id} onChange={() => setSelectedId(r.id)} /></td>
//                     <td><strong>{r.id}</strong></td>
//                     <td>{r.date}</td>
//                     <td>{r.party}</td>
//                     <td>{r.goodsReturn?.serialNumber || "-"}</td>
//                     <td>{formatCurrency(r.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}
//     </form>
//   );
// }
// "use client";

// import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
// import { Button } from "@/components/ui/button";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { handleDropdownKeyNavigation, useTransactionShortcuts } from "@/hooks/use-transaction-shortcuts";
// import {
//   fillGRPOAPShipFrom,
//   fillGRPOShipFromList,
//   fillGRPOShiptoAddress,
//   fillGRPOTaxCodes,
//   fillGRPOWarehouses,
//   searchGRPOCustomer,
//   type GRPOCustomerSearchItem,
//   type GRPOShipToAddress,
// } from "@/services/grpo";
// import { formatCurrency } from "@/services/orders";
// import {
//   fillGoodsReceiptItemDetails,
//   searchGoodsReceiptItem,
//   type GoodsReceiptItem,
// } from "@/services/goods-receipt";
// import type { BusinessTransaction, CreateBusinessTransactionInput, GoodsReturnDetails, GRPORow } from "@/types/pos";

// type GoodsReturnFormProps = {
//   currentDate: string;
//   existingReturns: BusinessTransaction[];
//   goodsReceipts: BusinessTransaction[];
//   onCancel: () => void;
//   onFindReturn: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const USER_ID = "1"; // Replace with the logged-in user's ID.

// type FreightRow = { id: string; freightName: string; remarks: string; netAmount: string; taxCode: string };
// const newFreight = (): FreightRow => ({ id: `freight-${Date.now()}-${Math.random()}`, freightName: "", remarks: "", netAmount: "0.00", taxCode: "SG+CG@0" });

// const num = (value: string | number) => (Number.isFinite(Number(value)) ? Number(value) : 0);
// const round = (value: number) => Math.round(value * 100) / 100;
// const codeRate = (code: string) => Number(code.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
// const lineTotal = (row: GRPORow) => round(num(row.quantity) * num(row.unitCost));
// // The table has no discount or tax columns, so rows must not carry hidden ones.
// const noDiscountOrTax = { taxCode: "", taxPercent: 0, cashDiscount: 0, discount1: 0, discount2: 0, discount3: 0, discount4: 0 };

// function Modal({ title, subtitle, onClose, footer, className = "st-transport-dialog", nested, children }: {
//   title: string; subtitle: string; onClose: () => void; footer?: ReactNode; className?: string; nested?: boolean; children: ReactNode;
// }) {
//   return (
//     <div
//       className={`st-serial-backdrop${nested ? " grpo-nested-backdrop" : ""}`}
//       role="dialog" aria-modal="true" aria-label={title}
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div className={`st-serial-dialog ${className}`}>
//         <div className="st-serial-header">
//           <div className="st-serial-title-group">
//             <div className="st-serial-icon"><Icon name="receipt" size={18} /></div>
//             <div><h4>{title}</h4><p>{subtitle}</p></div>
//           </div>
//           <div className="st-serial-header-right">
//             <button type="button" className="st-serial-close" aria-label={`Close ${title}`} onClick={onClose}>
//               <Icon name="close" size={16} />
//             </button>
//           </div>
//         </div>
//         <div className="st-transport-dialog-body">{children}</div>
//         <div className="st-serial-footer">
//           <div className="st-serial-actions">
//             {footer ?? <Button type="button" onClick={onClose}><Icon name="check" size={15} /> DONE</Button>}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// type SearchType = "code" | "name" | "phone";

// type SupplierSearchProps = {
//   supplierCode: string;
//   supplierName: string;
//   phone: string;
//   disabled?: boolean;
//   onType: (type: SearchType, value: string) => void;
//   onSelect: (item: GRPOCustomerSearchItem) => void;
// };

// function SupplierSearch({ supplierCode, supplierName, phone, disabled, onType, onSelect }: SupplierSearchProps) {
//   const { notify } = useToast();
//   // The field being typed in. null means don't search (e.g. just after selecting).
//   const [typing, setTyping] = useState<SearchType | null>(null);
//   const [results, setResults] = useState<GRPOCustomerSearchItem[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [activeIndex, setActiveIndex] = useState(0);
//   const values = { code: supplierCode, name: supplierName, phone };

//   useEffect(() => {
//     setResults([]);
//     setActiveIndex(0);
//     const custCode = supplierCode.trim();
//     const custName = supplierName.trim();
//     const mobileNo = phone.trim();
//     const searchText = typing === "code" ? custCode : typing === "name" ? custName : typing === "phone" ? mobileNo : "";
//     if (!typing || searchText.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setLoading(true);
//         const list = await searchGRPOCustomer(
//           // A mobile search must not be narrowed by the supplier already on screen.
//           typing === "phone"
//             ? { searchType: typing, searchText, mobileNo }
//             : { searchType: typing, searchText, custCode, custName, mobileNo },
//           controller.signal,
//         );
//         if (controller.signal.aborted) return;
//         // A full mobile number that belongs to one supplier fills the details without clicking.
//         const lastTen = (value: string) => value.replace(/\D/g, "").slice(-10);
//         const exact = list.filter((item) => item.custId && lastTen(item.phoneNo) === lastTen(mobileNo));
//         if (typing === "phone" && lastTen(mobileNo).length === 10 && new Set(exact.map((item) => item.custId)).size === 1) {
//           setTyping(null);
//           onSelect(exact[0]);
//           return;
//         }
//         setResults(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search suppliers.", "error");
//       } finally {
//         if (!controller.signal.aborted) setLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setLoading(false);
//     };
//     // onSelect is left out on purpose: it changes on every render and would restart the search.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [typing, supplierCode, supplierName, phone, notify]);

//   // One row per supplier; the mobile list also needs a number on each row.
//   const seen = new Set<string>();
//   const matches = results.filter((item) => {
//     if (typing === "phone" ? !item.phoneNo : !item.custId && !item.custName) return false;
//     const key = `${item.custId}|${item.custName}${typing === "phone" ? `|${item.phoneNo}` : ""}`.toLowerCase();
//     if (seen.has(key)) return false;
//     seen.add(key);
//     return true;
//   });

//   function select(item: GRPOCustomerSearchItem) {
//     setTyping(null);
//     setLoading(false);
//     onSelect(item);
//   }

//   function renderField(type: SearchType, label: string) {
//     const open = typing === type && matches.length > 0;
//     return (
//       <div className={`form-field st-field st-autocomplete${type === "phone" ? " st-field-full" : ""}`}>
//         <label htmlFor={`gret-supplier-${type}`}>{label}</label>
//         <div className={`st-input-wrap${loading && typing === type ? " has-status" : ""}`}>
//           <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//           <Input
//             id={`gret-supplier-${type}`}
//             value={values[type]}
//             disabled={disabled}
//             autoComplete="off"
//             placeholder={type === "phone" ? "Search mobile number" : label}
//             maxLength={type === "phone" ? 30 : 100}
//             onChange={(e) => { setTyping(type); onType(type, e.target.value); }}
//             onBlur={() => setTyping(null)}
//             onKeyDown={(e) => handleDropdownKeyNavigation(e, {
//               isOpen: open, items: matches, activeIndex, setActiveIndex,
//               onSelect: select, onClose: () => setTyping(null), onOpen: () => setTyping(type),
//             })}
//           />
//           {loading && typing === type && <span className="st-input-status">Searching...</span>}
//         </div>
//         {open && (
//           <div className={`st-dropdown${type === "code" ? "" : " st-dropdown-right"}`} role="listbox" aria-label={`${label} suggestions`}>
//             <div className="st-dropdown-header" aria-hidden="true">
//               <span>{type === "phone" ? "Matching mobile numbers" : "Matching suppliers"}</span>
//               <span className="st-dropdown-count">{matches.length}</span>
//             </div>
//             {matches.map((item, index) => (
//               <button
//                 key={`${item.custId}-${index}`} type="button" role="option" aria-selected={index === activeIndex}
//                 className={`st-dropdown-option${index === activeIndex ? " is-active" : ""}`}
//                 onMouseEnter={() => setActiveIndex(index)}
//                 onMouseDown={(e) => e.preventDefault()}
//                 onClick={() => select(item)}
//               >
//                 <span className="st-dropdown-code">{type === "phone" ? item.phoneNo : item.custId}</span>
//                 <span className="st-dropdown-name">{item.custName}</span>
//                 <Icon name="chevron-right" size={14} />
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     );
//   }

//   return (
//     <>
//       {renderField("code", "Supplier code")}
//       {renderField("name", "Name")}
//       {renderField("phone", "Mobile No")}
//     </>
//   );
// }

// export function GoodsReturnForm({ currentDate, existingReturns, goodsReceipts, onCancel, onFindReturn, onSave }: GoodsReturnFormProps) {
//   const { notify } = useToast();
//   const initial = {
//     supplierCode: "", supplierName: "", phone: "", street: "", block: "", city: "", zipCode: "", gstNumber: "",
//     shipFrom: "", grnNumber: "", serialNumber: "", receivedDate: currentDate, supplierInvoiceDate: currentDate,
//     vendorReference: "", indicator: "Default", freight: "0", discountPercent: "0", rounding: "0", remarks: "",
//   };
//   const [form, setForm] = useState(initial);
//   const set = (key: keyof typeof initial, value: string) => setForm((f) => ({ ...f, [key]: value }));

//   const [findMode, setFindMode] = useState(false);
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemQuery, setItemQuery] = useState("");
//   const [openList, setOpenList] = useState<"item" | null>(null);
//   const [active, setActive] = useState(0);
//   const [popup, setPopup] = useState<"supplier" | "summary" | "attachments" | "find" | null>(null);
//   const [freightRows, setFreightRows] = useState<FreightRow[]>([]);
//   const [freightDraft, setFreightDraft] = useState<FreightRow[] | null>(null);
//   const [files, setFiles] = useState<File[]>([]);
//   const [searchNumber, setSearchNumber] = useState("");
//   const [findQuery, setFindQuery] = useState("");
//   const [selectedId, setSelectedId] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [itemMatches, setItemMatches] = useState<GoodsReceiptItem[]>([]);
//   const [itemLoading, setItemLoading] = useState(false);
//   // Ignores item details that arrive after the form has been reset.
//   const formVersion = useRef(0);
//   const [taxCodes, setTaxCodes] = useState(["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]);
//   const [warehouses, setWarehouses] = useState(["Main", "Branch", "Supplier warehouse"]);

//   const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
//   const [detailsLoading, setDetailsLoading] = useState(false);
//   // Ignores replies for a supplier that has since been changed.
//   const detailsRequest = useRef(0);

//   // Size the two panels to exactly the space left on screen, so the page doesn't scroll.
//   const splitRef = useRef<HTMLDivElement>(null);
//   const [splitHeight, setSplitHeight] = useState<number>();

//   useEffect(() => {
//     function fit() {
//       const split = splitRef.current;
//       const formElement = split?.closest("form");
//       if (!split || !formElement) return;
//       const box = split.getBoundingClientRect();
//       // Footer inside the form, plus the bottom spacing of everything around it.
//       let below = formElement.getBoundingClientRect().bottom - box.bottom;
//       for (let el = formElement.parentElement; el; el = el.parentElement) {
//         const css = getComputedStyle(el);
//         below += parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) + parseFloat(css.marginBottom);
//       }
//       setSplitHeight(Math.max(360, Math.floor(window.innerHeight - box.top - window.scrollY - below)));
//     }
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);

//   useEffect(() => {
//     let cancelled = false;
//     void Promise.allSettled([fillGRPOTaxCodes(1), fillGRPOWarehouses("GRPO", 1)]).then(([tax, whs]) => {
//       if (cancelled) return;
//       if (tax.status === "fulfilled" && tax.value.length) setTaxCodes(tax.value);
//       if (whs.status === "fulfilled" && whs.value.length) setWarehouses(whs.value);
//     });
//     return () => { cancelled = true; };
//   }, []);

//   const totalQuantity = round(rows.reduce((sum, row) => sum + num(row.quantity), 0));
//   const subtotal = round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
//   const discountAmount = round((subtotal * num(form.discountPercent)) / 100);
//   const freightTax = freightRows.reduce((sum, r) => sum + (num(r.netAmount) * codeRate(r.taxCode)) / 100, 0);
//   const tax = round(freightTax);
//   const total = round(subtotal - discountAmount + num(form.freight) + num(form.rounding) + tax);

//   const searchType = chooseFrom === "BarCode" ? "Barcode" : "Item";

//   useEffect(() => {
//     setItemMatches([]);
//     setActive(0);
//     const text = itemQuery.trim();
//     if (openList !== "item" || text.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setItemLoading(true);
//         const list = await searchGoodsReceiptItem(text, searchType, controller.signal);
//         if (!controller.signal.aborted) setItemMatches(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//       } finally {
//         if (!controller.signal.aborted) setItemLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setItemLoading(false);
//     };
//   }, [itemQuery, searchType, openList, notify]);

//   const findResults = existingReturns.filter((r) =>
//     [r.id, r.party, r.reference, r.goodsReturn?.serialNumber ?? ""].some((v) =>
//       v.toLowerCase().includes((findQuery || searchNumber).trim().toLowerCase())));

//   const clearedDetails = { street: "", block: "", city: "", zipCode: "", gstNumber: "", shipFrom: "" };

//   function cancelDetails() {
//     detailsRequest.current += 1;
//     setDetailsLoading(false);
//     setShipFromOptions([]);
//   }

//   function typeSupplier(type: "code" | "name" | "phone", value: string) {
//     if (type === "phone") {
//       // Entering a different number removes the previously chosen supplier.
//       if (form.supplierCode && form.supplierName) {
//         cancelDetails();
//         setForm((f) => ({ ...f, ...clearedDetails, supplierCode: "", supplierName: "", phone: value }));
//       } else {
//         set("phone", value);
//       }
//       return;
//     }
//     cancelDetails();
//     setForm((f) => ({
//       ...f,
//       // Retyping a chosen supplier also clears that supplier's mobile number.
//       ...(f.supplierCode && f.supplierName ? { phone: "" } : {}),
//       ...clearedDetails,
//       supplierCode: type === "code" ? value : "",
//       supplierName: type === "name" ? value : "",
//     }));
//   }

//   function applyAddress(detail: GRPOShipToAddress, includeGst: boolean) {
//     setForm((f) => ({
//       ...f,
//       supplierCode: detail.cardCode || f.supplierCode,
//       supplierName: detail.cardName || f.supplierName,
//       phone: detail.county.trim() || f.phone,
//       street: detail.street,
//       block: detail.block,
//       city: detail.city,
//       zipCode: detail.zipCode,
//       gstNumber: includeGst ? detail.gstinNo : "",
//     }));
//   }

//   async function selectSupplier(item: GRPOCustomerSearchItem) {
//     cancelDetails();
//     const request = detailsRequest.current;
//     setForm((f) => ({ ...f, ...clearedDetails, supplierCode: item.custId, supplierName: item.custName, phone: item.phoneNo || f.phone }));
//     setDetailsLoading(true);
//     const [address, shipList] = await Promise.allSettled([
//       fillGRPOShiptoAddress(item.custName, item.custId),
//       fillGRPOShipFromList(1, item.custId),
//     ]);
//     if (request !== detailsRequest.current) return;
//     if (address.status === "fulfilled") {
//       if (address.value[0]) applyAddress(address.value[0], false);
//     } else {
//       notify("Unable to load supplier address details.", "error");
//     }
//     if (shipList.status === "fulfilled") setShipFromOptions(shipList.value);
//     else notify("Unable to load Ship From addresses.", "error");
//     setDetailsLoading(false);
//   }

//   // Same as GRPO: choosing Ship From fills the address and GST number.
//   async function changeShipFrom(shipFrom: string) {
//     setForm((f) => ({ ...f, shipFrom, gstNumber: "" }));
//     const code = form.supplierCode.trim();
//     if (!shipFrom || !code) return;
//     const request = ++detailsRequest.current;
//     setDetailsLoading(true);
//     try {
//       const [detail] = await fillGRPOAPShipFrom(shipFrom, code);
//       if (request !== detailsRequest.current) return;
//       if (detail) applyAddress(detail, true);
//       else notify("Supplier Ship From details not found.", "warning");
//     } catch (error) {
//       if (request !== detailsRequest.current) return;
//       notify(error instanceof Error ? error.message : "Unable to load Ship From details.", "error");
//     } finally {
//       if (request === detailsRequest.current) setDetailsLoading(false);
//     }
//   }

//   async function addItem(item: GoodsReceiptItem) {
//     setItemQuery("");
//     setOpenList(null);
//     const version = formVersion.current;
//     // Assumption: the branch is the first 4 characters of the warehouse code, as in Stock Transfer.
//     const branch = (warehouses[0] ?? "").slice(0, 4);
//     try {
//       const [detail] = await fillGoodsReceiptItemDetails(item.code, USER_ID, branch);
//       if (version !== formVersion.current) return;
//       if (!detail) {
//         notify(`No details found for ${item.code}.`, "warning");
//         return;
//       }
//       const itemCode = detail.Product || item.code;
//       setRows((current) => {
//         if (current.some((r) => r.itemCode === itemCode)) {
//           return current.map((r) => (r.itemCode === itemCode ? { ...r, quantity: round(r.quantity + 1) } : r));
//         }
//         if (current.length >= 50) return current;
//         return [...current, {
//           lineId: current.length + 1, itemCode, itemName: detail.Description || item.desc,
//           quantity: detail.Quantity > 0 ? detail.Quantity : 1, unitCost: detail.Price,
//           ...noDiscountOrTax, warehouse: detail.WhsCode || warehouses[0],
//           branchStock: num(detail.BranchStock), warehouseStock: detail.InStock,
//         }];
//       });
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to load item details.", "error");
//     }
//   }

//   // Enter before the list appears (for example from a barcode scanner) searches straight away.
//   async function searchAndAdd() {
//     const text = itemQuery.trim();
//     if (text.length < 2) return;
//     setOpenList(null);
//     try {
//       const [first] = await searchGoodsReceiptItem(text, searchType);
//       if (first) await addItem(first);
//       else notify("No matching item found.", "warning");
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//     }
//   }

//   function updateRow(lineId: number, patch: Partial<GRPORow>) {
//     setRows((current) => current.map((r) => (r.lineId === lineId ? { ...r, ...patch } : r)));
//   }

//   function copyFromGRPO() {
//     const source = goodsReceipts.find((r) => r.grpo?.rows.length);
//     const grpo = source?.grpo;
//     if (!source || !grpo) {
//       notify("No saved GRPO item rows are available to copy.", "warning");
//       return;
//     }
//     cancelDetails();
//     setRows(grpo.rows.map((r, i) => ({ ...r, ...noDiscountOrTax, lineId: i + 1 })));
//     setForm((f) => ({
//       ...f, supplierName: source.party, supplierCode: grpo.supplierCode, phone: grpo.phone, street: grpo.street,
//       block: grpo.block, city: grpo.city, zipCode: grpo.zipCode, gstNumber: grpo.gstNumber, shipFrom: grpo.shipFrom,
//       grnNumber: grpo.grnNumber, vendorReference: grpo.vendorReference || source.reference,
//     }));
//     notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
//   }

//   function createSerial() {
//     if (findMode) return;
//     set("serialNumber", `GRET-${currentDate.replace(/-/g, "")}-${String(existingReturns.length + 1).padStart(3, "0")}`);
//     notify("Goods return serial number generated.", "success");
//   }

//   function reset(nextFindMode = false) {
//     cancelDetails();
//     formVersion.current += 1;
//     setForm(initial);
//     setRows([]);
//     setFreightRows([]);
//     setFreightDraft(null);
//     setFiles([]);
//     setItemQuery("");
//     setSearchNumber("");
//     setPopup(null);
//     setFindMode(nextFindMode);
//     if (nextFindMode) requestAnimationFrame(() => document.getElementById("gret-doc-no")?.focus());
//   }

//   function openFind() {
//     setFindQuery(searchNumber);
//     setSelectedId(findResults[0]?.id ?? "");
//     setPopup("find");
//   }

//   function confirmFind(id = selectedId) {
//     const found = existingReturns.find((r) => r.id === id);
//     if (!found) {
//       notify("Select a goods return from the list.", "warning");
//       return;
//     }
//     setPopup(null);
//     setFindMode(false);
//     onFindReturn(found);
//   }

//   async function submit(event?: FormEvent<HTMLFormElement>) {
//     event?.preventDefault();
//     if (findMode) return openFind();
//     if (saving) return;
//     if (form.supplierName.trim().length < 2) return notify("Enter a supplier name.", "error");
//     if (!rows.length || rows.some((r) => !(r.quantity > 0) || !(r.unitCost >= 0))) {
//       return notify("Add return items and check each quantity and price.", "error");
//     }
//     if (total <= 0 || subtotal > 1_000_000_000) return notify("Enter a valid return amount.", "error");
//     if (num(form.discountPercent) < 0 || num(form.discountPercent) > 100 || num(form.freight) < 0 || Math.abs(num(form.rounding)) > 100_000) {
//       return notify("Check freight, discount, and rounding values.", "error");
//     }

//     const goodsReturn: GoodsReturnDetails = {
//       ...form,
//       registerMode: "GoodsReturn",
//       rows, totalQuantity, totalBeforeDiscount: subtotal, discountAmount, tax, total,
//       freight: num(form.freight),
//       discountPercent: num(form.discountPercent),
//       rounding: num(form.rounding),
//     };
//     setSaving(true);
//     try {
//       await onSave({
//         party: form.supplierName.trim(),
//         amount: total,
//         date: form.receivedDate,
//         reference: form.vendorReference.trim() || form.serialNumber.trim() || "Goods Return",
//         details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//         goodsReturn,
//       });
//     } finally {
//       setSaving(false);
//     }
//   }

//   useTransactionShortcuts({
//     hasOpenModal: popup !== null || freightDraft !== null,
//     onEscape: () => (freightDraft ? setFreightDraft(null) : setPopup(null)),
//     onSearch: () => reset(true),
//     onFind: () => (findMode ? openFind() : reset(true)),
//     onCancel: () => (findMode ? reset() : onCancel()),
//     onSave: () => { if (!findMode) void submit(); },
//     onFocusItemSearch: () => document.getElementById("gret-item-search")?.focus(),
//     onSerial: createSerial,
//     onRemarks: () => setPopup("supplier"),
//   });

//   function field(label: string, key: keyof typeof initial, type = "text", full = false) {
//     return (
//       <label className={`form-field st-field${full ? " st-field-full" : ""}`}>
//         <span>{label}</span>
//         <Input type={type} step={type === "number" ? "0.01" : undefined} value={form[key]} disabled={findMode} onChange={(e) => set(key, e.target.value)} />
//       </label>
//     );
//   }

//   function readOnlyField(label: string, value: string) {
//     return (
//       <label className="form-field st-field">
//         <span>{label}</span>
//         <Input value={value} readOnly tabIndex={-1} className="grpo-num-readonly" />
//       </label>
//     );
//   }

//   const itemOpen = openList === "item" && !findMode && itemMatches.length > 0;

//   return (
//     <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
//       <FormTabs>
//         <div className="st-hero-bar">
//           <div className="st-route-summary">
//             <span className="st-route-label">MODE</span>
//             <span className="st-route-chip">Goods Return</span>
//             {(form.supplierCode || form.supplierName) && (
//               <span className="st-supplier-chip">{[form.supplierCode, form.supplierName].filter(Boolean).join(" · ")}</span>
//             )}
//             {form.city && <span className="st-route-chip">{form.city}</span>}
//           </div>
//           <div className="st-hero-metrics">
//             <Button type="button" variant="primary" className={`st-hero-search-btn${findMode ? " is-active" : ""}`} onClick={() => reset(true)}>
//               <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
//             </Button>
//             <div className="grpo-hero-doc-group">
//               <Input
//                 id="gret-doc-no" aria-label="DocNum" className="grpo-hero-doc-input" value={searchNumber} readOnly={!findMode}
//                 placeholder={findMode ? "Enter DocNum" : "DocNum"} onChange={(e) => setSearchNumber(e.target.value)}
//                 onKeyDown={(e) => { if (e.key === "Enter" && findMode) { e.preventDefault(); openFind(); } }}
//               />
//               <Button type="button" variant="primary" className="st-hero-search-btn" disabled={!findMode} onClick={openFind}>
//                 <Icon name="search" size={13} /> Find <kbd className="st-kbd">F3</kbd>
//               </Button>
//             </div>
//           </div>
//         </div>

//         <div ref={splitRef} className="st-main-split" style={{ height: splitHeight, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
//           <section className="st-card st-items-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="grid" size={17} /></span>
//                 <div><h3>Goods return items</h3></div>
//               </div>
//               <div className="st-card-badges">
//                 <span className="st-metric-pill"><span>Lines</span><strong>{rows.length}</strong></span>
//                 <span className="st-metric-pill"><span>Total Qty</span><strong>{totalQuantity}</strong></span>
//                 <span className="st-metric-pill is-accent"><span>Total</span><strong>{formatCurrency(total)}</strong></span>
//               </div>
//             </div>

//             <div className="st-item-toolbar">
//               <label className="form-field st-field st-inline-field">
//                 <span>Choose From</span>
//                 <Select value={chooseFrom} disabled={findMode} onChange={(e) => setChooseFrom(e.target.value)}>
//                   <option value="Item">Item</option>
//                   <option value="BarCode">BarCode</option>
//                 </Select>
//               </label>
//               <div className="form-field st-field st-inline-field st-autocomplete">
//                 <label htmlFor="gret-item-search">Find Item <kbd className="st-kbd">F6</kbd></label>
//                 <div className="st-input-wrap">
//                   <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//                   <Input
//                     id="gret-item-search" value={itemQuery} disabled={findMode} autoComplete="off" placeholder="Search item code or name"
//                     onChange={(e) => { setItemQuery(e.target.value); setOpenList("item"); setActive(0); }}
//                     onFocus={() => { setOpenList("item"); setActive(0); }}
//                     onBlur={() => setOpenList(null)}
//                     onKeyDown={(e) => {
//                       if (e.key === "Enter" && !itemOpen) {
//                         e.preventDefault();
//                         void searchAndAdd();
//                         return;
//                       }
//                       handleDropdownKeyNavigation(e, {
//                         isOpen: itemOpen, items: itemMatches, activeIndex: active, setActiveIndex: setActive,
//                         onSelect: addItem, onClose: () => setOpenList(null), onOpen: () => setOpenList("item"),
//                       });
//                     }}
//                   />
//                   {itemLoading && <span className="st-input-status">Searching...</span>}
//                 </div>
//                 {itemOpen && (
//                   <div className="st-dropdown st-dropdown-wide" role="listbox">
//                     {itemMatches.map((p, i) => (
//                       <button
//                         key={p.code} type="button" role="option" aria-selected={i === active}
//                         className={`st-dropdown-option${i === active ? " is-active" : ""}`}
//                         onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => addItem(p)}
//                       >
//                         <span className="st-dropdown-code">{p.code}</span>
//                         <span className="st-dropdown-name">{p.desc}</span>
//                         <Icon name="plus" size={14} />
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>

//             <div className="st-table-wrap" style={{ flex: "1 1 0", minHeight: 0, maxHeight: "none", overflow: "auto" }}>
//               <table className="data-table st-table grpo-items-table" style={{ width: "100%", minWidth: 900 }}>
//                 <thead>
//                   <tr>
//                     <th className="grpo-col-delete">Delete</th>
//                     <th className="grpo-col-line">LineId</th>
//                     <th className="grpo-col-whs">WhsCode</th>
//                     <th className="grpo-col-code">Product</th>
//                     <th className="grpo-col-desc">Description</th>
//                     <th className="grpo-col-whs-stock">InStock</th>
//                     <th className="grpo-col-cost">Price</th>
//                     <th className="grpo-col-qty">Quantity</th>
//                     <th className="grpo-col-branch-stock">Branch Stock</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rows.length === 0 && (
//                     <tr>
//                       <td colSpan={9} className="st-empty-cell">
//                         <div className="st-empty-inner">
//                           <span className="st-empty-icon"><Icon name="package" size={18} /></span>
//                           <span>Search items above or use Copy From GRPO.</span>
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                   {rows.map((row) => (
//                     <tr key={row.lineId}>
//                       <td className="grpo-col-delete">
//                         <button
//                           type="button" tabIndex={-1} className="st-remove-btn" disabled={findMode} aria-label={`Delete ${row.itemName}`}
//                           onClick={() => setRows((c) => c.filter((r) => r.lineId !== row.lineId).map((r, i) => ({ ...r, lineId: i + 1 })))}
//                         >×</button>
//                       </td>
//                       <td className="grpo-col-line"><span className="st-line-badge">{row.lineId}</span></td>
//                       <td className="grpo-col-whs">
//                         <Select className="st-grid-select" value={row.warehouse} disabled={findMode}
//                           onChange={(e) => updateRow(row.lineId, { warehouse: e.target.value })}>
//                           {[...new Set([row.warehouse, ...warehouses])].map((w) => <option key={w} value={w}>{w}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-col-code"><span className="st-code-pill">{row.itemCode}</span></td>
//                       <td className="grpo-col-desc" title={row.itemName}>{row.itemName}</td>
//                       <td className="grpo-col-whs-stock"><span className="st-stock-pill">{(row.warehouseStock ?? 0).toFixed(2)}</span></td>
//                       <td className="grpo-col-cost">
//                         <Input
//                           type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                           aria-label={`Price for ${row.itemName}`} disabled={findMode} value={row.unitCost}
//                           onChange={(e) => updateRow(row.lineId, { unitCost: Math.max(0, num(e.target.value)) })}
//                         />
//                       </td>
//                       <td className="grpo-col-qty">
//                         <Input
//                           type="number" min="0.01" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                           aria-label={`Quantity for ${row.itemName}`} disabled={findMode} value={row.quantity}
//                           onChange={(e) => updateRow(row.lineId, { quantity: Math.max(0, num(e.target.value)) })}
//                         />
//                       </td>
//                       <td className="grpo-col-branch-stock"><span className="st-stock-pill">{(row.branchStock ?? 0).toFixed(2)}</span></td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           </section>

//           <section className="st-card st-details-card" style={{ minHeight: 0, overflowY: "auto" }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="package" size={17} /></span>
//                 <div><h3>Goods return details</h3></div>
//               </div>
//             </div>
//             <div className="stock-transfer-fields">
//               <SupplierSearch
//                 supplierCode={form.supplierCode}
//                 supplierName={form.supplierName}
//                 phone={form.phone}
//                 disabled={findMode}
//                 onType={typeSupplier}
//                 onSelect={selectSupplier}
//               />
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-action-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn ds-remarks-btn" onClick={() => setPopup("supplier")}>
//                     <Icon name="users" size={14} /><span>Supplier details</span><kbd className="st-kbd">F8</kbd>
//                   </Button>
//                   <Button type="button" variant="primary" className="st-serial-btn st-panel-primary-btn ds-serial-btn" disabled={findMode} onClick={createSerial}>
//                     <Icon name="grid" size={14} /><span>Serial</span><kbd className="st-kbd">F7</kbd>
//                   </Button>
//                 </div>
//               </div>
//               {field("GRN No", "grnNumber")}
//               <label className="form-field st-field">
//                 <span>Register Mode</span>
//                 <Input value="GoodsReturn" readOnly tabIndex={-1} />
//               </label>
//               {field("Received Date", "receivedDate", "date")}
//               {field("Supplier Invoice Date", "supplierInvoiceDate", "date")}
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="secondary" className="st-panel-primary-btn" disabled={findMode} onClick={copyFromGRPO}>Copy From GRPO</Button>
//                 </div>
//               </div>
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn" onClick={() => setPopup("summary")}>
//                     <Icon name="receipt" size={14} /><span>Tax &amp; Summary</span>
//                   </Button>
//                   <Button type="button" variant="primary" className={`st-transport-trigger st-panel-primary-btn${files.length ? " has-values" : ""}`} onClick={() => setPopup("attachments")}>
//                     <Icon name="clipboard" size={14} /><span>Attachments{files.length ? ` (${files.length})` : ""}</span>
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </section>
//         </div>

//         <div className="modal-actions st-modal-actions">
//           <Button type="button" variant="secondary" onClick={() => (findMode ? reset() : onCancel())}>Cancel <kbd className="st-kbd">F4</kbd></Button>
//           <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//           <Button type="submit" disabled={saving}>
//             <Icon name="check" size={16} /> {saving ? "Saving..." : findMode ? "Find" : "Add Goods Return"}{" "}
//             <kbd className="st-kbd">{findMode ? "F3" : "F5"}</kbd>
//           </Button>
//         </div>
//       </FormTabs>

//       {popup === "supplier" && (
//         <Modal title="Supplier Details" subtitle="Address, GST, Mobile No and Ship From" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Mobile No", "phone")}
//             {field("GST No", "gstNumber")}
//             {field("Street", "street")}
//             {field("Block", "block")}
//             {field("City", "city")}
//             {field("ZipCode", "zipCode")}
//             <label className="form-field st-field st-field-full">
//               <span>Ship From</span>
//               <Select value={form.shipFrom} disabled={findMode || detailsLoading} onChange={(e) => void changeShipFrom(e.target.value)}>
//                 <option value="">
//                   {detailsLoading ? "Loading Ship From..." : shipFromOptions.length ? "Select Ship From" : "No Ship From address"}
//                 </option>
//                 {[...new Set([form.shipFrom, ...shipFromOptions])].filter(Boolean).map((a) => <option key={a} value={a}>{a}</option>)}
//               </Select>
//             </label>
//           </div>
//         </Modal>
//       )}

//       {popup === "summary" && (
//         <Modal title="Vendor Ref, Remarks & Tax Details" subtitle="Freight, discount, rounding and totals" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Vendor Ref.No", "vendorReference")}
//             {field("Serial No", "serialNumber")}
//             {readOnlyField("Total Before Discount", formatCurrency(subtotal))}
//             <div className="form-field st-field">
//               <label htmlFor="gret-freight">Freight</label>
//               <div className="grpo-freight-wrap">
//                 <Button type="button" variant="primary" className="grpo-freight-more" aria-label="Freight details" disabled={findMode}
//                   onClick={() => setFreightDraft(freightRows.length ? freightRows : [newFreight()])}>...</Button>
//                 <Input id="gret-freight" type="number" min="0" step="0.01" className="grpo-num-readonly" value={form.freight} disabled={findMode} onChange={(e) => set("freight", e.target.value)} />
//               </div>
//             </div>
//             {field("Discount %", "discountPercent", "number")}
//             {readOnlyField("Discount Amount", formatCurrency(discountAmount))}
//             {field("Rounding", "rounding", "number")}
//             {readOnlyField("Tax", formatCurrency(tax))}
//             <label className="form-field st-field">
//               <span>Indicator</span>
//               <Select value={form.indicator} disabled={findMode} onChange={(e) => set("indicator", e.target.value)}>
//                 <option>Default</option><option>Information</option><option>Warning</option>
//               </Select>
//             </label>
//             {field("Remarks", "remarks", "text", true)}
//             <label className="form-field st-field st-field-full">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly className="grpo-num-readonly grpo-total-highlight" />
//             </label>
//           </div>
//         </Modal>
//       )}

//       {freightDraft && (
//         <Modal
//           title="Freight" subtitle="Add freight charges, tax codes, and amounts" nested
//           className="st-transport-dialog grpo-freight-dialog" onClose={() => setFreightDraft(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft([...freightDraft, newFreight()])}><Icon name="plus" size={13} /> Add Row</Button>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft(null)}>CANCEL</Button>
//             <Button type="button" onClick={() => {
//               setFreightRows(freightDraft);
//               set("freight", String(round(freightDraft.reduce((s, r) => s + num(r.netAmount), 0))));
//               setFreightDraft(null);
//             }}><Icon name="check" size={15} /> ADD</Button>
//           </>}
//         >
//           <div className="st-serial-table-box">
//             <table className="st-serial-table grpo-freight-table">
//               <thead><tr><th>Delete</th><th>FreightName</th><th>Remarks</th><th>NetAmount</th><th>TaxCode</th><th>TaxAmount</th></tr></thead>
//               <tbody>
//                 {freightDraft.map((row) => {
//                   const edit = (patch: Partial<FreightRow>) => setFreightDraft(freightDraft.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
//                   return (
//                     <tr key={row.id}>
//                       <td><button type="button" className="st-remove-btn" aria-label="Delete freight row" onClick={() => setFreightDraft(freightDraft.filter((r) => r.id !== row.id))}>×</button></td>
//                       <td><Input className="st-grid-text-input" value={row.freightName} onChange={(e) => edit({ freightName: e.target.value })} /></td>
//                       <td><Input className="st-grid-text-input" value={row.remarks} onChange={(e) => edit({ remarks: e.target.value })} /></td>
//                       <td><Input type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input" value={row.netAmount} onChange={(e) => edit({ netAmount: e.target.value })} /></td>
//                       <td>
//                         <Select className="st-grid-select" value={row.taxCode} onChange={(e) => edit({ taxCode: e.target.value })}>
//                           {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-freight-tax-amt">{((num(row.netAmount) * codeRate(row.taxCode)) / 100).toFixed(2)}</td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "attachments" && (
//         <Modal title="Attachments" subtitle="Browse or remove supporting documents" onClose={() => setPopup(null)}>
//           <Input type="file" multiple disabled={findMode} onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
//           <div className="st-serial-table-box" style={{ minHeight: 180 }}>
//             <table className="st-serial-table">
//               <thead><tr><th>File Name</th><th>Type</th><th>Delete</th></tr></thead>
//               <tbody>
//                 {files.length === 0 && <tr><td colSpan={3} className="st-serial-empty">No attachments added yet.</td></tr>}
//                 {files.map((file, i) => (
//                   <tr key={`${file.name}-${i}`}>
//                     <td>{file.name}</td>
//                     <td>{file.name.split(".").pop()?.toUpperCase()}</td>
//                     <td><button type="button" className="st-remove-btn" aria-label={`Delete ${file.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "find" && (
//         <Modal
//           title="Find Goods Return" subtitle="Select a record and click OK to open it" className="st-find-dialog" onClose={() => setPopup(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setPopup(null)}>Cancel</Button>
//             <Button type="button" disabled={!selectedId} onClick={() => confirmFind()}><Icon name="check" size={15} /> OK</Button>
//           </>}
//         >
//           <Input autoFocus placeholder="Search DocNum, supplier, serial..." value={findQuery}
//             onChange={(e) => { setFindQuery(e.target.value); setSelectedId(""); }}
//             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmFind(selectedId || findResults[0]?.id); } }} />
//           <div className="st-serial-table-box">
//             <table className="st-serial-table st-find-table">
//               <thead><tr><th>Select</th><th>Doc No</th><th>Date</th><th>Supplier</th><th>Serial No</th><th>Total</th></tr></thead>
//               <tbody>
//                 {findResults.length === 0 && <tr><td colSpan={6} className="st-serial-empty">No matching goods returns found.</td></tr>}
//                 {findResults.map((r) => (
//                   <tr key={r.id} className={selectedId === r.id ? "is-selected" : undefined} onClick={() => setSelectedId(r.id)} onDoubleClick={() => confirmFind(r.id)}>
//                     <td><input type="radio" className="st-serial-checkbox" checked={selectedId === r.id} onChange={() => setSelectedId(r.id)} /></td>
//                     <td><strong>{r.id}</strong></td>
//                     <td>{r.date}</td>
//                     <td>{r.party}</td>
//                     <td>{r.goodsReturn?.serialNumber || "-"}</td>
//                     <td>{formatCurrency(r.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}
//     </form>
//   );
// }
// "use client";

// import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
// import { Button } from "@/components/ui/button";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { handleDropdownKeyNavigation, useTransactionShortcuts } from "@/hooks/use-transaction-shortcuts";
// import {
//   fillGRPOAPShipFrom,
//   fillGRPOShipFromList,
//   fillGRPOShiptoAddress,
//   fillGRPOTaxCodes,
//   fillGRPOWarehouses,
//   searchGRPOCustomer,
//   type GRPOCustomerSearchItem,
//   type GRPOShipToAddress,
// } from "@/services/grpo";
// import { formatCurrency } from "@/services/orders";
// import {
//   fillGoodsReceiptItemDetails,
//   getGoodsReceiptSeries,
//   searchGoodsReceiptItem,
//   type GetGoodsReceiptSeriesDetailItem,
//   type GetGoodsReceiptSeriesItem,
//   type GoodsReceiptItem,
// } from "@/services/goods-receipt";
// import { GetSeries1 } from "@/services/stock-supplier";
// import type { BusinessTransaction, CreateBusinessTransactionInput, GoodsReturnDetails, GRPORow } from "@/types/pos";

// type GoodsReturnFormProps = {
//   currentDate: string;
//   existingReturns: BusinessTransaction[];
//   goodsReceipts: BusinessTransaction[];
//   onCancel: () => void;
//   onFindReturn: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const USER_ID = "1"; // Replace with the logged-in user's ID.

// type FreightRow = { id: string; freightName: string; remarks: string; netAmount: string; taxCode: string };
// const newFreight = (): FreightRow => ({ id: `freight-${Date.now()}-${Math.random()}`, freightName: "", remarks: "", netAmount: "0.00", taxCode: "SG+CG@0" });

// const num = (value: string | number) => (Number.isFinite(Number(value)) ? Number(value) : 0);
// const round = (value: number) => Math.round(value * 100) / 100;
// const codeRate = (code: string) => Number(code.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
// const lineTotal = (row: GRPORow) => round(num(row.quantity) * num(row.unitCost));
// // The table has no discount or tax columns, so rows must not carry hidden ones.
// const noDiscountOrTax = { taxCode: "", taxPercent: 0, cashDiscount: 0, discount1: 0, discount2: 0, discount3: 0, discount4: 0 };

// function Modal({ title, subtitle, onClose, footer, className = "st-transport-dialog", nested, children }: {
//   title: string; subtitle: string; onClose: () => void; footer?: ReactNode; className?: string; nested?: boolean; children: ReactNode;
// }) {
//   return (
//     <div
//       className={`st-serial-backdrop${nested ? " grpo-nested-backdrop" : ""}`}
//       role="dialog" aria-modal="true" aria-label={title}
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div className={`st-serial-dialog ${className}`}>
//         <div className="st-serial-header">
//           <div className="st-serial-title-group">
//             <div className="st-serial-icon"><Icon name="receipt" size={18} /></div>
//             <div><h4>{title}</h4><p>{subtitle}</p></div>
//           </div>
//           <div className="st-serial-header-right">
//             <button type="button" className="st-serial-close" aria-label={`Close ${title}`} onClick={onClose}>
//               <Icon name="close" size={16} />
//             </button>
//           </div>
//         </div>
//         <div className="st-transport-dialog-body">{children}</div>
//         <div className="st-serial-footer">
//           <div className="st-serial-actions">
//             {footer ?? <Button type="button" onClick={onClose}><Icon name="check" size={15} /> DONE</Button>}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// type SearchType = "code" | "name" | "phone";

// type SupplierSearchProps = {
//   supplierCode: string;
//   supplierName: string;
//   phone: string;
//   disabled?: boolean;
//   onType: (type: SearchType, value: string) => void;
//   onSelect: (item: GRPOCustomerSearchItem) => void;
// };

// function SupplierSearch({ supplierCode, supplierName, phone, disabled, onType, onSelect }: SupplierSearchProps) {
//   const { notify } = useToast();
//   // The field being typed in. null means don't search (e.g. just after selecting).
//   const [typing, setTyping] = useState<SearchType | null>(null);
//   const [results, setResults] = useState<GRPOCustomerSearchItem[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [activeIndex, setActiveIndex] = useState(0);
//   const values = { code: supplierCode, name: supplierName, phone };

//   useEffect(() => {
//     setResults([]);
//     setActiveIndex(0);
//     const custCode = supplierCode.trim();
//     const custName = supplierName.trim();
//     const mobileNo = phone.trim();
//     const searchText = typing === "code" ? custCode : typing === "name" ? custName : typing === "phone" ? mobileNo : "";
//     if (!typing || searchText.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setLoading(true);
//         const list = await searchGRPOCustomer(
//           // A mobile search must not be narrowed by the supplier already on screen.
//           typing === "phone"
//             ? { searchType: typing, searchText, mobileNo }
//             : { searchType: typing, searchText, custCode, custName, mobileNo },
//           controller.signal,
//         );
//         if (controller.signal.aborted) return;
//         // A full mobile number that belongs to one supplier fills the details without clicking.
//         const lastTen = (value: string) => value.replace(/\D/g, "").slice(-10);
//         const exact = list.filter((item) => item.custId && lastTen(item.phoneNo) === lastTen(mobileNo));
//         if (typing === "phone" && lastTen(mobileNo).length === 10 && new Set(exact.map((item) => item.custId)).size === 1) {
//           setTyping(null);
//           onSelect(exact[0]);
//           return;
//         }
//         setResults(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search suppliers.", "error");
//       } finally {
//         if (!controller.signal.aborted) setLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setLoading(false);
//     };
//     // onSelect is left out on purpose: it changes on every render and would restart the search.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [typing, supplierCode, supplierName, phone, notify]);

//   // One row per supplier; the mobile list also needs a number on each row.
//   const seen = new Set<string>();
//   const matches = results.filter((item) => {
//     if (typing === "phone" ? !item.phoneNo : !item.custId && !item.custName) return false;
//     const key = `${item.custId}|${item.custName}${typing === "phone" ? `|${item.phoneNo}` : ""}`.toLowerCase();
//     if (seen.has(key)) return false;
//     seen.add(key);
//     return true;
//   });

//   function select(item: GRPOCustomerSearchItem) {
//     setTyping(null);
//     setLoading(false);
//     onSelect(item);
//   }

//   function renderField(type: SearchType, label: string) {
//     const open = typing === type && matches.length > 0;
//     return (
//       <div className={`form-field st-field st-autocomplete${type === "phone" ? " st-field-full" : ""}`}>
//         <label htmlFor={`gret-supplier-${type}`}>{label}</label>
//         <div className={`st-input-wrap${loading && typing === type ? " has-status" : ""}`}>
//           <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//           <Input
//             id={`gret-supplier-${type}`}
//             value={values[type]}
//             disabled={disabled}
//             autoComplete="off"
//             placeholder={type === "phone" ? "Search mobile number" : label}
//             maxLength={type === "phone" ? 30 : 100}
//             onChange={(e) => { setTyping(type); onType(type, e.target.value); }}
//             onBlur={() => setTyping(null)}
//             onKeyDown={(e) => handleDropdownKeyNavigation(e, {
//               isOpen: open, items: matches, activeIndex, setActiveIndex,
//               onSelect: select, onClose: () => setTyping(null), onOpen: () => setTyping(type),
//             })}
//           />
//           {loading && typing === type && <span className="st-input-status">Searching...</span>}
//         </div>
//         {open && (
//           <div className={`st-dropdown${type === "code" ? "" : " st-dropdown-right"}`} role="listbox" aria-label={`${label} suggestions`}>
//             <div className="st-dropdown-header" aria-hidden="true">
//               <span>{type === "phone" ? "Matching mobile numbers" : "Matching suppliers"}</span>
//               <span className="st-dropdown-count">{matches.length}</span>
//             </div>
//             {matches.map((item, index) => (
//               <button
//                 key={`${item.custId}-${index}`} type="button" role="option" aria-selected={index === activeIndex}
//                 className={`st-dropdown-option${index === activeIndex ? " is-active" : ""}`}
//                 onMouseEnter={() => setActiveIndex(index)}
//                 onMouseDown={(e) => e.preventDefault()}
//                 onClick={() => select(item)}
//               >
//                 <span className="st-dropdown-code">{type === "phone" ? item.phoneNo : item.custId}</span>
//                 <span className="st-dropdown-name">{item.custName}</span>
//                 <Icon name="chevron-right" size={14} />
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     );
//   }

//   return (
//     <>
//       {renderField("code", "Supplier code")}
//       {renderField("name", "Name")}
//       {renderField("phone", "Mobile No")}
//     </>
//   );
// }

// type SerialItem = GetGoodsReceiptSeriesItem;
// type Allocations = Record<string, GetGoodsReceiptSeriesDetailItem[]>;
// const serialKey = (item: SerialItem) => `${item.RowNo}|${item.ItemCode}|${item.WhsCode}`;

// function SerialDialog({ items, allocations, onUpdate, onClose }: {
//   items: SerialItem[];
//   allocations: Allocations;
//   onUpdate: (key: string, serials: GetGoodsReceiptSeriesDetailItem[]) => void;
//   onClose: () => void;
// }) {
//   const { notify } = useToast();
//   const [item, setItem] = useState<SerialItem>(items[0]);
//   const [serials, setSerials] = useState<GetGoodsReceiptSeriesDetailItem[]>([]);
//   const [picked, setPicked] = useState<string[]>([]);
//   const [requiredQuantity, setRequiredQuantity] = useState(String(items[0].Quantity || "0"));
//   const [find, setFind] = useState("");
//   const [search, setSearch] = useState("");
//   const [loading, setLoading] = useState(false);

//   // Second call, the same one Stock Transfer uses: serial numbers in stock for this item and warehouse.
//   useEffect(() => {
//     let cancelled = false;
//     setSerials([]);
//     setPicked((allocations[serialKey(item)] ?? []).map((s) => s.DistNumber));
//     setRequiredQuantity(String(item.Quantity || "0"));
//     setLoading(true);
//     // DocEntry "0" makes the API list available stock instead of a base document.
//     GetSeries1(item.ItemCode, String(item.LineNo), item.WhsCode, String(item.BinEntry ?? "0"), "", "0", "67")
//       .then((result) => {
//         if (cancelled) return;
//         if (!result?.status) notify(result?.message || "No serial details found.", "error");
//         else {
//           setSerials(result.data ?? []);
//           if (!result.data?.length) notify("No serial numbers found.", "error");
//         }
//       })
//       .catch(() => {
//         if (!cancelled) notify("Unable to load serial details.", "error");
//       })
//       .finally(() => {
//         if (!cancelled) setLoading(false);
//       });
//     return () => { cancelled = true; };
//     // Reload only when another item is selected.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [item]);

//   const itemRows = items.filter((row) =>
//     `${row.ItemCode} ${row.ItemName} ${row.WhsCode}`.toLowerCase().includes(find.trim().toLowerCase()));
//   const visible = serials.filter((s) =>
//     `${s.DistNumber} ${s.SysNumber}`.toLowerCase().includes(search.trim().toLowerCase()));
//   const allocated = serials.filter((s) => picked.includes(s.DistNumber)).reduce((sum, s) => sum + num(s.Quantity), 0);
//   const balance = round(num(requiredQuantity) - allocated);
//   const allTicked = visible.length > 0 && visible.every((s) => picked.includes(s.DistNumber));
//   const toggle = (id: string) => setPicked((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

//   function toggleAll(checked: boolean) {
//     const ids = visible.map((s) => s.DistNumber);
//     setPicked((c) => (checked ? [...new Set([...c, ...ids])] : c.filter((id) => !ids.includes(id))));
//   }

//   function update() {
//     if (picked.length && balance !== 0) return notify("Please allocate exactly the required quantity.", "warning");
//     onUpdate(serialKey(item), serials.filter((s) => picked.includes(s.DistNumber)));
//     notify(`${item.ItemCode}: ${picked.length} serial number(s) updated.`);
//   }

//   return (
//     <div
//       className="st-serial-backdrop" role="dialog" aria-modal="true" aria-label="Serial No Allocation"
//       onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
//     >
//       <div className="st-serial-dialog">
//         <div className="st-serial-header">
//           <div className="st-serial-title-group">
//             <div className="st-serial-icon"><Icon name="grid" size={19} /></div>
//             <div><h4>Serial No Allocation</h4><p>Select an item row and tick the serial numbers to return</p></div>
//           </div>
//           <div className="st-serial-header-right">
//             <span className="st-serial-active-pill">{item.ItemCode} · {item.WhsCode}</span>
//             <button type="button" className="st-serial-close" aria-label="Close serial allocation" onClick={onClose}>
//               <Icon name="close" size={17} />
//             </button>
//           </div>
//         </div>

//         <div className="st-serial-body">
//           <div className="st-serial-pane">
//             <div className="st-serial-pane-head">
//               <div className="st-serial-pane-title"><span>Items</span><span className="st-dropdown-count">{itemRows.length}</span></div>
//               <div className="st-input-wrap st-serial-find-wrap">
//                 <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//                 <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find item code, name or warehouse..." />
//               </div>
//             </div>
//             <div className="st-serial-table-box">
//               <table className="st-serial-table st-serial-table-items">
//                 <thead><tr><th>Item Code</th><th>Item Name</th><th>Warehouse</th><th>Quantity</th><th>Status</th></tr></thead>
//                 <tbody>
//                   {itemRows.map((row) => {
//                     const stored = allocations[serialKey(row)]?.length;
//                     return (
//                       <tr key={serialKey(row)} className={serialKey(row) === serialKey(item) ? "is-selected" : undefined} onClick={() => setItem(row)}>
//                         <td>{row.ItemCode}</td>
//                         <td title={row.ItemName}>{row.ItemName}</td>
//                         <td>{row.WhsCode}</td>
//                         <td>{num(row.Quantity).toFixed(2)}</td>
//                         <td><span className={`st-serial-status-pill${stored ? " is-done" : ""}`}>{stored ? `Updated (${stored})` : "Pending"}</span></td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           <div className="st-serial-filterbar">
//             <div className="st-input-wrap">
//               <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//               <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Serial No" />
//             </div>
//             <label htmlFor="gret-serial-qty" className="st-serial-req-label">Required Quantity</label>
//             <Input id="gret-serial-qty" type="number" min="0" className="st-serial-req-input" value={requiredQuantity} onChange={(e) => setRequiredQuantity(e.target.value)} />
//           </div>

//           <div className="st-serial-pane">
//             <div className="st-serial-pane-head">
//               <div className="st-serial-pane-title"><span>Available Serial Numbers</span><span className="st-dropdown-count">{visible.length}</span></div>
//               <div className="st-serial-pane-actions">
//                 <button type="button" className="st-serial-clear-btn" disabled={!picked.length} onClick={() => setPicked([])}>
//                   <Icon name="close" size={12} /> Unselect All
//                 </button>
//               </div>
//             </div>
//             <div className="st-serial-table-box">
//               <table className="st-serial-table st-serial-table-numbers">
//                 <thead>
//                   <tr>
//                     <th><input type="checkbox" className="st-serial-checkbox" aria-label="Select all serial numbers" disabled={!visible.length} checked={allTicked} onChange={(e) => toggleAll(e.target.checked)} /></th>
//                     <th>Serial No</th><th>Quantity</th><th>Warehouse</th><th>Aging Days</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {(loading || !visible.length) && (
//                     <tr><td colSpan={5} className="st-serial-empty">{loading ? "Loading serial numbers..." : "No serial numbers found."}</td></tr>
//                   )}
//                   {visible.map((s) => {
//                     const checked = picked.includes(s.DistNumber);
//                     const days = s.InDate ? Math.max(0, Math.floor((Date.now() - new Date(s.InDate).getTime()) / 86_400_000)) : "";
//                     return (
//                       <tr key={`${s.SysNumber}-${s.DistNumber}`} className={checked ? "is-selected" : undefined} onClick={() => toggle(s.DistNumber)}>
//                         <td><input type="checkbox" className="st-serial-checkbox" aria-label={`Select serial ${s.DistNumber}`} checked={checked} onClick={(e) => e.stopPropagation()} onChange={() => toggle(s.DistNumber)} /></td>
//                         <td>{s.DistNumber}</td>
//                         <td>{num(s.Quantity).toFixed(2)}</td>
//                         <td>{s.WhsCode}</td>
//                         <td>{days}</td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         </div>

//         <div className="st-serial-footer">
//           <div className="st-serial-kpis">
//             <div className="st-serial-kpi"><span>Selected</span><strong>{picked.length}</strong></div>
//             <div className="st-serial-kpi is-allocated"><span>Allocated</span><strong>{allocated.toFixed(2)}</strong></div>
//             <div className={`st-serial-kpi ${balance > 0 ? "is-pending" : "is-balanced"}`}><span>Balance</span><strong>{balance.toFixed(2)}</strong></div>
//           </div>
//           <div className="st-serial-actions">
//             <Button type="button" variant="secondary" onClick={onClose}>CLOSE</Button>
//             <Button type="button" disabled={loading} onClick={update}><Icon name="check" size={15} /> UPDATE</Button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export function GoodsReturnForm({ currentDate, existingReturns, goodsReceipts, onCancel, onFindReturn, onSave }: GoodsReturnFormProps) {
//   const { notify } = useToast();
//   const initial = {
//     supplierCode: "", supplierName: "", phone: "", street: "", block: "", city: "", zipCode: "", gstNumber: "",
//     shipFrom: "", grnNumber: "", serialNumber: "", receivedDate: currentDate, supplierInvoiceDate: currentDate,
//     vendorReference: "", indicator: "Default", freight: "0", discountPercent: "0", rounding: "0", remarks: "",
//   };
//   const [form, setForm] = useState(initial);
//   const set = (key: keyof typeof initial, value: string) => setForm((f) => ({ ...f, [key]: value }));

//   const [findMode, setFindMode] = useState(false);
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemQuery, setItemQuery] = useState("");
//   const [openList, setOpenList] = useState<"item" | null>(null);
//   const [active, setActive] = useState(0);
//   const [popup, setPopup] = useState<"supplier" | "summary" | "attachments" | "find" | null>(null);
//   const [freightRows, setFreightRows] = useState<FreightRow[]>([]);
//   const [freightDraft, setFreightDraft] = useState<FreightRow[] | null>(null);
//   const [files, setFiles] = useState<File[]>([]);
//   const [searchNumber, setSearchNumber] = useState("");
//   const [findQuery, setFindQuery] = useState("");
//   const [selectedId, setSelectedId] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [itemMatches, setItemMatches] = useState<GoodsReceiptItem[]>([]);
//   const [itemLoading, setItemLoading] = useState(false);
//   const [serialItems, setSerialItems] = useState<SerialItem[] | null>(null);
//   const [serialLoading, setSerialLoading] = useState(false);
//   const [allocations, setAllocations] = useState<Allocations>({});
//   // Ignores item details that arrive after the form has been reset.
//   const formVersion = useRef(0);
//   const [taxCodes, setTaxCodes] = useState(["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]);
//   const [warehouses, setWarehouses] = useState(["Main", "Branch", "Supplier warehouse"]);

//   const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
//   const [detailsLoading, setDetailsLoading] = useState(false);
//   // Ignores replies for a supplier that has since been changed.
//   const detailsRequest = useRef(0);

//   // Size the two panels to exactly the space left on screen, so the page doesn't scroll.
//   const splitRef = useRef<HTMLDivElement>(null);
//   const [splitHeight, setSplitHeight] = useState<number>();

//   useEffect(() => {
//     function fit() {
//       const split = splitRef.current;
//       const formElement = split?.closest("form");
//       if (!split || !formElement) return;
//       const box = split.getBoundingClientRect();
//       // Footer inside the form, plus the bottom spacing of everything around it.
//       let below = formElement.getBoundingClientRect().bottom - box.bottom;
//       for (let el = formElement.parentElement; el; el = el.parentElement) {
//         const css = getComputedStyle(el);
//         below += parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) + parseFloat(css.marginBottom);
//       }
//       setSplitHeight(Math.max(360, Math.floor(window.innerHeight - box.top - window.scrollY - below)));
//     }
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);

//   useEffect(() => {
//     let cancelled = false;
//     void Promise.allSettled([fillGRPOTaxCodes(1), fillGRPOWarehouses("GRPO", 1)]).then(([tax, whs]) => {
//       if (cancelled) return;
//       if (tax.status === "fulfilled" && tax.value.length) setTaxCodes(tax.value);
//       if (whs.status === "fulfilled" && whs.value.length) setWarehouses(whs.value);
//     });
//     return () => { cancelled = true; };
//   }, []);

//   const totalQuantity = round(rows.reduce((sum, row) => sum + num(row.quantity), 0));
//   const subtotal = round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
//   const discountAmount = round((subtotal * num(form.discountPercent)) / 100);
//   const freightTax = freightRows.reduce((sum, r) => sum + (num(r.netAmount) * codeRate(r.taxCode)) / 100, 0);
//   const tax = round(freightTax);
//   const total = round(subtotal - discountAmount + num(form.freight) + num(form.rounding) + tax);

//   const searchType = chooseFrom === "BarCode" ? "Barcode" : "Item";

//   useEffect(() => {
//     setItemMatches([]);
//     setActive(0);
//     const text = itemQuery.trim();
//     if (openList !== "item" || text.length < 2) return;

//     const controller = new AbortController();
//     const timer = setTimeout(async () => {
//       try {
//         setItemLoading(true);
//         const list = await searchGoodsReceiptItem(text, searchType, controller.signal);
//         if (!controller.signal.aborted) setItemMatches(list);
//       } catch (error) {
//         if (controller.signal.aborted) return;
//         notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//       } finally {
//         if (!controller.signal.aborted) setItemLoading(false);
//       }
//     }, 300);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//       setItemLoading(false);
//     };
//   }, [itemQuery, searchType, openList, notify]);

//   // Chosen serials no longer apply once a line's item, warehouse or quantity changes.
//   const lineSignature = rows.map((r) => `${r.lineId}:${r.itemCode}:${r.warehouse}:${r.quantity}`).join("|");
//   useEffect(() => setAllocations({}), [lineSignature]);

//   const findResults = existingReturns.filter((r) =>
//     [r.id, r.party, r.reference, r.goodsReturn?.serialNumber ?? ""].some((v) =>
//       v.toLowerCase().includes((findQuery || searchNumber).trim().toLowerCase())));

//   const clearedDetails = { street: "", block: "", city: "", zipCode: "", gstNumber: "", shipFrom: "" };

//   function cancelDetails() {
//     detailsRequest.current += 1;
//     setDetailsLoading(false);
//     setShipFromOptions([]);
//   }

//   function typeSupplier(type: "code" | "name" | "phone", value: string) {
//     if (type === "phone") {
//       // Entering a different number removes the previously chosen supplier.
//       if (form.supplierCode && form.supplierName) {
//         cancelDetails();
//         setForm((f) => ({ ...f, ...clearedDetails, supplierCode: "", supplierName: "", phone: value }));
//       } else {
//         set("phone", value);
//       }
//       return;
//     }
//     cancelDetails();
//     setForm((f) => ({
//       ...f,
//       // Retyping a chosen supplier also clears that supplier's mobile number.
//       ...(f.supplierCode && f.supplierName ? { phone: "" } : {}),
//       ...clearedDetails,
//       supplierCode: type === "code" ? value : "",
//       supplierName: type === "name" ? value : "",
//     }));
//   }

//   function applyAddress(detail: GRPOShipToAddress, includeGst: boolean) {
//     setForm((f) => ({
//       ...f,
//       supplierCode: detail.cardCode || f.supplierCode,
//       supplierName: detail.cardName || f.supplierName,
//       phone: detail.county.trim() || f.phone,
//       street: detail.street,
//       block: detail.block,
//       city: detail.city,
//       zipCode: detail.zipCode,
//       gstNumber: includeGst ? detail.gstinNo : "",
//     }));
//   }

//   async function selectSupplier(item: GRPOCustomerSearchItem) {
//     cancelDetails();
//     const request = detailsRequest.current;
//     setForm((f) => ({ ...f, ...clearedDetails, supplierCode: item.custId, supplierName: item.custName, phone: item.phoneNo || f.phone }));
//     setDetailsLoading(true);
//     const [address, shipList] = await Promise.allSettled([
//       fillGRPOShiptoAddress(item.custName, item.custId),
//       fillGRPOShipFromList(1, item.custId),
//     ]);
//     if (request !== detailsRequest.current) return;
//     if (address.status === "fulfilled") {
//       if (address.value[0]) applyAddress(address.value[0], false);
//     } else {
//       notify("Unable to load supplier address details.", "error");
//     }
//     if (shipList.status === "fulfilled") setShipFromOptions(shipList.value);
//     else notify("Unable to load Ship From addresses.", "error");
//     setDetailsLoading(false);
//   }

//   // Same as GRPO: choosing Ship From fills the address and GST number.
//   async function changeShipFrom(shipFrom: string) {
//     setForm((f) => ({ ...f, shipFrom, gstNumber: "" }));
//     const code = form.supplierCode.trim();
//     if (!shipFrom || !code) return;
//     const request = ++detailsRequest.current;
//     setDetailsLoading(true);
//     try {
//       const [detail] = await fillGRPOAPShipFrom(shipFrom, code);
//       if (request !== detailsRequest.current) return;
//       if (detail) applyAddress(detail, true);
//       else notify("Supplier Ship From details not found.", "warning");
//     } catch (error) {
//       if (request !== detailsRequest.current) return;
//       notify(error instanceof Error ? error.message : "Unable to load Ship From details.", "error");
//     } finally {
//       if (request === detailsRequest.current) setDetailsLoading(false);
//     }
//   }

//   async function addItem(item: GoodsReceiptItem) {
//     setItemQuery("");
//     setOpenList(null);
//     const version = formVersion.current;
//     // Assumption: the branch is the first 4 characters of the warehouse code, as in Stock Transfer.
//     const branch = (warehouses[0] ?? "").slice(0, 4);
//     try {
//       const [detail] = await fillGoodsReceiptItemDetails(item.code, USER_ID, branch);
//       if (version !== formVersion.current) return;
//       if (!detail) {
//         notify(`No details found for ${item.code}.`, "warning");
//         return;
//       }
//       const itemCode = detail.Product || item.code;
//       setRows((current) => {
//         if (current.some((r) => r.itemCode === itemCode)) {
//           return current.map((r) => (r.itemCode === itemCode ? { ...r, quantity: round(r.quantity + 1) } : r));
//         }
//         if (current.length >= 50) return current;
//         return [...current, {
//           lineId: current.length + 1, itemCode, itemName: detail.Description || item.desc,
//           quantity: detail.Quantity > 0 ? detail.Quantity : 1, unitCost: detail.Price,
//           ...noDiscountOrTax, warehouse: detail.WhsCode || warehouses[0],
//           branchStock: num(detail.BranchStock), warehouseStock: detail.InStock,
//         }];
//       });
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to load item details.", "error");
//     }
//   }

//   // Enter before the list appears (for example from a barcode scanner) searches straight away.
//   async function searchAndAdd() {
//     const text = itemQuery.trim();
//     if (text.length < 2) return;
//     setOpenList(null);
//     try {
//       const [first] = await searchGoodsReceiptItem(text, searchType);
//       if (first) await addItem(first);
//       else notify("No matching item found.", "warning");
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to search items.", "error");
//     }
//   }

//   function updateRow(lineId: number, patch: Partial<GRPORow>) {
//     setRows((current) => current.map((r) => (r.lineId === lineId ? { ...r, ...patch } : r)));
//   }

//   function copyFromGRPO() {
//     const source = goodsReceipts.find((r) => r.grpo?.rows.length);
//     const grpo = source?.grpo;
//     if (!source || !grpo) {
//       notify("No saved GRPO item rows are available to copy.", "warning");
//       return;
//     }
//     cancelDetails();
//     setRows(grpo.rows.map((r, i) => ({ ...r, ...noDiscountOrTax, lineId: i + 1 })));
//     setForm((f) => ({
//       ...f, supplierName: source.party, supplierCode: grpo.supplierCode, phone: grpo.phone, street: grpo.street,
//       block: grpo.block, city: grpo.city, zipCode: grpo.zipCode, gstNumber: grpo.gstNumber, shipFrom: grpo.shipFrom,
//       grnNumber: grpo.grnNumber, vendorReference: grpo.vendorReference || source.reference,
//     }));
//     notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
//   }

//   // First call (like GetSeries in Stock Transfer): the lines that need serial numbers.
//   async function createSerial() {
//     if (findMode || serialLoading) return;
//     if (!rows.length) return notify("Please add at least one item.", "warning");
//     const version = formVersion.current;
//     setPopup(null);
//     setSerialLoading(true);
//     try {
//       const grid = rows.map((row, index) => ({
//         LineId: index + 1, BaseEntry: 0, ItemCode: row.itemCode,
//         Quantity: Number(row.quantity), WhsCode: row.warehouse, BaseLine: -1,
//       }));
//       const result = await getGoodsReceiptSeries("", form.supplierCode, "", rows[0].warehouse, USER_ID, "", grid);
//       if (version !== formVersion.current) return;
//       if (!result.status) notify(result.message || "Unable to load serial details.", "error");
//       else if (!result.data?.length) notify("No serial item details found.");
//       else setSerialItems(result.data);
//     } catch (error) {
//       notify(error instanceof Error ? error.message : "Unable to load serial details.", "error");
//     } finally {
//       setSerialLoading(false);
//     }
//   }

//   function reset(nextFindMode = false) {
//     cancelDetails();
//     formVersion.current += 1;
//     setSerialItems(null);
//     setAllocations({});
//     setForm(initial);
//     setRows([]);
//     setFreightRows([]);
//     setFreightDraft(null);
//     setFiles([]);
//     setItemQuery("");
//     setSearchNumber("");
//     setPopup(null);
//     setFindMode(nextFindMode);
//     if (nextFindMode) requestAnimationFrame(() => document.getElementById("gret-doc-no")?.focus());
//   }

//   function openFind() {
//     setFindQuery(searchNumber);
//     setSelectedId(findResults[0]?.id ?? "");
//     setPopup("find");
//   }

//   function confirmFind(id = selectedId) {
//     const found = existingReturns.find((r) => r.id === id);
//     if (!found) {
//       notify("Select a goods return from the list.", "warning");
//       return;
//     }
//     setPopup(null);
//     setFindMode(false);
//     onFindReturn(found);
//   }

//   async function submit(event?: FormEvent<HTMLFormElement>) {
//     event?.preventDefault();
//     if (findMode) return openFind();
//     if (saving) return;
//     if (form.supplierName.trim().length < 2) return notify("Enter a supplier name.", "error");
//     if (!rows.length || rows.some((r) => !(r.quantity > 0) || !(r.unitCost >= 0))) {
//       return notify("Add return items and check each quantity and price.", "error");
//     }
//     if (total <= 0 || subtotal > 1_000_000_000) return notify("Enter a valid return amount.", "error");
//     if (num(form.discountPercent) < 0 || num(form.discountPercent) > 100 || num(form.freight) < 0 || Math.abs(num(form.rounding)) > 100_000) {
//       return notify("Check freight, discount, and rounding values.", "error");
//     }

//     const goodsReturn: GoodsReturnDetails = {
//       ...form,
//       registerMode: "GoodsReturn",
//       rows, totalQuantity, totalBeforeDiscount: subtotal, discountAmount, tax, total,
//       freight: num(form.freight),
//       discountPercent: num(form.discountPercent),
//       rounding: num(form.rounding),
//     };
//     // Sent along with the return; the parent has to store or post it.
//     const goodsReturnWithSerials = { ...goodsReturn, serialAllocations: allocations };
//     setSaving(true);
//     try {
//       await onSave({
//         party: form.supplierName.trim(),
//         amount: total,
//         date: form.receivedDate,
//         reference: form.vendorReference.trim() || form.serialNumber.trim() || "Goods Return",
//         details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//         goodsReturn: goodsReturnWithSerials,
//       });
//     } finally {
//       setSaving(false);
//     }
//   }

//   useTransactionShortcuts({
//     hasOpenModal: popup !== null || freightDraft !== null || serialItems !== null,
//     onEscape: () => (serialItems ? setSerialItems(null) : freightDraft ? setFreightDraft(null) : setPopup(null)),
//     onSearch: () => reset(true),
//     onFind: () => (findMode ? openFind() : reset(true)),
//     onCancel: () => (findMode ? reset() : onCancel()),
//     onSave: () => { if (!findMode) void submit(); },
//     onFocusItemSearch: () => document.getElementById("gret-item-search")?.focus(),
//     onSerial: createSerial,
//     onRemarks: () => setPopup("supplier"),
//   });

//   function field(label: string, key: keyof typeof initial, type = "text", full = false) {
//     return (
//       <label className={`form-field st-field${full ? " st-field-full" : ""}`}>
//         <span>{label}</span>
//         <Input type={type} step={type === "number" ? "0.01" : undefined} value={form[key]} disabled={findMode} onChange={(e) => set(key, e.target.value)} />
//       </label>
//     );
//   }

//   function readOnlyField(label: string, value: string) {
//     return (
//       <label className="form-field st-field">
//         <span>{label}</span>
//         <Input value={value} readOnly tabIndex={-1} className="grpo-num-readonly" />
//       </label>
//     );
//   }

//   const itemOpen = openList === "item" && !findMode && itemMatches.length > 0;

//   return (
//     <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
//       <FormTabs>
//         <div className="st-hero-bar">
//           <div className="st-route-summary">
//             <span className="st-route-label">MODE</span>
//             <span className="st-route-chip">Goods Return</span>
//             {(form.supplierCode || form.supplierName) && (
//               <span className="st-supplier-chip">{[form.supplierCode, form.supplierName].filter(Boolean).join(" · ")}</span>
//             )}
//             {form.city && <span className="st-route-chip">{form.city}</span>}
//           </div>
//           <div className="st-hero-metrics">
//             <Button type="button" variant="primary" className={`st-hero-search-btn${findMode ? " is-active" : ""}`} onClick={() => reset(true)}>
//               <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
//             </Button>
//             <div className="grpo-hero-doc-group">
//               <Input
//                 id="gret-doc-no" aria-label="DocNum" className="grpo-hero-doc-input" value={searchNumber} readOnly={!findMode}
//                 placeholder={findMode ? "Enter DocNum" : "DocNum"} onChange={(e) => setSearchNumber(e.target.value)}
//                 onKeyDown={(e) => { if (e.key === "Enter" && findMode) { e.preventDefault(); openFind(); } }}
//               />
//               <Button type="button" variant="primary" className="st-hero-search-btn" disabled={!findMode} onClick={openFind}>
//                 <Icon name="search" size={13} /> Find <kbd className="st-kbd">F3</kbd>
//               </Button>
//             </div>
//           </div>
//         </div>

//         <div ref={splitRef} className="st-main-split" style={{ height: splitHeight, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
//           <section className="st-card st-items-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="grid" size={17} /></span>
//                 <div><h3>Goods return items</h3></div>
//               </div>
//               <div className="st-card-badges">
//                 <span className="st-metric-pill"><span>Lines</span><strong>{rows.length}</strong></span>
//                 <span className="st-metric-pill"><span>Total Qty</span><strong>{totalQuantity}</strong></span>
//                 <span className="st-metric-pill is-accent"><span>Total</span><strong>{formatCurrency(total)}</strong></span>
//               </div>
//             </div>

//             <div className="st-item-toolbar">
//               <label className="form-field st-field st-inline-field">
//                 <span>Choose From</span>
//                 <Select value={chooseFrom} disabled={findMode} onChange={(e) => setChooseFrom(e.target.value)}>
//                   <option value="Item">Item</option>
//                   <option value="BarCode">BarCode</option>
//                 </Select>
//               </label>
//               <div className="form-field st-field st-inline-field st-autocomplete">
//                 <label htmlFor="gret-item-search">Find Item <kbd className="st-kbd">F6</kbd></label>
//                 <div className="st-input-wrap">
//                   <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
//                   <Input
//                     id="gret-item-search" value={itemQuery} disabled={findMode} autoComplete="off" placeholder="Search item code or name"
//                     onChange={(e) => { setItemQuery(e.target.value); setOpenList("item"); setActive(0); }}
//                     onFocus={() => { setOpenList("item"); setActive(0); }}
//                     onBlur={() => setOpenList(null)}
//                     onKeyDown={(e) => {
//                       if (e.key === "Enter" && !itemOpen) {
//                         e.preventDefault();
//                         void searchAndAdd();
//                         return;
//                       }
//                       handleDropdownKeyNavigation(e, {
//                         isOpen: itemOpen, items: itemMatches, activeIndex: active, setActiveIndex: setActive,
//                         onSelect: addItem, onClose: () => setOpenList(null), onOpen: () => setOpenList("item"),
//                       });
//                     }}
//                   />
//                   {itemLoading && <span className="st-input-status">Searching...</span>}
//                 </div>
//                 {itemOpen && (
//                   <div className="st-dropdown st-dropdown-wide" role="listbox">
//                     {itemMatches.map((p, i) => (
//                       <button
//                         key={p.code} type="button" role="option" aria-selected={i === active}
//                         className={`st-dropdown-option${i === active ? " is-active" : ""}`}
//                         onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => addItem(p)}
//                       >
//                         <span className="st-dropdown-code">{p.code}</span>
//                         <span className="st-dropdown-name">{p.desc}</span>
//                         <Icon name="plus" size={14} />
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>

//             <div className="st-table-wrap" style={{ flex: "1 1 0", minHeight: 0, maxHeight: "none", overflow: "auto" }}>
//               <table className="data-table st-table grpo-items-table" style={{ width: "100%", minWidth: 900 }}>
//                 <thead>
//                   <tr>
//                     <th className="grpo-col-delete">Delete</th>
//                     <th className="grpo-col-line">LineId</th>
//                     <th className="grpo-col-whs">WhsCode</th>
//                     <th className="grpo-col-code">Product</th>
//                     <th className="grpo-col-desc">Description</th>
//                     <th className="grpo-col-whs-stock">InStock</th>
//                     <th className="grpo-col-cost">Price</th>
//                     <th className="grpo-col-qty">Quantity</th>
//                     <th className="grpo-col-branch-stock">Branch Stock</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rows.length === 0 && (
//                     <tr>
//                       <td colSpan={9} className="st-empty-cell">
//                         <div className="st-empty-inner">
//                           <span className="st-empty-icon"><Icon name="package" size={18} /></span>
//                           <span>Search items above or use Copy From GRPO.</span>
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                   {rows.map((row) => (
//                     <tr key={row.lineId}>
//                       <td className="grpo-col-delete">
//                         <button
//                           type="button" tabIndex={-1} className="st-remove-btn" disabled={findMode} aria-label={`Delete ${row.itemName}`}
//                           onClick={() => setRows((c) => c.filter((r) => r.lineId !== row.lineId).map((r, i) => ({ ...r, lineId: i + 1 })))}
//                         >×</button>
//                       </td>
//                       <td className="grpo-col-line"><span className="st-line-badge">{row.lineId}</span></td>
//                       <td className="grpo-col-whs">
//                         <Select className="st-grid-select" value={row.warehouse} disabled={findMode}
//                           onChange={(e) => updateRow(row.lineId, { warehouse: e.target.value })}>
//                           {[...new Set([row.warehouse, ...warehouses])].map((w) => <option key={w} value={w}>{w}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-col-code"><span className="st-code-pill">{row.itemCode}</span></td>
//                       <td className="grpo-col-desc" title={row.itemName}>{row.itemName}</td>
//                       <td className="grpo-col-whs-stock"><span className="st-stock-pill">{(row.warehouseStock ?? 0).toFixed(2)}</span></td>
//                       <td className="grpo-col-cost">
//                         <Input
//                           type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                           aria-label={`Price for ${row.itemName}`} disabled={findMode} value={row.unitCost}
//                           onChange={(e) => updateRow(row.lineId, { unitCost: Math.max(0, num(e.target.value)) })}
//                         />
//                       </td>
//                       <td className="grpo-col-qty">
//                         <Input
//                           type="number" min="0.01" step="0.01" className="st-grid-text-input grpo-grid-num-input"
//                           aria-label={`Quantity for ${row.itemName}`} disabled={findMode} value={row.quantity}
//                           onChange={(e) => updateRow(row.lineId, { quantity: Math.max(0, num(e.target.value)) })}
//                         />
//                       </td>
//                       <td className="grpo-col-branch-stock"><span className="st-stock-pill">{(row.branchStock ?? 0).toFixed(2)}</span></td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           </section>

//           <section className="st-card st-details-card" style={{ minHeight: 0, overflowY: "auto" }}>
//             <div className="st-card-header">
//               <div className="st-card-title-wrap">
//                 <span className="st-card-icon"><Icon name="package" size={17} /></span>
//                 <div><h3>Goods return details</h3></div>
//               </div>
//             </div>
//             <div className="stock-transfer-fields">
//               <SupplierSearch
//                 supplierCode={form.supplierCode}
//                 supplierName={form.supplierName}
//                 phone={form.phone}
//                 disabled={findMode}
//                 onType={typeSupplier}
//                 onSelect={selectSupplier}
//               />
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-action-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn ds-remarks-btn" onClick={() => setPopup("supplier")}>
//                     <Icon name="users" size={14} /><span>Supplier details</span><kbd className="st-kbd">F8</kbd>
//                   </Button>
//                   <Button type="button" variant="primary" className="st-serial-btn st-panel-primary-btn ds-serial-btn" disabled={findMode || serialLoading} onClick={createSerial}>
//                     <Icon name="grid" size={14} /><span>{serialLoading ? "Loading..." : "Serial"}</span><kbd className="st-kbd">F7</kbd>
//                   </Button>
//                 </div>
//               </div>
//               {field("GRN No", "grnNumber")}
//               <label className="form-field st-field">
//                 <span>Register Mode</span>
//                 <Input value="GoodsReturn" readOnly tabIndex={-1} />
//               </label>
//               {field("Received Date", "receivedDate", "date")}
//               {field("Supplier Invoice Date", "supplierInvoiceDate", "date")}
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="secondary" className="st-panel-primary-btn" disabled={findMode} onClick={copyFromGRPO}>Copy From GRPO</Button>
//                 </div>
//               </div>
//               <div className="form-field st-field st-field-full">
//                 <div className="grpo-copy-btn-row">
//                   <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn" onClick={() => setPopup("summary")}>
//                     <Icon name="receipt" size={14} /><span>Tax &amp; Summary</span>
//                   </Button>
//                   <Button type="button" variant="primary" className={`st-transport-trigger st-panel-primary-btn${files.length ? " has-values" : ""}`} onClick={() => setPopup("attachments")}>
//                     <Icon name="clipboard" size={14} /><span>Attachments{files.length ? ` (${files.length})` : ""}</span>
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </section>
//         </div>

//         <div className="modal-actions st-modal-actions">
//           <Button type="button" variant="secondary" onClick={() => (findMode ? reset() : onCancel())}>Cancel <kbd className="st-kbd">F4</kbd></Button>
//           <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//           <Button type="submit" disabled={saving}>
//             <Icon name="check" size={16} /> {saving ? "Saving..." : findMode ? "Find" : "Add Goods Return"}{" "}
//             <kbd className="st-kbd">{findMode ? "F3" : "F5"}</kbd>
//           </Button>
//         </div>
//       </FormTabs>

//       {serialItems && (
//         <SerialDialog
//           items={serialItems}
//           allocations={allocations}
//           onUpdate={(key, serials) => setAllocations((current) => ({ ...current, [key]: serials }))}
//           onClose={() => setSerialItems(null)}
//         />
//       )}

//       {popup === "supplier" && (
//         <Modal title="Supplier Details" subtitle="Address, GST, Mobile No and Ship From" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Mobile No", "phone")}
//             {field("GST No", "gstNumber")}
//             {field("Street", "street")}
//             {field("Block", "block")}
//             {field("City", "city")}
//             {field("ZipCode", "zipCode")}
//             <label className="form-field st-field st-field-full">
//               <span>Ship From</span>
//               <Select value={form.shipFrom} disabled={findMode || detailsLoading} onChange={(e) => void changeShipFrom(e.target.value)}>
//                 <option value="">
//                   {detailsLoading ? "Loading Ship From..." : shipFromOptions.length ? "Select Ship From" : "No Ship From address"}
//                 </option>
//                 {[...new Set([form.shipFrom, ...shipFromOptions])].filter(Boolean).map((a) => <option key={a} value={a}>{a}</option>)}
//               </Select>
//             </label>
//           </div>
//         </Modal>
//       )}

//       {popup === "summary" && (
//         <Modal title="Vendor Ref, Remarks & Tax Details" subtitle="Freight, discount, rounding and totals" onClose={() => setPopup(null)}>
//           <div className="grpo-supplier-grid">
//             {field("Vendor Ref.No", "vendorReference")}
//             {field("Serial No", "serialNumber")}
//             {readOnlyField("Total Before Discount", formatCurrency(subtotal))}
//             <div className="form-field st-field">
//               <label htmlFor="gret-freight">Freight</label>
//               <div className="grpo-freight-wrap">
//                 <Button type="button" variant="primary" className="grpo-freight-more" aria-label="Freight details" disabled={findMode}
//                   onClick={() => setFreightDraft(freightRows.length ? freightRows : [newFreight()])}>...</Button>
//                 <Input id="gret-freight" type="number" min="0" step="0.01" className="grpo-num-readonly" value={form.freight} disabled={findMode} onChange={(e) => set("freight", e.target.value)} />
//               </div>
//             </div>
//             {field("Discount %", "discountPercent", "number")}
//             {readOnlyField("Discount Amount", formatCurrency(discountAmount))}
//             {field("Rounding", "rounding", "number")}
//             {readOnlyField("Tax", formatCurrency(tax))}
//             <label className="form-field st-field">
//               <span>Indicator</span>
//               <Select value={form.indicator} disabled={findMode} onChange={(e) => set("indicator", e.target.value)}>
//                 <option>Default</option><option>Information</option><option>Warning</option>
//               </Select>
//             </label>
//             {field("Remarks", "remarks", "text", true)}
//             <label className="form-field st-field st-field-full">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly className="grpo-num-readonly grpo-total-highlight" />
//             </label>
//           </div>
//         </Modal>
//       )}

//       {freightDraft && (
//         <Modal
//           title="Freight" subtitle="Add freight charges, tax codes, and amounts" nested
//           className="st-transport-dialog grpo-freight-dialog" onClose={() => setFreightDraft(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft([...freightDraft, newFreight()])}><Icon name="plus" size={13} /> Add Row</Button>
//             <Button type="button" variant="secondary" onClick={() => setFreightDraft(null)}>CANCEL</Button>
//             <Button type="button" onClick={() => {
//               setFreightRows(freightDraft);
//               set("freight", String(round(freightDraft.reduce((s, r) => s + num(r.netAmount), 0))));
//               setFreightDraft(null);
//             }}><Icon name="check" size={15} /> ADD</Button>
//           </>}
//         >
//           <div className="st-serial-table-box">
//             <table className="st-serial-table grpo-freight-table">
//               <thead><tr><th>Delete</th><th>FreightName</th><th>Remarks</th><th>NetAmount</th><th>TaxCode</th><th>TaxAmount</th></tr></thead>
//               <tbody>
//                 {freightDraft.map((row) => {
//                   const edit = (patch: Partial<FreightRow>) => setFreightDraft(freightDraft.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
//                   return (
//                     <tr key={row.id}>
//                       <td><button type="button" className="st-remove-btn" aria-label="Delete freight row" onClick={() => setFreightDraft(freightDraft.filter((r) => r.id !== row.id))}>×</button></td>
//                       <td><Input className="st-grid-text-input" value={row.freightName} onChange={(e) => edit({ freightName: e.target.value })} /></td>
//                       <td><Input className="st-grid-text-input" value={row.remarks} onChange={(e) => edit({ remarks: e.target.value })} /></td>
//                       <td><Input type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input" value={row.netAmount} onChange={(e) => edit({ netAmount: e.target.value })} /></td>
//                       <td>
//                         <Select className="st-grid-select" value={row.taxCode} onChange={(e) => edit({ taxCode: e.target.value })}>
//                           {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
//                         </Select>
//                       </td>
//                       <td className="grpo-freight-tax-amt">{((num(row.netAmount) * codeRate(row.taxCode)) / 100).toFixed(2)}</td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "attachments" && (
//         <Modal title="Attachments" subtitle="Browse or remove supporting documents" onClose={() => setPopup(null)}>
//           <Input type="file" multiple disabled={findMode} onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
//           <div className="st-serial-table-box" style={{ minHeight: 180 }}>
//             <table className="st-serial-table">
//               <thead><tr><th>File Name</th><th>Type</th><th>Delete</th></tr></thead>
//               <tbody>
//                 {files.length === 0 && <tr><td colSpan={3} className="st-serial-empty">No attachments added yet.</td></tr>}
//                 {files.map((file, i) => (
//                   <tr key={`${file.name}-${i}`}>
//                     <td>{file.name}</td>
//                     <td>{file.name.split(".").pop()?.toUpperCase()}</td>
//                     <td><button type="button" className="st-remove-btn" aria-label={`Delete ${file.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}

//       {popup === "find" && (
//         <Modal
//           title="Find Goods Return" subtitle="Select a record and click OK to open it" className="st-find-dialog" onClose={() => setPopup(null)}
//           footer={<>
//             <Button type="button" variant="secondary" onClick={() => setPopup(null)}>Cancel</Button>
//             <Button type="button" disabled={!selectedId} onClick={() => confirmFind()}><Icon name="check" size={15} /> OK</Button>
//           </>}
//         >
//           <Input autoFocus placeholder="Search DocNum, supplier, serial..." value={findQuery}
//             onChange={(e) => { setFindQuery(e.target.value); setSelectedId(""); }}
//             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmFind(selectedId || findResults[0]?.id); } }} />
//           <div className="st-serial-table-box">
//             <table className="st-serial-table st-find-table">
//               <thead><tr><th>Select</th><th>Doc No</th><th>Date</th><th>Supplier</th><th>Serial No</th><th>Total</th></tr></thead>
//               <tbody>
//                 {findResults.length === 0 && <tr><td colSpan={6} className="st-serial-empty">No matching goods returns found.</td></tr>}
//                 {findResults.map((r) => (
//                   <tr key={r.id} className={selectedId === r.id ? "is-selected" : undefined} onClick={() => setSelectedId(r.id)} onDoubleClick={() => confirmFind(r.id)}>
//                     <td><input type="radio" className="st-serial-checkbox" checked={selectedId === r.id} onChange={() => setSelectedId(r.id)} /></td>
//                     <td><strong>{r.id}</strong></td>
//                     <td>{r.date}</td>
//                     <td>{r.party}</td>
//                     <td>{r.goodsReturn?.serialNumber || "-"}</td>
//                     <td>{formatCurrency(r.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </Modal>
//       )}
//     </form>
//   );
// }
"use client";

import { useEffect, useRef, useState, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { FormTabs } from "@/components/ui/form-tabs";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/hooks/use-toast";
import { handleDropdownKeyNavigation, useTransactionShortcuts } from "@/hooks/use-transaction-shortcuts";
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
import {
  fillGoodsReceiptItemDetails,
  searchGoodsReceiptItem,
  type GoodsReceiptItem,
} from "@/services/goods-receipt";
// Serial APIs: the same two that Stock Transfer uses.
import { GetSeries, GetSeries1, type GetSeriestype, type GetSeriestype1 } from "@/services/stock-supplier";
import type { BusinessTransaction, CreateBusinessTransactionInput, GoodsReturnDetails, GRPORow } from "@/types/pos";

type GoodsReturnFormProps = {
  currentDate: string;
  existingReturns: BusinessTransaction[];
  goodsReceipts: BusinessTransaction[];
  onCancel: () => void;
  onFindReturn: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const USER_ID = "1"; // Replace with the logged-in user's ID.

type FreightRow = { id: string; freightName: string; remarks: string; netAmount: string; taxCode: string };
const newFreight = (): FreightRow => ({ id: `freight-${Date.now()}-${Math.random()}`, freightName: "", remarks: "", netAmount: "0.00", taxCode: "SG+CG@0" });

const num = (value: string | number) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const round = (value: number) => Math.round(value * 100) / 100;
const codeRate = (code: string) => Number(code.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
const lineTotal = (row: GRPORow) => round(num(row.quantity) * num(row.unitCost));
// The table has no discount or tax columns, so rows must not carry hidden ones.
const noDiscountOrTax = { taxCode: "", taxPercent: 0, cashDiscount: 0, discount1: 0, discount2: 0, discount3: 0, discount4: 0 };

function Modal({ title, subtitle, onClose, footer, className = "st-transport-dialog", nested, children }: {
  title: string; subtitle: string; onClose: () => void; footer?: ReactNode; className?: string; nested?: boolean; children: ReactNode;
}) {
  return (
    <div
      className={`st-serial-backdrop${nested ? " grpo-nested-backdrop" : ""}`}
      role="dialog" aria-modal="true" aria-label={title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`st-serial-dialog ${className}`}>
        <div className="st-serial-header">
          <div className="st-serial-title-group">
            <div className="st-serial-icon"><Icon name="receipt" size={18} /></div>
            <div><h4>{title}</h4><p>{subtitle}</p></div>
          </div>
          <div className="st-serial-header-right">
            <button type="button" className="st-serial-close" aria-label={`Close ${title}`} onClick={onClose}>
              <Icon name="close" size={16} />
            </button>
          </div>
        </div>
        <div className="st-transport-dialog-body">{children}</div>
        <div className="st-serial-footer">
          <div className="st-serial-actions">
            {footer ?? <Button type="button" onClick={onClose}><Icon name="check" size={15} /> DONE</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}

type SearchType = "code" | "name" | "phone";

type SupplierSearchProps = {
  supplierCode: string;
  supplierName: string;
  phone: string;
  disabled?: boolean;
  onType: (type: SearchType, value: string) => void;
  onSelect: (item: GRPOCustomerSearchItem) => void;
};

function SupplierSearch({ supplierCode, supplierName, phone, disabled, onType, onSelect }: SupplierSearchProps) {
  const { notify } = useToast();
  // The field being typed in. null means don't search (e.g. just after selecting).
  const [typing, setTyping] = useState<SearchType | null>(null);
  const [results, setResults] = useState<GRPOCustomerSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const values = { code: supplierCode, name: supplierName, phone };

  useEffect(() => {
    setResults([]);
    setActiveIndex(0);
    const custCode = supplierCode.trim();
    const custName = supplierName.trim();
    const mobileNo = phone.trim();
    const searchText = typing === "code" ? custCode : typing === "name" ? custName : typing === "phone" ? mobileNo : "";
    if (!typing || searchText.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const list = await searchGRPOCustomer(
          // A mobile search must not be narrowed by the supplier already on screen.
          typing === "phone"
            ? { searchType: typing, searchText, mobileNo }
            : { searchType: typing, searchText, custCode, custName, mobileNo },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        // A full mobile number that belongs to one supplier fills the details without clicking.
        const lastTen = (value: string) => value.replace(/\D/g, "").slice(-10);
        const exact = list.filter((item) => item.custId && lastTen(item.phoneNo) === lastTen(mobileNo));
        if (typing === "phone" && lastTen(mobileNo).length === 10 && new Set(exact.map((item) => item.custId)).size === 1) {
          setTyping(null);
          onSelect(exact[0]);
          return;
        }
        setResults(list);
      } catch (error) {
        if (controller.signal.aborted) return;
        notify(error instanceof Error ? error.message : "Unable to search suppliers.", "error");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoading(false);
    };
    // onSelect is left out on purpose: it changes on every render and would restart the search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typing, supplierCode, supplierName, phone, notify]);

  // One row per supplier; the mobile list also needs a number on each row.
  const seen = new Set<string>();
  const matches = results.filter((item) => {
    if (typing === "phone" ? !item.phoneNo : !item.custId && !item.custName) return false;
    const key = `${item.custId}|${item.custName}${typing === "phone" ? `|${item.phoneNo}` : ""}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  function select(item: GRPOCustomerSearchItem) {
    setTyping(null);
    setLoading(false);
    onSelect(item);
  }

  function renderField(type: SearchType, label: string) {
    const open = typing === type && matches.length > 0;
    return (
      <div className={`form-field st-field st-autocomplete${type === "phone" ? " st-field-full" : ""}`}>
        <label htmlFor={`gret-supplier-${type}`}>{label}</label>
        <div className={`st-input-wrap${loading && typing === type ? " has-status" : ""}`}>
          <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
          <Input
            id={`gret-supplier-${type}`}
            value={values[type]}
            disabled={disabled}
            autoComplete="off"
            placeholder={type === "phone" ? "Search mobile number" : label}
            maxLength={type === "phone" ? 30 : 100}
            onChange={(e) => { setTyping(type); onType(type, e.target.value); }}
            onBlur={() => setTyping(null)}
            onKeyDown={(e) => handleDropdownKeyNavigation(e, {
              isOpen: open, items: matches, activeIndex, setActiveIndex,
              onSelect: select, onClose: () => setTyping(null), onOpen: () => setTyping(type),
            })}
          />
          {loading && typing === type && <span className="st-input-status">Searching...</span>}
        </div>
        {open && (
          <div className={`st-dropdown${type === "code" ? "" : " st-dropdown-right"}`} role="listbox" aria-label={`${label} suggestions`}>
            <div className="st-dropdown-header" aria-hidden="true">
              <span>{type === "phone" ? "Matching mobile numbers" : "Matching suppliers"}</span>
              <span className="st-dropdown-count">{matches.length}</span>
            </div>
            {matches.map((item, index) => (
              <button
                key={`${item.custId}-${index}`} type="button" role="option" aria-selected={index === activeIndex}
                className={`st-dropdown-option${index === activeIndex ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(item)}
              >
                <span className="st-dropdown-code">{type === "phone" ? item.phoneNo : item.custId}</span>
                <span className="st-dropdown-name">{item.custName}</span>
                <Icon name="chevron-right" size={14} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {renderField("code", "Supplier code")}
      {renderField("name", "Name")}
      {renderField("phone", "Mobile No")}
    </>
  );
}

type SerialItem = GetSeriestype;
type Allocations = Record<string, GetSeriestype1[]>;
const serialKey = (item: SerialItem) => `${item.RowNo}|${item.ItemCode}|${item.WhsCode}`;

function SerialDialog({ items, item, serials, picked, setPicked, loading, allocations, onSelectItem, onUpdate, onClose }: {
  items: SerialItem[];
  item: SerialItem;
  serials: GetSeriestype1[];
  picked: string[];
  setPicked: Dispatch<SetStateAction<string[]>>;
  loading: boolean;
  allocations: Allocations;
  onSelectItem: (item: SerialItem) => void;
  onUpdate: (key: string, serials: GetSeriestype1[]) => void;
  onClose: () => void;
}) {
  const { notify } = useToast();
  const [search, setSearch] = useState("");

  const visible = serials.filter((s) => String(s.DistNumber).toLowerCase().includes(search.trim().toLowerCase()));
  const required = num(item.Quantity);
  const allocated = serials.filter((s) => picked.includes(s.DistNumber)).reduce((sum, s) => sum + num(s.Quantity), 0);
  const toggle = (id: string) => setPicked((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  function update() {
    if (picked.length && round(allocated) !== round(required)) {
      return notify(`Select exactly ${required} for ${item.ItemCode}.`, "warning");
    }
    onUpdate(serialKey(item), serials.filter((s) => picked.includes(s.DistNumber)));
    notify(`${item.ItemCode}: ${picked.length} serial number(s) updated.`);
  }

  return (
    <Modal
      title="Serial No Allocation" subtitle="Select an item, tick its serial numbers, then press UPDATE" className="" onClose={onClose}
      footer={<>
        <span>Allocated {allocated} of {required}</span>
        <Button type="button" variant="secondary" onClick={onClose}>CLOSE</Button>
        <Button type="button" disabled={loading} onClick={update}><Icon name="check" size={15} /> UPDATE</Button>
      </>}
    >
      <div className="st-serial-table-box">
        <table className="st-serial-table st-serial-table-items">
          <thead><tr><th>Item Code</th><th>Item Name</th><th>Warehouse</th><th>Quantity</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((row) => (
              <tr key={serialKey(row)} className={serialKey(row) === serialKey(item) ? "is-selected" : undefined} onClick={() => onSelectItem(row)}>
                <td>{row.ItemCode}</td>
                <td>{row.ItemName}</td>
                <td>{row.WhsCode}</td>
                <td>{num(row.Quantity).toFixed(2)}</td>
                <td>{allocations[serialKey(row)]?.length ? `Updated (${allocations[serialKey(row)].length})` : "Pending"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Input placeholder="Search Serial No" value={search} onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
      <div className="st-serial-table-box">
        <table className="st-serial-table st-serial-table-numbers">
          <thead><tr><th>Select</th><th>Serial No</th><th>Quantity</th><th>Warehouse</th></tr></thead>
          <tbody>
            {(loading || !visible.length) && (
              <tr><td colSpan={4} className="st-serial-empty">{loading ? "Loading serial numbers..." : "No serial numbers found."}</td></tr>
            )}
            {visible.map((s) => (
              <tr key={`${s.SysNumber}-${s.DistNumber}`} className={picked.includes(s.DistNumber) ? "is-selected" : undefined} onClick={() => toggle(s.DistNumber)}>
                <td><input type="checkbox" className="st-serial-checkbox" checked={picked.includes(s.DistNumber)} onChange={() => toggle(s.DistNumber)} onClick={(e) => e.stopPropagation()} /></td>
                <td>{s.DistNumber}</td>
                <td>{num(s.Quantity).toFixed(2)}</td>
                <td>{s.WhsCode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

export function GoodsReturnForm({ currentDate, existingReturns, goodsReceipts, onCancel, onFindReturn, onSave }: GoodsReturnFormProps) {
  const { notify } = useToast();
  const initial = {
    supplierCode: "", supplierName: "", phone: "", street: "", block: "", city: "", zipCode: "", gstNumber: "",
    shipFrom: "", grnNumber: "", serialNumber: "", receivedDate: currentDate, supplierInvoiceDate: currentDate,
    vendorReference: "", indicator: "Default", freight: "0", discountPercent: "0", rounding: "0", remarks: "",
  };
  const [form, setForm] = useState(initial);
  const set = (key: keyof typeof initial, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const [findMode, setFindMode] = useState(false);
  const [rows, setRows] = useState<GRPORow[]>([]);
  const [chooseFrom, setChooseFrom] = useState("Item");
  const [itemQuery, setItemQuery] = useState("");
  const [openList, setOpenList] = useState<"item" | null>(null);
  const [active, setActive] = useState(0);
  const [popup, setPopup] = useState<"supplier" | "summary" | "attachments" | "find" | null>(null);
  const [freightRows, setFreightRows] = useState<FreightRow[]>([]);
  const [freightDraft, setFreightDraft] = useState<FreightRow[] | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [searchNumber, setSearchNumber] = useState("");
  const [findQuery, setFindQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [itemMatches, setItemMatches] = useState<GoodsReceiptItem[]>([]);
  const [itemLoading, setItemLoading] = useState(false);
  const [serialItems, setSerialItems] = useState<SerialItem[] | null>(null);
  const [serialLoading, setSerialLoading] = useState(false);
  const [selectedSerialItem, setSelectedSerialItem] = useState<SerialItem | null>(null);
  const [serialNumberData, setSerialNumberData] = useState<GetSeriestype1[]>([]);
  const [selectedSerialNumbers, setSelectedSerialNumbers] = useState<string[]>([]);
  const [serialDetailsLoading, setSerialDetailsLoading] = useState(false);
  const serialRequestId = useRef(0);
  const [allocations, setAllocations] = useState<Allocations>({});
  // Ignores item details that arrive after the form has been reset.
  const formVersion = useRef(0);
  const [taxCodes, setTaxCodes] = useState(["GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"]);
  const [warehouses, setWarehouses] = useState(["Main", "Branch", "Supplier warehouse"]);

  const [shipFromOptions, setShipFromOptions] = useState<string[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  // Ignores replies for a supplier that has since been changed.
  const detailsRequest = useRef(0);

  // Size the two panels to exactly the space left on screen, so the page doesn't scroll.
  const splitRef = useRef<HTMLDivElement>(null);
  const [splitHeight, setSplitHeight] = useState<number>();

  useEffect(() => {
    function fit() {
      const split = splitRef.current;
      const formElement = split?.closest("form");
      if (!split || !formElement) return;
      const box = split.getBoundingClientRect();
      // Footer inside the form, plus the bottom spacing of everything around it.
      let below = formElement.getBoundingClientRect().bottom - box.bottom;
      for (let el = formElement.parentElement; el; el = el.parentElement) {
        const css = getComputedStyle(el);
        below += parseFloat(css.paddingBottom) + parseFloat(css.borderBottomWidth) + parseFloat(css.marginBottom);
      }
      setSplitHeight(Math.max(360, Math.floor(window.innerHeight - box.top - window.scrollY - below)));
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled([fillGRPOTaxCodes(1), fillGRPOWarehouses("GRPO", 1)]).then(([tax, whs]) => {
      if (cancelled) return;
      if (tax.status === "fulfilled" && tax.value.length) setTaxCodes(tax.value);
      if (whs.status === "fulfilled" && whs.value.length) setWarehouses(whs.value);
    });
    return () => { cancelled = true; };
  }, []);

  const totalQuantity = round(rows.reduce((sum, row) => sum + num(row.quantity), 0));
  const subtotal = round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
  const discountAmount = round((subtotal * num(form.discountPercent)) / 100);
  const freightTax = freightRows.reduce((sum, r) => sum + (num(r.netAmount) * codeRate(r.taxCode)) / 100, 0);
  const tax = round(freightTax);
  const total = round(subtotal - discountAmount + num(form.freight) + num(form.rounding) + tax);

  const searchType = chooseFrom === "BarCode" ? "Barcode" : "Item";

  useEffect(() => {
    setItemMatches([]);
    setActive(0);
    const text = itemQuery.trim();
    if (openList !== "item" || text.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setItemLoading(true);
        const list = await searchGoodsReceiptItem(text, searchType, controller.signal);
        if (!controller.signal.aborted) setItemMatches(list);
      } catch (error) {
        if (controller.signal.aborted) return;
        notify(error instanceof Error ? error.message : "Unable to search items.", "error");
      } finally {
        if (!controller.signal.aborted) setItemLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setItemLoading(false);
    };
  }, [itemQuery, searchType, openList, notify]);

  // Chosen serials no longer apply once a line's item, warehouse or quantity changes.
  const lineSignature = rows.map((r) => `${r.lineId}:${r.itemCode}:${r.warehouse}:${r.quantity}`).join("|");
  useEffect(() => setAllocations({}), [lineSignature]);

  const findResults = existingReturns.filter((r) =>
    [r.id, r.party, r.reference, r.goodsReturn?.serialNumber ?? ""].some((v) =>
      v.toLowerCase().includes((findQuery || searchNumber).trim().toLowerCase())));

  const clearedDetails = { street: "", block: "", city: "", zipCode: "", gstNumber: "", shipFrom: "" };

  function cancelDetails() {
    detailsRequest.current += 1;
    setDetailsLoading(false);
    setShipFromOptions([]);
  }

  function typeSupplier(type: "code" | "name" | "phone", value: string) {
    if (type === "phone") {
      // Entering a different number removes the previously chosen supplier.
      if (form.supplierCode && form.supplierName) {
        cancelDetails();
        setForm((f) => ({ ...f, ...clearedDetails, supplierCode: "", supplierName: "", phone: value }));
      } else {
        set("phone", value);
      }
      return;
    }
    cancelDetails();
    setForm((f) => ({
      ...f,
      // Retyping a chosen supplier also clears that supplier's mobile number.
      ...(f.supplierCode && f.supplierName ? { phone: "" } : {}),
      ...clearedDetails,
      supplierCode: type === "code" ? value : "",
      supplierName: type === "name" ? value : "",
    }));
  }

  function applyAddress(detail: GRPOShipToAddress, includeGst: boolean) {
    setForm((f) => ({
      ...f,
      supplierCode: detail.cardCode || f.supplierCode,
      supplierName: detail.cardName || f.supplierName,
      phone: detail.county.trim() || f.phone,
      street: detail.street,
      block: detail.block,
      city: detail.city,
      zipCode: detail.zipCode,
      gstNumber: includeGst ? detail.gstinNo : "",
    }));
  }

  async function selectSupplier(item: GRPOCustomerSearchItem) {
    cancelDetails();
    const request = detailsRequest.current;
    setForm((f) => ({ ...f, ...clearedDetails, supplierCode: item.custId, supplierName: item.custName, phone: item.phoneNo || f.phone }));
    setDetailsLoading(true);
    const [address, shipList] = await Promise.allSettled([
      fillGRPOShiptoAddress(item.custName, item.custId),
      fillGRPOShipFromList(1, item.custId),
    ]);
    if (request !== detailsRequest.current) return;
    if (address.status === "fulfilled") {
      if (address.value[0]) applyAddress(address.value[0], false);
    } else {
      notify("Unable to load supplier address details.", "error");
    }
    if (shipList.status === "fulfilled") setShipFromOptions(shipList.value);
    else notify("Unable to load Ship From addresses.", "error");
    setDetailsLoading(false);
  }

  // Same as GRPO: choosing Ship From fills the address and GST number.
  async function changeShipFrom(shipFrom: string) {
    setForm((f) => ({ ...f, shipFrom, gstNumber: "" }));
    const code = form.supplierCode.trim();
    if (!shipFrom || !code) return;
    const request = ++detailsRequest.current;
    setDetailsLoading(true);
    try {
      const [detail] = await fillGRPOAPShipFrom(shipFrom, code);
      if (request !== detailsRequest.current) return;
      if (detail) applyAddress(detail, true);
      else notify("Supplier Ship From details not found.", "warning");
    } catch (error) {
      if (request !== detailsRequest.current) return;
      notify(error instanceof Error ? error.message : "Unable to load Ship From details.", "error");
    } finally {
      if (request === detailsRequest.current) setDetailsLoading(false);
    }
  }

  async function addItem(item: GoodsReceiptItem) {
    setItemQuery("");
    setOpenList(null);
    const version = formVersion.current;
    // Assumption: the branch is the first 4 characters of the warehouse code, as in Stock Transfer.
    const branch = (warehouses[0] ?? "").slice(0, 4);
    try {
      const [detail] = await fillGoodsReceiptItemDetails(item.code, USER_ID, branch);
      if (version !== formVersion.current) return;
      if (!detail) {
        notify(`No details found for ${item.code}.`, "warning");
        return;
      }
      const itemCode = detail.Product || item.code;
      setRows((current) => {
        if (current.some((r) => r.itemCode === itemCode)) {
          return current.map((r) => (r.itemCode === itemCode ? { ...r, quantity: round(r.quantity + 1) } : r));
        }
        if (current.length >= 50) return current;
        return [...current, {
          lineId: current.length + 1, itemCode, itemName: detail.Description || item.desc,
          quantity: detail.Quantity > 0 ? detail.Quantity : 1, unitCost: detail.Price,
          ...noDiscountOrTax, warehouse: detail.WhsCode || warehouses[0],
          branchStock: num(detail.BranchStock), warehouseStock: detail.InStock,
        }];
      });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to load item details.", "error");
    }
  }

  // Enter before the list appears (for example from a barcode scanner) searches straight away.
  async function searchAndAdd() {
    const text = itemQuery.trim();
    if (text.length < 2) return;
    setOpenList(null);
    try {
      const [first] = await searchGoodsReceiptItem(text, searchType);
      if (first) await addItem(first);
      else notify("No matching item found.", "warning");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to search items.", "error");
    }
  }

  function updateRow(lineId: number, patch: Partial<GRPORow>) {
    setRows((current) => current.map((r) => (r.lineId === lineId ? { ...r, ...patch } : r)));
  }

  function copyFromGRPO() {
    const source = goodsReceipts.find((r) => r.grpo?.rows.length);
    const grpo = source?.grpo;
    if (!source || !grpo) {
      notify("No saved GRPO item rows are available to copy.", "warning");
      return;
    }
    cancelDetails();
    setRows(grpo.rows.map((r, i) => ({ ...r, ...noDiscountOrTax, lineId: i + 1 })));
    setForm((f) => ({
      ...f, supplierName: source.party, supplierCode: grpo.supplierCode, phone: grpo.phone, street: grpo.street,
      block: grpo.block, city: grpo.city, zipCode: grpo.zipCode, gstNumber: grpo.gstNumber, shipFrom: grpo.shipFrom,
      grnNumber: grpo.grnNumber, vendorReference: grpo.vendorReference || source.reference,
    }));
    notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
  }

  // First API (GetSeries), then the second API (GetSeries1) for the first line, as in Stock Transfer.
  async function createSerial() {
    if (findMode || serialLoading) return;
    if (!rows.length) return notify("Please add at least one item.", "warning");
    const version = formVersion.current;
    setPopup(null);
    setSerialLoading(true);

    const fromWhs = rows[0].warehouse;
    // Stock Transfer always sends a To Whs that differs from From Whs; a return has none, so send another warehouse.
    const toWhs = warehouses.find((w) => w !== fromWhs) ?? fromWhs;
    const grid = rows.map((row, index) => ({
      LineId: index + 1, BaseEntry: 0, ItemCode: row.itemCode,
      Quantity: Number(row.quantity), WhsCode: row.warehouse, BaseLine: -1,
    }));
    let items: SerialItem[] = [];
    try {
      const result = await GetSeries("", form.supplierCode, toWhs, fromWhs, USER_ID, "", grid);
      console.log("GetSeries grid:", grid, "response:", result);
      items = result?.data ?? [];
    } catch (error) {
      console.error("GetSeries error:", error);
    }
    setSerialLoading(false);
    if (version !== formVersion.current) return;

    // When GetSeries gives no lines, use the grid items so GetSeries1 is still called.
    if (!items.length) {
      notify("GetSeries returned no lines. Using the grid items.", "warning");
      items = rows.map((row, index) => ({
        RowNo: index + 1, LineNo: index + 1, ItemCode: row.itemCode, ItemName: row.itemName,
        WhsCode: row.warehouse, Quantity: row.quantity, BinEntry: "0", BaseLineNo: "-1", DSDocEntry: "0",
      }) as unknown as SerialItem);
    }

    setSerialItems(items);
    await loadSerialDetails(items[0]);
  }

  // Second API: same arguments as loadSerialDetails in Stock Transfer.
  async function loadSerialDetails(item: SerialItem) {
    const requestId = ++serialRequestId.current;
    const stored = (allocations[serialKey(item)] ?? []).map((s) => s.DistNumber);
    setSelectedSerialItem(item);
    setSerialNumberData([]);
    setSelectedSerialNumbers(stored);
    setSerialDetailsLoading(true);
    try {
      const args = [
        item.ItemCode,
        String(item.LineNo),
        item.WhsCode,
        String(item.BinEntry ?? "0"),
        String(item.BaseLineNo === "-1" ? "" : item.BaseLineNo ?? "0"),
        String(item.DSDocEntry ?? "0"),
        "67",
      ] as const;
      const result = await GetSeries1(...args);
      console.log("GetSeries1 request:", args, "response:", result);
      if (requestId !== serialRequestId.current) return;
      if (!result?.status) {
        setSelectedSerialNumbers([]);
        notify(result?.message || "No serial details found.", "error");
        return;
      }
      setSerialNumberData(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      if (requestId !== serialRequestId.current) return;
      console.error("GetSeries1 error:", error);
      setSelectedSerialNumbers([]);
      notify(error instanceof Error ? error.message : "Unable to load serial numbers.", "error");
    } finally {
      if (requestId === serialRequestId.current) setSerialDetailsLoading(false);
    }
  }

  function reset(nextFindMode = false) {
    cancelDetails();
    formVersion.current += 1;
    serialRequestId.current += 1;
    setSerialItems(null);
    setSerialLoading(false);
    setAllocations({});
    setForm(initial);
    setRows([]);
    setFreightRows([]);
    setFreightDraft(null);
    setFiles([]);
    setItemQuery("");
    setSearchNumber("");
    setPopup(null);
    setFindMode(nextFindMode);
    if (nextFindMode) requestAnimationFrame(() => document.getElementById("gret-doc-no")?.focus());
  }

  function openFind() {
    setFindQuery(searchNumber);
    setSelectedId(findResults[0]?.id ?? "");
    setPopup("find");
  }

  function confirmFind(id = selectedId) {
    const found = existingReturns.find((r) => r.id === id);
    if (!found) {
      notify("Select a goods return from the list.", "warning");
      return;
    }
    setPopup(null);
    setFindMode(false);
    onFindReturn(found);
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (findMode) return openFind();
    if (saving) return;
    if (form.supplierName.trim().length < 2) return notify("Enter a supplier name.", "error");
    if (!rows.length || rows.some((r) => !(r.quantity > 0) || !(r.unitCost >= 0))) {
      return notify("Add return items and check each quantity and price.", "error");
    }
    if (total <= 0 || subtotal > 1_000_000_000) return notify("Enter a valid return amount.", "error");
    if (num(form.discountPercent) < 0 || num(form.discountPercent) > 100 || num(form.freight) < 0 || Math.abs(num(form.rounding)) > 100_000) {
      return notify("Check freight, discount, and rounding values.", "error");
    }

    const goodsReturn: GoodsReturnDetails = {
      ...form,
      registerMode: "GoodsReturn",
      rows, totalQuantity, totalBeforeDiscount: subtotal, discountAmount, tax, total,
      freight: num(form.freight),
      discountPercent: num(form.discountPercent),
      rounding: num(form.rounding),
    };
    // Sent along with the return; the parent has to store or post it.
    const goodsReturnWithSerials = { ...goodsReturn, serialAllocations: allocations };
    setSaving(true);
    try {
      await onSave({
        party: form.supplierName.trim(),
        amount: total,
        date: form.receivedDate,
        reference: form.vendorReference.trim() || form.serialNumber.trim() || "Goods Return",
        details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
        goodsReturn: goodsReturnWithSerials,
      });
    } finally {
      setSaving(false);
    }
  }

  useTransactionShortcuts({
    hasOpenModal: popup !== null || freightDraft !== null || serialItems !== null,
    onEscape: () => (serialItems ? setSerialItems(null) : freightDraft ? setFreightDraft(null) : setPopup(null)),
    onSearch: () => reset(true),
    onFind: () => (findMode ? openFind() : reset(true)),
    onCancel: () => (findMode ? reset() : onCancel()),
    onSave: () => { if (!findMode) void submit(); },
    onFocusItemSearch: () => document.getElementById("gret-item-search")?.focus(),
    onSerial: createSerial,
    onRemarks: () => setPopup("supplier"),
  });

  function field(label: string, key: keyof typeof initial, type = "text", full = false) {
    return (
      <label className={`form-field st-field${full ? " st-field-full" : ""}`}>
        <span>{label}</span>
        <Input type={type} step={type === "number" ? "0.01" : undefined} value={form[key]} disabled={findMode} onChange={(e) => set(key, e.target.value)} />
      </label>
    );
  }

  function readOnlyField(label: string, value: string) {
    return (
      <label className="form-field st-field">
        <span>{label}</span>
        <Input value={value} readOnly tabIndex={-1} className="grpo-num-readonly" />
      </label>
    );
  }

  const itemOpen = openList === "item" && !findMode && itemMatches.length > 0;

  return (
    <form noValidate className="grpo-form stock-transfer-form" onSubmit={submit}>
      <FormTabs>
        <div className="st-hero-bar">
          <div className="st-route-summary">
            <span className="st-route-label">MODE</span>
            <span className="st-route-chip">Goods Return</span>
            {(form.supplierCode || form.supplierName) && (
              <span className="st-supplier-chip">{[form.supplierCode, form.supplierName].filter(Boolean).join(" · ")}</span>
            )}
            {form.city && <span className="st-route-chip">{form.city}</span>}
          </div>
          <div className="st-hero-metrics">
            <Button type="button" variant="primary" className={`st-hero-search-btn${findMode ? " is-active" : ""}`} onClick={() => reset(true)}>
              <Icon name="search" size={13} /> Search <kbd className="st-kbd">F2</kbd>
            </Button>
            <div className="grpo-hero-doc-group">
              <Input
                id="gret-doc-no" aria-label="DocNum" className="grpo-hero-doc-input" value={searchNumber} readOnly={!findMode}
                placeholder={findMode ? "Enter DocNum" : "DocNum"} onChange={(e) => setSearchNumber(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && findMode) { e.preventDefault(); openFind(); } }}
              />
              <Button type="button" variant="primary" className="st-hero-search-btn" disabled={!findMode} onClick={openFind}>
                <Icon name="search" size={13} /> Find <kbd className="st-kbd">F3</kbd>
              </Button>
            </div>
          </div>
        </div>

        <div ref={splitRef} className="st-main-split" style={{ height: splitHeight, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
          <section className="st-card st-items-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div className="st-card-header">
              <div className="st-card-title-wrap">
                <span className="st-card-icon"><Icon name="grid" size={17} /></span>
                <div><h3>Goods return items</h3></div>
              </div>
              <div className="st-card-badges">
                <span className="st-metric-pill"><span>Lines</span><strong>{rows.length}</strong></span>
                <span className="st-metric-pill"><span>Total Qty</span><strong>{totalQuantity}</strong></span>
                <span className="st-metric-pill is-accent"><span>Total</span><strong>{formatCurrency(total)}</strong></span>
              </div>
            </div>

            <div className="st-item-toolbar">
              <label className="form-field st-field st-inline-field">
                <span>Choose From</span>
                <Select value={chooseFrom} disabled={findMode} onChange={(e) => setChooseFrom(e.target.value)}>
                  <option value="Item">Item</option>
                  <option value="BarCode">BarCode</option>
                </Select>
              </label>
              <div className="form-field st-field st-inline-field st-autocomplete">
                <label htmlFor="gret-item-search">Find Item <kbd className="st-kbd">F6</kbd></label>
                <div className="st-input-wrap">
                  <span className="st-input-icon" aria-hidden="true"><Icon name="search" size={14} /></span>
                  <Input
                    id="gret-item-search" value={itemQuery} disabled={findMode} autoComplete="off" placeholder="Search item code or name"
                    onChange={(e) => { setItemQuery(e.target.value); setOpenList("item"); setActive(0); }}
                    onFocus={() => { setOpenList("item"); setActive(0); }}
                    onBlur={() => setOpenList(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !itemOpen) {
                        e.preventDefault();
                        void searchAndAdd();
                        return;
                      }
                      handleDropdownKeyNavigation(e, {
                        isOpen: itemOpen, items: itemMatches, activeIndex: active, setActiveIndex: setActive,
                        onSelect: addItem, onClose: () => setOpenList(null), onOpen: () => setOpenList("item"),
                      });
                    }}
                  />
                  {itemLoading && <span className="st-input-status">Searching...</span>}
                </div>
                {itemOpen && (
                  <div className="st-dropdown st-dropdown-wide" role="listbox">
                    {itemMatches.map((p, i) => (
                      <button
                        key={p.code} type="button" role="option" aria-selected={i === active}
                        className={`st-dropdown-option${i === active ? " is-active" : ""}`}
                        onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => addItem(p)}
                      >
                        <span className="st-dropdown-code">{p.code}</span>
                        <span className="st-dropdown-name">{p.desc}</span>
                        <Icon name="plus" size={14} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="st-table-wrap" style={{ flex: "1 1 0", minHeight: 0, maxHeight: "none", overflow: "auto" }}>
              <table className="data-table st-table grpo-items-table" style={{ width: "100%", minWidth: 900 }}>
                <thead>
                  <tr>
                    <th className="grpo-col-delete">Delete</th>
                    <th className="grpo-col-line">LineId</th>
                    <th className="grpo-col-whs">WhsCode</th>
                    <th className="grpo-col-code">Product</th>
                    <th className="grpo-col-desc">Description</th>
                    <th className="grpo-col-whs-stock">InStock</th>
                    <th className="grpo-col-cost">Price</th>
                    <th className="grpo-col-qty">Quantity</th>
                    <th className="grpo-col-branch-stock">Branch Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="st-empty-cell">
                        <div className="st-empty-inner">
                          <span className="st-empty-icon"><Icon name="package" size={18} /></span>
                          <span>Search items above or use Copy From GRPO.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                  {rows.map((row) => (
                    <tr key={row.lineId}>
                      <td className="grpo-col-delete">
                        <button
                          type="button" tabIndex={-1} className="st-remove-btn" disabled={findMode} aria-label={`Delete ${row.itemName}`}
                          onClick={() => setRows((c) => c.filter((r) => r.lineId !== row.lineId).map((r, i) => ({ ...r, lineId: i + 1 })))}
                        >×</button>
                      </td>
                      <td className="grpo-col-line"><span className="st-line-badge">{row.lineId}</span></td>
                      <td className="grpo-col-whs">
                        <Select className="st-grid-select" value={row.warehouse} disabled={findMode}
                          onChange={(e) => updateRow(row.lineId, { warehouse: e.target.value })}>
                          {[...new Set([row.warehouse, ...warehouses])].map((w) => <option key={w} value={w}>{w}</option>)}
                        </Select>
                      </td>
                      <td className="grpo-col-code"><span className="st-code-pill">{row.itemCode}</span></td>
                      <td className="grpo-col-desc" title={row.itemName}>{row.itemName}</td>
                      <td className="grpo-col-whs-stock"><span className="st-stock-pill">{(row.warehouseStock ?? 0).toFixed(2)}</span></td>
                      <td className="grpo-col-cost">
                        <Input
                          type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input"
                          aria-label={`Price for ${row.itemName}`} disabled={findMode} value={row.unitCost}
                          onChange={(e) => updateRow(row.lineId, { unitCost: Math.max(0, num(e.target.value)) })}
                        />
                      </td>
                      <td className="grpo-col-qty">
                        <Input
                          type="number" min="0.01" step="0.01" className="st-grid-text-input grpo-grid-num-input"
                          aria-label={`Quantity for ${row.itemName}`} disabled={findMode} value={row.quantity}
                          onChange={(e) => updateRow(row.lineId, { quantity: Math.max(0, num(e.target.value)) })}
                        />
                      </td>
                      <td className="grpo-col-branch-stock"><span className="st-stock-pill">{(row.branchStock ?? 0).toFixed(2)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="st-card st-details-card" style={{ minHeight: 0, overflowY: "auto" }}>
            <div className="st-card-header">
              <div className="st-card-title-wrap">
                <span className="st-card-icon"><Icon name="package" size={17} /></span>
                <div><h3>Goods return details</h3></div>
              </div>
            </div>
            <div className="stock-transfer-fields">
              <SupplierSearch
                supplierCode={form.supplierCode}
                supplierName={form.supplierName}
                phone={form.phone}
                disabled={findMode}
                onType={typeSupplier}
                onSelect={selectSupplier}
              />
              <div className="form-field st-field st-field-full">
                <div className="grpo-action-btn-row">
                  <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn ds-remarks-btn" onClick={() => setPopup("supplier")}>
                    <Icon name="users" size={14} /><span>Supplier details</span><kbd className="st-kbd">F8</kbd>
                  </Button>
                  <Button type="button" variant="primary" className="st-serial-btn st-panel-primary-btn ds-serial-btn" disabled={findMode || serialLoading} onClick={createSerial}>
                    <Icon name="grid" size={14} /><span>{serialLoading ? "Loading..." : "Serial"}</span><kbd className="st-kbd">F7</kbd>
                  </Button>
                </div>
              </div>
              {field("GRN No", "grnNumber")}
              <label className="form-field st-field">
                <span>Register Mode</span>
                <Input value="GoodsReturn" readOnly tabIndex={-1} />
              </label>
              {field("Received Date", "receivedDate", "date")}
              {field("Supplier Invoice Date", "supplierInvoiceDate", "date")}
              <div className="form-field st-field st-field-full">
                <div className="grpo-copy-btn-row">
                  <Button type="button" variant="secondary" className="st-panel-primary-btn" disabled={findMode} onClick={copyFromGRPO}>Copy From GRPO</Button>
                </div>
              </div>
              <div className="form-field st-field st-field-full">
                <div className="grpo-copy-btn-row">
                  <Button type="button" variant="primary" className="st-transport-trigger st-panel-primary-btn" onClick={() => setPopup("summary")}>
                    <Icon name="receipt" size={14} /><span>Tax &amp; Summary</span>
                  </Button>
                  <Button type="button" variant="primary" className={`st-transport-trigger st-panel-primary-btn${files.length ? " has-values" : ""}`} onClick={() => setPopup("attachments")}>
                    <Icon name="clipboard" size={14} /><span>Attachments{files.length ? ` (${files.length})` : ""}</span>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="modal-actions st-modal-actions">
          <Button type="button" variant="secondary" onClick={() => (findMode ? reset() : onCancel())}>Cancel <kbd className="st-kbd">F4</kbd></Button>
          <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
          <Button type="submit" disabled={saving}>
            <Icon name="check" size={16} /> {saving ? "Saving..." : findMode ? "Find" : "Add Goods Return"}{" "}
            <kbd className="st-kbd">{findMode ? "F3" : "F5"}</kbd>
          </Button>
        </div>
      </FormTabs>

      {serialItems && selectedSerialItem && (
        <SerialDialog
          items={serialItems}
          item={selectedSerialItem}
          serials={serialNumberData}
          picked={selectedSerialNumbers}
          setPicked={setSelectedSerialNumbers}
          loading={serialDetailsLoading}
          onSelectItem={(row) => void loadSerialDetails(row)}
          allocations={allocations}
          onUpdate={(key, serials) => setAllocations((current) => ({ ...current, [key]: serials }))}
          onClose={() => setSerialItems(null)}
        />
      )}

      {popup === "supplier" && (
        <Modal title="Supplier Details" subtitle="Address, GST, Mobile No and Ship From" onClose={() => setPopup(null)}>
          <div className="grpo-supplier-grid">
            {field("Mobile No", "phone")}
            {field("GST No", "gstNumber")}
            {field("Street", "street")}
            {field("Block", "block")}
            {field("City", "city")}
            {field("ZipCode", "zipCode")}
            <label className="form-field st-field st-field-full">
              <span>Ship From</span>
              <Select value={form.shipFrom} disabled={findMode || detailsLoading} onChange={(e) => void changeShipFrom(e.target.value)}>
                <option value="">
                  {detailsLoading ? "Loading Ship From..." : shipFromOptions.length ? "Select Ship From" : "No Ship From address"}
                </option>
                {[...new Set([form.shipFrom, ...shipFromOptions])].filter(Boolean).map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </label>
          </div>
        </Modal>
      )}

      {popup === "summary" && (
        <Modal title="Vendor Ref, Remarks & Tax Details" subtitle="Freight, discount, rounding and totals" onClose={() => setPopup(null)}>
          <div className="grpo-supplier-grid">
            {field("Vendor Ref.No", "vendorReference")}
            {field("Serial No", "serialNumber")}
            {readOnlyField("Total Before Discount", formatCurrency(subtotal))}
            <div className="form-field st-field">
              <label htmlFor="gret-freight">Freight</label>
              <div className="grpo-freight-wrap">
                <Button type="button" variant="primary" className="grpo-freight-more" aria-label="Freight details" disabled={findMode}
                  onClick={() => setFreightDraft(freightRows.length ? freightRows : [newFreight()])}>...</Button>
                <Input id="gret-freight" type="number" min="0" step="0.01" className="grpo-num-readonly" value={form.freight} disabled={findMode} onChange={(e) => set("freight", e.target.value)} />
              </div>
            </div>
            {field("Discount %", "discountPercent", "number")}
            {readOnlyField("Discount Amount", formatCurrency(discountAmount))}
            {field("Rounding", "rounding", "number")}
            {readOnlyField("Tax", formatCurrency(tax))}
            <label className="form-field st-field">
              <span>Indicator</span>
              <Select value={form.indicator} disabled={findMode} onChange={(e) => set("indicator", e.target.value)}>
                <option>Default</option><option>Information</option><option>Warning</option>
              </Select>
            </label>
            {field("Remarks", "remarks", "text", true)}
            <label className="form-field st-field st-field-full">
              <span>Total</span>
              <Input value={formatCurrency(total)} readOnly className="grpo-num-readonly grpo-total-highlight" />
            </label>
          </div>
        </Modal>
      )}

      {freightDraft && (
        <Modal
          title="Freight" subtitle="Add freight charges, tax codes, and amounts" nested
          className="st-transport-dialog grpo-freight-dialog" onClose={() => setFreightDraft(null)}
          footer={<>
            <Button type="button" variant="secondary" onClick={() => setFreightDraft([...freightDraft, newFreight()])}><Icon name="plus" size={13} /> Add Row</Button>
            <Button type="button" variant="secondary" onClick={() => setFreightDraft(null)}>CANCEL</Button>
            <Button type="button" onClick={() => {
              setFreightRows(freightDraft);
              set("freight", String(round(freightDraft.reduce((s, r) => s + num(r.netAmount), 0))));
              setFreightDraft(null);
            }}><Icon name="check" size={15} /> ADD</Button>
          </>}
        >
          <div className="st-serial-table-box">
            <table className="st-serial-table grpo-freight-table">
              <thead><tr><th>Delete</th><th>FreightName</th><th>Remarks</th><th>NetAmount</th><th>TaxCode</th><th>TaxAmount</th></tr></thead>
              <tbody>
                {freightDraft.map((row) => {
                  const edit = (patch: Partial<FreightRow>) => setFreightDraft(freightDraft.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
                  return (
                    <tr key={row.id}>
                      <td><button type="button" className="st-remove-btn" aria-label="Delete freight row" onClick={() => setFreightDraft(freightDraft.filter((r) => r.id !== row.id))}>×</button></td>
                      <td><Input className="st-grid-text-input" value={row.freightName} onChange={(e) => edit({ freightName: e.target.value })} /></td>
                      <td><Input className="st-grid-text-input" value={row.remarks} onChange={(e) => edit({ remarks: e.target.value })} /></td>
                      <td><Input type="number" min="0" step="0.01" className="st-grid-text-input grpo-grid-num-input" value={row.netAmount} onChange={(e) => edit({ netAmount: e.target.value })} /></td>
                      <td>
                        <Select className="st-grid-select" value={row.taxCode} onChange={(e) => edit({ taxCode: e.target.value })}>
                          {[...new Set([row.taxCode, ...taxCodes])].map((c) => <option key={c} value={c}>{c}</option>)}
                        </Select>
                      </td>
                      <td className="grpo-freight-tax-amt">{((num(row.netAmount) * codeRate(row.taxCode)) / 100).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {popup === "attachments" && (
        <Modal title="Attachments" subtitle="Browse or remove supporting documents" onClose={() => setPopup(null)}>
          <Input type="file" multiple disabled={findMode} onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
          <div className="st-serial-table-box" style={{ minHeight: 180 }}>
            <table className="st-serial-table">
              <thead><tr><th>File Name</th><th>Type</th><th>Delete</th></tr></thead>
              <tbody>
                {files.length === 0 && <tr><td colSpan={3} className="st-serial-empty">No attachments added yet.</td></tr>}
                {files.map((file, i) => (
                  <tr key={`${file.name}-${i}`}>
                    <td>{file.name}</td>
                    <td>{file.name.split(".").pop()?.toUpperCase()}</td>
                    <td><button type="button" className="st-remove-btn" aria-label={`Delete ${file.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {popup === "find" && (
        <Modal
          title="Find Goods Return" subtitle="Select a record and click OK to open it" className="st-find-dialog" onClose={() => setPopup(null)}
          footer={<>
            <Button type="button" variant="secondary" onClick={() => setPopup(null)}>Cancel</Button>
            <Button type="button" disabled={!selectedId} onClick={() => confirmFind()}><Icon name="check" size={15} /> OK</Button>
          </>}
        >
          <Input autoFocus placeholder="Search DocNum, supplier, serial..." value={findQuery}
            onChange={(e) => { setFindQuery(e.target.value); setSelectedId(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmFind(selectedId || findResults[0]?.id); } }} />
          <div className="st-serial-table-box">
            <table className="st-serial-table st-find-table">
              <thead><tr><th>Select</th><th>Doc No</th><th>Date</th><th>Supplier</th><th>Serial No</th><th>Total</th></tr></thead>
              <tbody>
                {findResults.length === 0 && <tr><td colSpan={6} className="st-serial-empty">No matching goods returns found.</td></tr>}
                {findResults.map((r) => (
                  <tr key={r.id} className={selectedId === r.id ? "is-selected" : undefined} onClick={() => setSelectedId(r.id)} onDoubleClick={() => confirmFind(r.id)}>
                    <td><input type="radio" className="st-serial-checkbox" checked={selectedId === r.id} onChange={() => setSelectedId(r.id)} /></td>
                    <td><strong>{r.id}</strong></td>
                    <td>{r.date}</td>
                    <td>{r.party}</td>
                    <td>{r.goodsReturn?.serialNumber || "-"}</td>
                    <td>{formatCurrency(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </form>
  );
}

