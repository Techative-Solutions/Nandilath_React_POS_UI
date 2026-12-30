// "use client";

// import { useMemo, useState, type FormEvent } from "react";
// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { FormTabs } from "@/components/ui/form-tabs";
// import { useToast } from "@/hooks/use-toast";
// import { formatCurrency } from "@/services/orders";
// import type {
//   APCreditNoteDetails,
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   GRPORow,
// } from "@/types/pos";

// type APCreditNoteFormProps = {
//   currentDate: string;
//   existingCreditNotes: BusinessTransaction[];
//   goodsReturns: BusinessTransaction[];
//   onCancel: () => void;
//   onFindCreditNote: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const suppliers = [
//   { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", city: "Kochi", zipCode: "682001" },
//   { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", city: "Ernakulam", zipCode: "682011" },
//   { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", city: "Thrissur", zipCode: "680001" },
// ];

// const products = [
//   { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
//   { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
//   { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
//   { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
//   { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
// ];

// function numeric(value: string) {
//   const parsed = Number(value);
//   return Number.isFinite(parsed) ? parsed : 0;
// }

// export function APCreditNoteForm({
//   currentDate,
//   existingCreditNotes,
//   goodsReturns,
//   onCancel,
//   onFindCreditNote,
//   onSave,
// }: APCreditNoteFormProps) {
//   const { notify } = useToast();
//   const [supplierName, setSupplierName] = useState("");
//   const [supplierCode, setSupplierCode] = useState("");
//   const [phone, setPhone] = useState("");
//   const [street, setStreet] = useState("");
//   const [block, setBlock] = useState("");
//   const [city, setCity] = useState("");
//   const [zipCode, setZipCode] = useState("");
//   const [shipFrom, setShipFrom] = useState("Main");
//   const [receivedDate, setReceivedDate] = useState(currentDate);
//   const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
//   const [transactionType, setTransactionType] = useState<APCreditNoteDetails["transactionType"]>("GST Tax Invoice");
//   const [gstNumber, setGstNumber] = useState("");
//   const [serialNumber, setSerialNumber] = useState("");
//   const [itemCode, setItemCode] = useState("");
//   const [itemSearch, setItemSearch] = useState("");
//   const [itemQuantity, setItemQuantity] = useState("1");
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [vendorReference, setVendorReference] = useState("");
//   const [indicator, setIndicator] = useState<APCreditNoteDetails["indicator"]>("Default");
//   const [remarks, setRemarks] = useState("");
//   const [freight, setFreight] = useState("0");
//   const [discountPercent, setDiscountPercent] = useState("0");
//   const [rounding, setRounding] = useState("0");
//   const [eInvoice, setEInvoice] = useState(false);
//   const [searchNumber, setSearchNumber] = useState("");
//   const [saving, setSaving] = useState(false);

//   const matchingProducts = useMemo(() => {
//     const query = itemSearch.trim().toLowerCase();
//     return products.filter((product) =>
//       !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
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
//     const supplier = suppliers.find((item) => item.name.toLowerCase() === name.trim().toLowerCase());
//     if (!supplier) return;
//     setSupplierCode(supplier.code);
//     setPhone(supplier.phone);
//     setStreet(supplier.street);
//     setBlock("");
//     setCity(supplier.city);
//     setZipCode(supplier.zipCode);
//   }

//   function addItem() {
//     const product = products.find((item) => item.code === itemCode) ??
//       products.find((item) => item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
//         item.name.toLowerCase() === itemSearch.trim().toLowerCase());
//     const quantity = Number(itemQuantity);
//     if (!product) {
//       notify("Select an item from the demo item catalog.");
//       return;
//     }
//     if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
//       notify("Enter a valid credit note quantity.");
//       return;
//     }
//     if (rows.length >= 50) {
//       notify("An AP credit note can contain at most 50 item rows.");
//       return;
//     }
//     setRows((current) => [...current, {
//       lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
//       itemCode: product.code,
//       itemName: product.name,
//       quantity,
//       unitCost: product.cost,
//       taxCode: product.taxCode,
//       warehouse: shipFrom,
//     }]);
//     setItemCode("");
//     setItemSearch("");
//     setItemQuantity("1");
//   }

//   function copyFromGoodsReturn() {
//     const source = goodsReturns.find((record) => record.goodsReturn?.rows.length);
//     if (!source?.goodsReturn) {
//       notify("No saved Goods Return item rows are available to copy.");
//       return;
//     }
//     setRows(source.goodsReturn.rows.map((row) => ({ ...row })));
//     setSupplierName(source.party);
//     setSupplierCode(source.goodsReturn.supplierCode);
//     setPhone(source.goodsReturn.phone);
//     setStreet(source.goodsReturn.street);
//     setBlock(source.goodsReturn.block);
//     setCity(source.goodsReturn.city);
//     setZipCode(source.goodsReturn.zipCode);
//     setShipFrom(source.goodsReturn.shipFrom);
//     setGstNumber(source.goodsReturn.gstNumber);
//     setSupplierInvoiceDate(source.goodsReturn.supplierInvoiceDate);
//     setVendorReference(source.goodsReturn.vendorReference || source.reference);
//     setIndicator(source.goodsReturn.indicator);
//     notify(`Copied supplier and item details from ${source.id}.`);
//   }

//   function copyFromDeliverySheet() {
//     notify("Delivery Sheet records are not available in this workspace yet.");
//   }

//   function createSerial() {
//     setSerialNumber(`APCN-${currentDate.replace(/-/g, "")}-${String(existingCreditNotes.length + 1).padStart(3, "0")}`);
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
//       notify("Add credit note items and check each item code, quantity, and unit cost.");
//       return;
//     }
//     if (subtotal <= 0 || total <= 0 || subtotal > 1_000_000_000) {
//       notify("Enter a valid credit note amount.");
//       return;
//     }
//     if (
//       numeric(discountPercent) < 0 || numeric(discountPercent) > 100 ||
//       numeric(freight) < 0 || Math.abs(numeric(rounding)) > 100_000
//     ) {
//       notify("Check freight, discount, and rounding values.");
//       return;
//     }

//     const apCreditNote: APCreditNoteDetails = {
//       supplierCode: supplierCode.trim(),
//       phone: phone.trim(),
//       street: street.trim(),
//       block: block.trim(),
//       city: city.trim(),
//       zipCode: zipCode.trim(),
//       shipFrom,
//       serialNumber: serialNumber.trim(),
//       gstNumber: gstNumber.trim(),
//       receivedDate,
//       supplierInvoiceDate,
//       registerMode: "APCreditNote",
//       transactionType,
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
//       indicator,
//       eInvoice,
//     };
//     const input: CreateBusinessTransactionInput = {
//       party: supplierName.trim(),
//       amount: total,
//       date: receivedDate,
//       reference: vendorReference.trim() || serialNumber.trim() || "AP Credit Note",
//       details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//       apCreditNote,
//     };

//     setSaving(true);
//     try {
//       await onSave(input);
//     } finally {
//       setSaving(false);
//     }
//   }

//   function searchCreditNote() {
//     const query = searchNumber.trim().toLowerCase();
//     if (!query) {
//       notify("Enter an AP credit note number to search.");
//       return;
//     }
//     const record = existingCreditNotes.find((item) =>
//       item.id.toLowerCase() === query ||
//       item.apCreditNote?.serialNumber.toLowerCase() === query ||
//       item.reference.toLowerCase() === query,
//     );
//     if (!record) {
//       notify("No AP credit note found with that number.");
//       return;
//     }
//     onFindCreditNote(record);
//   }

//   return (
//     <form noValidate className="grpo-form" onSubmit={submit}>
//       <FormTabs>
//       <section className="grpo-section">
//         <h3>Supplier and credit note details</h3>
//         <div className="grpo-fields">
//           <label className="form-field"><span>Supplier code</span><Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} /></label>
//           <label className="form-field">
//             <span>Name</span>
//             <Input list="ap-credit-note-suppliers" value={supplierName} onChange={(event) => selectSupplier(event.target.value)} maxLength={100} required />
//             <datalist id="ap-credit-note-suppliers">{suppliers.map((supplier) => <option key={supplier.code} value={supplier.name} />)}</datalist>
//           </label>
//           <label className="form-field"><span>Mobile no.</span><Input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} /></label>
//           <label className="form-field"><span>Street</span><Input value={street} onChange={(event) => setStreet(event.target.value)} maxLength={100} /></label>
//           <label className="form-field"><span>Block</span><Input value={block} onChange={(event) => setBlock(event.target.value)} maxLength={100} /></label>
//           <label className="form-field"><span>City</span><Input value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} /></label>
//           <label className="form-field"><span>ZIP code</span><Input value={zipCode} onChange={(event) => setZipCode(event.target.value)} maxLength={20} /></label>
//           <label className="form-field"><span>Ship from</span><Select value={shipFrom} onChange={(event) => setShipFrom(event.target.value)}><option>Main</option><option>Branch</option><option>Supplier warehouse</option></Select></label>
//           <label className="form-field"><span>Document no.</span><Input value="Generated on save" readOnly /></label>
//           <label className="form-field"><span>Received date</span><Input type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} required /></label>
//           <label className="form-field"><span>Supplier invoice date</span><Input type="date" value={supplierInvoiceDate} onChange={(event) => setSupplierInvoiceDate(event.target.value)} required /></label>
//           <label className="form-field"><span>Transaction type</span><Select value={transactionType} onChange={(event) => setTransactionType(event.target.value as APCreditNoteDetails["transactionType"])}><option>GST Tax Invoice</option><option>Bill of Supply</option><option>Export Invoice</option></Select></label>
//           <label className="form-field"><span>GST no.</span><Input value={gstNumber} onChange={(event) => setGstNumber(event.target.value)} maxLength={20} /></label>
//           <label className="form-field"><span>Serial no.</span><span className="grpo-serial-control"><Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} /><Button type="button" variant="secondary" onClick={createSerial}>Serial</Button></span></label>
//           <label className="form-field"><span>Register mode</span><Input value="APCreditNote" readOnly /></label>
//         </div>
//       </section>

//       <section className="grpo-section">
//         <div className="grpo-item-entry">
//           <label className="form-field"><span>Choose from</span><Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}><option value="">Item</option>{products.map((product) => <option key={product.code} value={product.code}>{product.code} · {product.name}</option>)}</Select></label>
//           <label className="form-field"><span>Find item</span><Input list="ap-credit-note-items" value={itemSearch} onChange={(event) => setItemSearch(event.target.value)} placeholder="Search item code or name" /><datalist id="ap-credit-note-items">{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.name}</option>)}</datalist></label>
//           <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" step="0.01" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} /></label>
//           <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
//           <label className="form-field"><span>Total qty</span><Input value={totalQuantity} readOnly /></label>
//         </div>
//         <div className="grpo-table-scroll">
//           <table className="grpo-table">
//             <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th><th>Unit cost</th><th>Tax code</th><th>Warehouse</th><th>Line total</th></tr></thead>
//             <tbody>
//               {rows.map((row) => (
//                 <tr key={row.lineId}>
//                   <td><Button variant="plain" aria-label={`Delete credit note item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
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
//               {!rows.length && <tr><td colSpan={9} className="grpo-empty-row">Select items above or copy from a Goods Return.</td></tr>}
//             </tbody>
//           </table>
//         </div>
//       </section>

//       <div className="grpo-bottom-grid">
//         <section className="grpo-section grpo-reference-fields">
//           <label className="form-field"><span>Vendor ref. no.</span><Input value={vendorReference} onChange={(event) => setVendorReference(event.target.value)} maxLength={100} /></label>
//           <label className="form-field"><span>Indicator</span><Select value={indicator} onChange={(event) => setIndicator(event.target.value as APCreditNoteDetails["indicator"])}><option>Default</option><option>Information</option><option>Warning</option></Select></label>
//           <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} maxLength={500} /></label>
//         </section>
//         <section className="grpo-section grpo-totals">
//           <h3>Amount summary</h3>
//           <div className="grpo-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
//           <label className="form-field"><span>Freight</span><Input type="number" min="0" max="1000000000" step="0.01" value={freight} onChange={(event) => setFreight(event.target.value)} /></label>
//           <div className="grpo-discount-row"><label className="form-field"><span>Discount %</span><Input type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} /></label><label className="form-field"><span>Discount amount</span><Input value={formatCurrency(discountAmount)} readOnly /></label></div>
//           <label className="form-field"><span>Rounding</span><Input type="number" min="-100000" max="100000" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} /></label>
//           <label className="form-field"><span>Tax amount</span><Input value={formatCurrency(tax)} readOnly /></label>
//           <div className="grpo-grand-total"><span>Credit note total</span><strong>{formatCurrency(total)}</strong></div>
//         </section>
//       </div>

//       <div className="grpo-actions ap-credit-note-actions">
//         <label className="form-field ap-credit-note-einvoice"><span>E-Invoice</span><Input type="checkbox" checked={eInvoice} onChange={(event) => setEInvoice(event.target.checked)} /></label>
//         <Button type="button" variant="secondary" onClick={copyFromDeliverySheet}>Copy from DS</Button>
//         <Button type="button" variant="secondary" onClick={copyFromGoodsReturn}>Copy from GReturn</Button>
//         <label className="form-field"><span>Search AP credit note</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="APCN-2026-0001" /></label>
//         <Button type="button" variant="secondary" onClick={searchCreditNote}><Icon name="search" size={15} /> Search</Button>
//         <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
//       </div>
//       <div className="modal-actions">
//         <Button variant="secondary" onClick={onCancel}>Cancel</Button>
//         <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add AP Credit Note"}</Button>
//       </div>
//       </FormTabs>
//     </form>
//   );
// }

// "use client";

// import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { formatCurrency } from "@/services/orders";
// import type {
//   APCreditNoteDetails,
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   GRPORow,
// } from "@/types/pos";

// type APCreditNoteFormProps = {
//   currentDate: string;
//   existingCreditNotes: BusinessTransaction[];
//   goodsReturns: BusinessTransaction[];
//   onCancel: () => void;
//   onFindCreditNote: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const suppliers = [
//   { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", city: "Kochi", zipCode: "682001" },
//   { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", city: "Ernakulam", zipCode: "682011" },
//   { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", city: "Thrissur", zipCode: "680001" },
// ];

// const products = [
//   { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
//   { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
//   { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
//   { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
//   { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
// ];

// function numeric(value: string) {
//   const parsed = Number(value);
//   return Number.isFinite(parsed) ? parsed : 0;
// }

// export function APCreditNoteForm({
//   currentDate,
//   existingCreditNotes,
//   goodsReturns,
//   onCancel,
//   onFindCreditNote,
//   onSave,
// }: APCreditNoteFormProps) {
//   const { notify } = useToast();
//   const [supplierName, setSupplierName] = useState("");
//   const [supplierCode, setSupplierCode] = useState("");
//   const [phone, setPhone] = useState("");
//   const [street, setStreet] = useState("");
//   const [block, setBlock] = useState("");
//   const [city, setCity] = useState("");
//   const [zipCode, setZipCode] = useState("");
//   const [shipFrom, setShipFrom] = useState("Main");
//   const [receivedDate, setReceivedDate] = useState(currentDate);
//   const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
//   const [transactionType, setTransactionType] =
//     useState<APCreditNoteDetails["transactionType"]>("GST Tax Invoice");
//   const [gstNumber, setGstNumber] = useState("");
//   const [serialNumber, setSerialNumber] = useState("");
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemCode, setItemCode] = useState("");
//   const [itemSearch, setItemSearch] = useState("");
//   const [itemQuantity, setItemQuantity] = useState("1");
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [vendorReference, setVendorReference] = useState("");
//   const [indicator, setIndicator] =
//     useState<APCreditNoteDetails["indicator"]>("Default");
//   const [remarks, setRemarks] = useState("");
//   const [freight, setFreight] = useState("0");
//   const [discountPercent, setDiscountPercent] = useState("0");
//   const [rounding, setRounding] = useState("0");
//   const [eInvoice, setEInvoice] = useState<string>("");
//   const [searchNumber, setSearchNumber] = useState("");
//   const [saving, setSaving] = useState(false);
//   const shellRef = useRef<HTMLFormElement>(null);

//   useEffect(() => {
//     const fit = () => {
//       const el = shellRef.current;
//       if (el) el.style.height = `${window.innerHeight - el.getBoundingClientRect().top}px`;
//     };
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);
//   const [series, setSeries] = useState("");

//   const matchingProducts = useMemo(() => {
//     const query = itemSearch.trim().toLowerCase();
//     return products.filter(
//       (product) =>
//         !query ||
//         [product.code, product.name].some((value) =>
//           value.toLowerCase().includes(query),
//         ),
//     );
//   }, [itemSearch]);

//   const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
//   const subtotal =
//     Math.round(
//       rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100,
//     ) / 100;
//   const discountAmount =
//     Math.round(subtotal * numeric(discountPercent)) / 100;
//   const tax =
//     Math.round(
//       rows.reduce((sum, row) => {
//         const rate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
//         return (
//           sum +
//           (row.quantity *
//             row.unitCost *
//             (1 - numeric(discountPercent) / 100) *
//             rate) /
//             100
//         );
//       }, 0) * 100,
//     ) / 100;
//   const total =
//     Math.round(
//       (subtotal - discountAmount + numeric(freight) + numeric(rounding) + tax) *
//         100,
//     ) / 100;

//   function selectSupplier(name: string) {
//     setSupplierName(name);
//     const supplier = suppliers.find(
//       (item) => item.name.toLowerCase() === name.trim().toLowerCase(),
//     );
//     if (!supplier) return;
//     setSupplierCode(supplier.code);
//     setPhone(supplier.phone);
//     setStreet(supplier.street);
//     setBlock("");
//     setCity(supplier.city);
//     setZipCode(supplier.zipCode);
//   }

//   function addItem() {
//     const product =
//       products.find((item) => item.code === itemCode) ??
//       products.find(
//         (item) =>
//           item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
//           item.name.toLowerCase() === itemSearch.trim().toLowerCase(),
//       );
//     const quantity = Number(itemQuantity);
//     if (!product) {
//       notify("Select an item from the demo item catalog.");
//       return;
//     }
//     if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
//       notify("Enter a valid credit note quantity.");
//       return;
//     }
//     if (rows.length >= 50) {
//       notify("An AP credit note can contain at most 50 item rows.");
//       return;
//     }
//     setRows((current) => [
//       ...current,
//       {
//         lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
//         itemCode: product.code,
//         itemName: product.name,
//         quantity,
//         unitCost: product.cost,
//         taxCode: product.taxCode,
//         warehouse: shipFrom,
//       },
//     ]);
//     setItemCode("");
//     setItemSearch("");
//     setItemQuantity("1");
//   }

//   function copyFromGoodsReturn() {
//     const source = goodsReturns.find((record) => record.goodsReturn?.rows.length);
//     if (!source?.goodsReturn) {
//       notify("No saved Goods Return item rows are available to copy.");
//       return;
//     }
//     setRows(source.goodsReturn.rows.map((row) => ({ ...row })));
//     setSupplierName(source.party);
//     setSupplierCode(source.goodsReturn.supplierCode);
//     setPhone(source.goodsReturn.phone);
//     setStreet(source.goodsReturn.street);
//     setBlock(source.goodsReturn.block);
//     setCity(source.goodsReturn.city);
//     setZipCode(source.goodsReturn.zipCode);
//     setShipFrom(source.goodsReturn.shipFrom);
//     setGstNumber(source.goodsReturn.gstNumber);
//     setSupplierInvoiceDate(source.goodsReturn.supplierInvoiceDate);
//     setVendorReference(source.goodsReturn.vendorReference || source.reference);
//     setIndicator(source.goodsReturn.indicator);
//     notify(`Copied supplier and item details from ${source.id}.`);
//   }

//   function copyFromDeliverySheet() {
//     notify("Delivery Sheet records are not available in this workspace yet.");
//   }

//   function createSerial() {
//     setSerialNumber(
//       `APCN-${currentDate.replace(/-/g, "")}-${String(
//         existingCreditNotes.length + 1,
//       ).padStart(3, "0")}`,
//     );
//   }

//   function searchCreditNote() {
//     const query = searchNumber.trim().toLowerCase();
//     if (!query) {
//       notify("Enter an AP credit note number to search.");
//       return;
//     }
//     const record = existingCreditNotes.find(
//       (item) =>
//         item.id.toLowerCase() === query ||
//         item.apCreditNote?.serialNumber.toLowerCase() === query ||
//         item.reference.toLowerCase() === query,
//     );
//     if (!record) {
//       notify("No AP credit note found with that number.");
//       return;
//     }
//     onFindCreditNote(record);
//   }

//   async function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     if (supplierName.trim().length < 2) {
//       notify("Enter a supplier name.");
//       return;
//     }
//     if (
//       !rows.length ||
//       rows.some(
//         (row) =>
//           !row.itemCode.trim() ||
//           !row.itemName.trim() ||
//           !Number.isFinite(row.quantity) ||
//           row.quantity <= 0 ||
//           !Number.isFinite(row.unitCost) ||
//           row.unitCost < 0,
//       )
//     ) {
//       notify("Add credit note items and check each item code, quantity, and unit cost.");
//       return;
//     }
//     if (subtotal <= 0 || total <= 0 || subtotal > 1_000_000_000) {
//       notify("Enter a valid credit note amount.");
//       return;
//     }
//     if (
//       numeric(discountPercent) < 0 ||
//       numeric(discountPercent) > 100 ||
//       numeric(freight) < 0 ||
//       Math.abs(numeric(rounding)) > 100_000
//     ) {
//       notify("Check freight, discount, and rounding values.");
//       return;
//     }

//     const apCreditNote: APCreditNoteDetails = {
//       supplierCode: supplierCode.trim(),
//       phone: phone.trim(),
//       street: street.trim(),
//       block: block.trim(),
//       city: city.trim(),
//       zipCode: zipCode.trim(),
//       shipFrom,
//       serialNumber: serialNumber.trim(),
//       gstNumber: gstNumber.trim(),
//       receivedDate,
//       supplierInvoiceDate,
//       registerMode: "APCreditNote",
//       transactionType,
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
//       indicator,
//       eInvoice: Boolean(eInvoice && eInvoice !== "Disabled"),
//     };

//     const input: CreateBusinessTransactionInput = {
//       party: supplierName.trim(),
//       amount: total,
//       date: receivedDate,
//       reference: vendorReference.trim() || serialNumber.trim() || "AP Credit Note",
//       details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//       apCreditNote,
//     };

//     setSaving(true);
//     try {
//       await onSave(input);
//     } finally {
//       setSaving(false);
//     }
//   }

//   return (
//     <form ref={shellRef} noValidate className="apcn-shell" onSubmit={submit}>
//       {/* TOP BAR */}
//       <div className="apcn-topbar">
//         <div className="apcn-topbar-group">
//           <span className="apcn-pill">MODE: APCreditNote</span>
//           <span className="apcn-pill">{transactionType}</span>
//           <Button type="button" variant="secondary" onClick={() => window.print()}>
//             <Icon name="receipt" size={14} /> Print
//           </Button>
//           <Button type="button" variant="secondary" onClick={createSerial}>
//             Serial
//           </Button>
//         </div>

//         <div className="apcn-topbar-group">
//           <span className="apcn-stat">Items <strong>{rows.length}</strong></span>
//           <span className="apcn-stat">Total Qty <strong>{totalQuantity}</strong></span>
//           <div className="apcn-search-wrap">
//             <Input
//               value={searchNumber}
//               onChange={(event) => setSearchNumber(event.target.value)}
//               placeholder="Search APCN no."
//             />
//           </div>
//         </div>
//       </div>

//       {/* MAIN TWO-COLUMN SPLIT */}
//       <div className="apcn-grid">
//         {/* LEFT: ITEMS + REFERENCE STRIP */}
//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge"><Icon name="grid" size={13} /></span>
//               Credit note items
//             </span>
//             <div className="apcn-topbar-group">
//               <span className="apcn-stat">Lines <strong>{rows.length}</strong></span>
//               <span className="apcn-stat">Total Qty <strong>{totalQuantity}</strong></span>
//             </div>
//           </div>

//          <div className="apcn-item-entry">
//   <label className="apcn-field apcn-choose">
//     <span>Choose From</span>
//     <Select value={chooseFrom} onChange={(e) => setChooseFrom(e.target.value)}>
//       <option value="Item">Item</option>
//       <option value="GReturn">GReturn</option>
//     </Select>
//   </label>

//   <label className="apcn-field apcn-find">
//     <span>Find Item</span>
//     <Input
//       list="apcn-items"
//       value={itemSearch}
//       placeholder="Search item code or name"
//       onChange={(e) => {
//         setItemSearch(e.target.value);
//         setItemCode(e.target.value);
//       }}
//       onKeyDown={(e) => {
//         if (e.key === "Enter") {
//           e.preventDefault();
//           addItem();
//         }
//       }}
//     />
//     <datalist id="apcn-items">
//       {matchingProducts.map((p) => (
//         <option key={p.code} value={p.code}>{p.name}</option>
//       ))}
//     </datalist>
//   </label>

//   <label className="apcn-field apcn-qty">
//     <span>Qty</span>
//     <Input
//       type="number"
//       min="0.01"
//       step="0.01"
//       value={itemQuantity}
//       onChange={(e) => setItemQuantity(e.target.value)}
//     />
//   </label>

//   <Button type="button" onClick={addItem}>
//     <Icon name="plus" size={14} /> Add
//   </Button>
// </div>

//           <div className="apcn-table-wrap">
//             <table className="apcn-table">
//               <thead>
//                 <tr>
//                   <th>DELETE</th>
//                   <th>LINE ID</th>
//                   <th>ITEM CODE</th>
//                   <th>ITEM NAME</th>
//                   <th>QTY</th>
//                   <th>UNIT COST</th>
//                   <th>TAX CODE</th>
//                   <th>WAREHOUSE</th>
//                   <th>TOTAL</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {rows.map((row) => (
//                   <tr key={row.lineId}>
//                     <td>
//                       <Button
//                         type="button"
//                         variant="plain"
//                         aria-label={`Delete ${row.itemName}`}
//                         onClick={() =>
//                           setRows((cur) => cur.filter((i) => i.lineId !== row.lineId))
//                         }
//                       >
//                         <Icon name="close" size={14} />
//                       </Button>
//                     </td>
//                     <td>{row.lineId}</td>
//                     <td>
//                       <Input
//                         value={row.itemCode}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, itemCode: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                         maxLength={50}
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         value={row.itemName}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, itemName: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                         maxLength={120}
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         type="number"
//                         min="0.01"
//                         step="0.01"
//                         value={row.quantity}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, quantity: Number(e.target.value) || 0 }
//                                 : i,
//                             ),
//                           )
//                         }
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         type="number"
//                         min="0"
//                         step="0.01"
//                         value={row.unitCost}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, unitCost: Number(e.target.value) || 0 }
//                                 : i,
//                             ),
//                           )
//                         }
//                       />
//                     </td>
//                     <td>
//                       <Select
//                         value={row.taxCode}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, taxCode: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                       >
//                         <option>GST 0%</option>
//                         <option>GST 5%</option>
//                         <option>GST 12%</option>
//                         <option>GST 18%</option>
//                         <option>GST 28%</option>
//                       </Select>
//                     </td>
//                     <td>
//                       <Select
//                         value={row.warehouse}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, warehouse: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                       >
//                         <option>Main</option>
//                         <option>Branch</option>
//                         <option>Supplier warehouse</option>
//                       </Select>
//                     </td>
//                     <td className="apcn-num">
//                       {formatCurrency(row.quantity * row.unitCost)}
//                     </td>
//                   </tr>
//                 ))}
//                 {!rows.length && (
//                   <tr>
//                     <td colSpan={9} className="apcn-empty">
//                       Search and select an item to load item details, or copy from a Goods Return.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </section>

//         {/* RIGHT: SUPPLIER, DOCUMENT & TOTALS */}
//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge"><Icon name="box" size={13} /></span>
//               Supplier &amp; document details
//             </span>
//           </div>

//           <div className="apcn-right-body">
//             <div className="apcn-meta-grid">
//          <label className="apcn-field">
//   <span>DocNum</span>
//   <div className="apcn-pair">
//     <Select value={series} onChange={(e) => setSeries(e.target.value)}>
//       <option value="">Select</option>
//     </Select>
//     <Input
//       value={searchNumber}
//       onChange={(e) => setSearchNumber(e.target.value)}
//       onKeyDown={(e) => {
//         if (e.key === "Enter") {
//           e.preventDefault();
//           searchCreditNote();
//         }
//       }}
//     />
//   </div>
// </label>
//               <label className="apcn-field">
//                 <span>Register Mode</span>
//                 <Input value="APCreditNote" readOnly />
//               </label>

//               <label className="apcn-field">
//                 <span>Supplier Code</span>
//                 <Input
//                   value={supplierCode}
//                   onChange={(e) => setSupplierCode(e.target.value)}
//                   maxLength={50}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Name</span>
//                 <Input
//                   list="apcn-suppliers"
//                   value={supplierName}
//                   onChange={(e) => selectSupplier(e.target.value)}
//                   maxLength={100}
//                   required
//                 />
//                 <datalist id="apcn-suppliers">
//                   {suppliers.map((s) => (
//                     <option key={s.code} value={s.name} />
//                   ))}
//                 </datalist>
//               </label>

//               <label className="apcn-field">
//                 <span>Mobile No</span>
//                 <Input
//                   value={phone}
//                   onChange={(e) => setPhone(e.target.value)}
//                   maxLength={30}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Ship From</span>
//                 <Select value={shipFrom} onChange={(e) => setShipFrom(e.target.value)}>
//                   <option>Main</option>
//                   <option>Branch</option>
//                   <option>Supplier warehouse</option>
//                 </Select>
//               </label>

//               <label className="apcn-field">
//                 <span>Street</span>
//                 <Input
//                   value={street}
//                   onChange={(e) => setStreet(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Block</span>
//                 <Input
//                   value={block}
//                   onChange={(e) => setBlock(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>City</span>
//                 <Input
//                   value={city}
//                   onChange={(e) => setCity(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>ZipCode</span>
//                 <Input
//                   value={zipCode}
//                   onChange={(e) => setZipCode(e.target.value)}
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Received Date</span>
//                 <Input
//                   type="date"
//                   value={receivedDate}
//                   onChange={(e) => setReceivedDate(e.target.value)}
//                   required
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Supplier Invoice Date</span>
//                 <Input
//                   type="date"
//                   value={supplierInvoiceDate}
//                   onChange={(e) => setSupplierInvoiceDate(e.target.value)}
//                   required
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Trans. Type</span>
//                 <Select
//                   value={transactionType}
//                   onChange={(e) =>
//                     setTransactionType(
//                       e.target.value as APCreditNoteDetails["transactionType"],
//                     )
//                   }
//                 >
//                   <option>GST Tax Invoice</option>
//                   <option>Bill of Supply</option>
//                   <option>Export Invoice</option>
//                 </Select>
//               </label>
//               <label className="apcn-field">
//                 <span>GST No</span>
//                 <Input
//                   value={gstNumber}
//                   onChange={(e) => setGstNumber(e.target.value)}
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field apcn-span-2">
//                 <span>Serial No</span>
//                 <div className="apcn-pair">
//                   <Input
//                     value={serialNumber}
//                     onChange={(e) => setSerialNumber(e.target.value)}
//                     maxLength={50}
//                   />
//                   <Button type="button" variant="secondary" onClick={createSerial}>
//                     Serial
//                   </Button>
//                 </div>
//               </label>
//             <label className="apcn-field">
//               <span>Vendor Ref.No</span>
//               <Input
//                 value={vendorReference}
//                 onChange={(e) => setVendorReference(e.target.value)}
//                 maxLength={100}
//               />
//             </label>
//             <label className="apcn-field">
//               <span>Indicator</span>
//               <Select
//                 value={indicator}
//                 onChange={(e) =>
//                   setIndicator(e.target.value as APCreditNoteDetails["indicator"])
//                 }
//               >
//                 <option>Default</option>
//                 <option>Information</option>
//                 <option>Warning</option>
//               </Select>
//             </label>
//             <label className="apcn-field">
//               <span>Remarks</span>
//               <Input
//                 value={remarks}
//                 onChange={(e) => setRemarks(e.target.value)}
//                 maxLength={500}
//                 placeholder="Enter remarks"
//               />
//             </label>
//             </div>

//             <div className="apcn-amounts">
//             <label className="apcn-field">
//               <span>Total Before Discount</span>
//               <Input value={formatCurrency(subtotal)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Freight</span>
//               <Input type="number" step="0.01" min="0" value={freight} onChange={(e) => setFreight(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Discount (%)</span>
//               <Input type="number" step="0.01" min="0" max="100" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Discount Amount</span>
//               <Input value={formatCurrency(discountAmount)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Rounding</span>
//               <Input type="number" step="0.01" value={rounding} onChange={(e) => setRounding(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Tax</span>
//               <Input value={formatCurrency(tax)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly />
//             </label>
//           </div>
//           </div>
//         </section>
//       </div>
// {/* BOTTOM ACTIONS */}
// <div className="apcn-actions">
//   <div className="apcn-actions-right">
//     <label className="apcn-einvoice">
//       <span>E-Invoice</span>
//       <Select value={eInvoice} onChange={(e) => setEInvoice(e.target.value)}>
//         <option value="">Select</option>
//         <option value="Enabled">Enabled</option>
//         <option value="Disabled">Disabled</option>
//         <option value="Pending">Pending</option>
//         <option value="Generated">Generated</option>
//       </Select>
//     </label>
//     <button type="button" className="apcn-btn" onClick={copyFromDeliverySheet}>
//       Copy From DS
//     </button>
//     <button type="button" className="apcn-btn" onClick={copyFromGoodsReturn}>
//       Copy From GReturn
//     </button>
//   </div>
//   <div className="apcn-actions-left">
//     <button type="submit" className="apcn-btn" disabled={saving}>
//       {saving ? "Saving..." : "ADD"}
//     </button>
//     <button type="button" className="apcn-btn" onClick={onCancel}>
//       CANCEL
//     </button>
//     <button type="button" className="apcn-btn" onClick={searchCreditNote}>
//       SEARCH
//     </button>
//   </div>
// </div>
      

      
//     </form>
//   );
// }
// Change the port to match your API.
// "use client";

// import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { formatCurrency } from "@/services/orders";
// import type {
//   APCreditNoteDetails,
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   GRPORow,
// } from "@/types/pos";
// import {
//   searchSuppliers,
//   getSupplierDetails,
//   getShipFromList,
//   type SupplierSearchResult,
// } from "@/services/ap-credit-note-api";

// type APCreditNoteFormProps = {
//   currentDate: string;
//   existingCreditNotes: BusinessTransaction[];
//   goodsReturns: BusinessTransaction[];
//   onCancel: () => void;
//   onFindCreditNote: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
// };

// const suppliers = [
//   { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", city: "Kochi", zipCode: "682001" },
//   { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", city: "Ernakulam", zipCode: "682011" },
//   { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", city: "Thrissur", zipCode: "680001" },
// ];

// const products = [
//   { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
//   { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
//   { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
//   { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
//   { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
// ];

// // Replace with the logged-in user's ID.
// const USER_ID = "YOUR_USER_ID";
// const fixedWarehouses = ["Main", "Branch", "Supplier warehouse"];

// function numeric(value: string) {
//   const parsed = Number(value);
//   return Number.isFinite(parsed) ? parsed : 0;
// }

// export function APCreditNoteForm({
//   currentDate,
//   existingCreditNotes,
//   goodsReturns,
//   onCancel,
//   onFindCreditNote,
//   onSave,
// }: APCreditNoteFormProps) {
//   const { notify } = useToast();
//   const [supplierName, setSupplierName] = useState("");
//   const [supplierCode, setSupplierCode] = useState("");
//   const [phone, setPhone] = useState("");
//   const [street, setStreet] = useState("");
//   const [block, setBlock] = useState("");
//   const [city, setCity] = useState("");
//   const [zipCode, setZipCode] = useState("");
//   const [shipFrom, setShipFrom] = useState("Main");
//   const [receivedDate, setReceivedDate] = useState(currentDate);
//   const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
//   const [transactionType, setTransactionType] =
//     useState<APCreditNoteDetails["transactionType"]>("GST Tax Invoice");
//   const [gstNumber, setGstNumber] = useState("");
//   const [serialNumber, setSerialNumber] = useState("");
//   const [chooseFrom, setChooseFrom] = useState("Item");
//   const [itemCode, setItemCode] = useState("");
//   const [itemSearch, setItemSearch] = useState("");
//   const [itemQuantity, setItemQuantity] = useState("1");
//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [vendorReference, setVendorReference] = useState("");
//   const [indicator, setIndicator] =
//     useState<APCreditNoteDetails["indicator"]>("Default");
//   const [remarks, setRemarks] = useState("");
//   const [freight, setFreight] = useState("0");
//   const [discountPercent, setDiscountPercent] = useState("0");
//   const [rounding, setRounding] = useState("0");
//   const [eInvoice, setEInvoice] = useState<string>("");
//   const [searchNumber, setSearchNumber] = useState("");
//   const [saving, setSaving] = useState(false);
//   const shellRef = useRef<HTMLFormElement>(null);

//   useEffect(() => {
//     const fit = () => {
//       const el = shellRef.current;
//       if (el) el.style.height = `${window.innerHeight - el.getBoundingClientRect().top}px`;
//     };
//     fit();
//     window.addEventListener("resize", fit);
//     return () => window.removeEventListener("resize", fit);
//   }, []);
//   const [series, setSeries] = useState("");

//   // Backend data
//   const [supplierOptions, setSupplierOptions] = useState<SupplierSearchResult[]>([]);
//   const [shipFromList, setShipFromList] = useState<string[]>([]);
//   const latestSupplier = useRef("");

//   useEffect(() => {
//     const text = supplierName.trim();
//     if (text.length < 2) return;
//     let active = true;
//     const timer = setTimeout(() => {
//       searchSuppliers(text)
//         .then((list) => {
//           if (active) setSupplierOptions(list);
//         })
//         .catch(() => {
//           // API not reachable: the hardcoded suppliers still work.
//           if (active) setSupplierOptions([]);
//         });
//     }, 400);
//     return () => {
//       active = false;
//       clearTimeout(timer);
//     };
//   }, [supplierName]);

//   const matchingProducts = useMemo(() => {
//     const query = itemSearch.trim().toLowerCase();
//     return products.filter(
//       (product) =>
//         !query ||
//         [product.code, product.name].some((value) =>
//           value.toLowerCase().includes(query),
//         ),
//     );
//   }, [itemSearch]);

//   const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
//   const subtotal =
//     Math.round(
//       rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100,
//     ) / 100;
//   const discountAmount =
//     Math.round(subtotal * numeric(discountPercent)) / 100;
//   const tax =
//     Math.round(
//       rows.reduce((sum, row) => {
//         const rate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
//         return (
//           sum +
//           (row.quantity *
//             row.unitCost *
//             (1 - numeric(discountPercent) / 100) *
//             rate) /
//             100
//         );
//       }, 0) * 100,
//     ) / 100;
//   const total =
//     Math.round(
//       (subtotal - discountAmount + numeric(freight) + numeric(rounding) + tax) *
//         100,
//     ) / 100;

//   async function loadSupplier(code: string) {
//     latestSupplier.current = code;
//     try {
//       const [details] = await getSupplierDetails(code);
//       if (latestSupplier.current !== code) return;
//       if (!details) {
//         notify("Supplier not found.");
//         return;
//       }
//       setSupplierCode(details.cardCode);
//       setStreet(details.street ?? "");
//       setBlock(details.block ?? "");
//       setCity(details.city ?? "");
//       setZipCode(details.zipCode ?? "");
//       setGstNumber(details.gsTinNo ?? "");

//       const list = await getShipFromList(USER_ID, details.cardCode);
//       if (latestSupplier.current !== code) return;
//       const addresses = list.map((item) => item.address).filter(Boolean);
//       setShipFromList(addresses);
//       if (addresses.length) setShipFrom(addresses[0]);
//     } catch (error) {
//       notify((error as Error).message);
//     }
//   }

//   function resetShipFrom() {
//     latestSupplier.current = "";
//     setShipFromList([]);
//     setShipFrom((current) => (fixedWarehouses.includes(current) ? current : "Main"));
//   }

//   function selectSupplier(name: string) {
//     setSupplierName(name);
//     resetShipFrom();

//     // 1. Supplier from the backend
//     const match = supplierOptions.find(
//       (item) => item.custName.toLowerCase() === name.trim().toLowerCase(),
//     );
//     if (match) {
//       setSupplierCode(match.custId);
//       setPhone(match.phoneNo);
//       void loadSupplier(match.custId);
//       return;
//     }

//     // 2. Hardcoded supplier
//     const supplier = suppliers.find(
//       (item) => item.name.toLowerCase() === name.trim().toLowerCase(),
//     );
//     if (!supplier) return;
//     setSupplierCode(supplier.code);
//     setPhone(supplier.phone);
//     setStreet(supplier.street);
//     setBlock("");
//     setCity(supplier.city);
//     setZipCode(supplier.zipCode);
//   }

//   function addItem() {
//     const product =
//       products.find((item) => item.code === itemCode) ??
//       products.find(
//         (item) =>
//           item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
//           item.name.toLowerCase() === itemSearch.trim().toLowerCase(),
//       );
//     const quantity = Number(itemQuantity);
//     if (!product) {
//       notify("Select an item from the demo item catalog.");
//       return;
//     }
//     if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
//       notify("Enter a valid credit note quantity.");
//       return;
//     }
//     if (rows.length >= 50) {
//       notify("An AP credit note can contain at most 50 item rows.");
//       return;
//     }
//     setRows((current) => [
//       ...current,
//       {
//         lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
//         itemCode: product.code,
//         itemName: product.name,
//         quantity,
//         unitCost: product.cost,
//         taxCode: product.taxCode,
//         warehouse: fixedWarehouses.includes(shipFrom) ? shipFrom : "Main",
//       },
//     ]);
//     setItemCode("");
//     setItemSearch("");
//     setItemQuantity("1");
//   }

//   function copyFromGoodsReturn() {
//     const source = goodsReturns.find((record) => record.goodsReturn?.rows.length);
//     if (!source?.goodsReturn) {
//       notify("No saved Goods Return item rows are available to copy.");
//       return;
//     }
//     setRows(source.goodsReturn.rows.map((row) => ({ ...row })));
//     setSupplierName(source.party);
//     setSupplierCode(source.goodsReturn.supplierCode);
//     setPhone(source.goodsReturn.phone);
//     setStreet(source.goodsReturn.street);
//     setBlock(source.goodsReturn.block);
//     setCity(source.goodsReturn.city);
//     setZipCode(source.goodsReturn.zipCode);
//     latestSupplier.current = "";
//     setShipFromList(
//       fixedWarehouses.includes(source.goodsReturn.shipFrom)
//         ? []
//         : [source.goodsReturn.shipFrom],
//     );
//     setShipFrom(source.goodsReturn.shipFrom);
// setGstNumber(source.goodsReturn.gstNumber);
// setSupplierInvoiceDate(source.goodsReturn.supplierInvoiceDate);
// setVendorReference(source.goodsReturn.vendorReference || source.reference);
// setIndicator(
//   source.goodsReturn.indicator as APCreditNoteDetails["indicator"]
// );
// notify(`Copied supplier and item details from ${source.id}.`);}

//   function copyFromDeliverySheet() {
//     notify("Delivery Sheet records are not available in this workspace yet.");
//   }

//   function createSerial() {
//     setSerialNumber(
//       `APCN-${currentDate.replace(/-/g, "")}-${String(
//         existingCreditNotes.length + 1,
//       ).padStart(3, "0")}`,
//     );
//   }

//   function searchCreditNote() {
//     const query = searchNumber.trim().toLowerCase();
//     if (!query) {
//       notify("Enter an AP credit note number to search.");
//       return;
//     }
//     const record = existingCreditNotes.find(
//       (item) =>
//         item.id.toLowerCase() === query ||
//         item.apCreditNote?.serialNumber.toLowerCase() === query ||
//         item.reference.toLowerCase() === query,
//     );
//     if (!record) {
//       notify("No AP credit note found with that number.");
//       return;
//     }
//     onFindCreditNote(record);
//   }

//   async function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     if (supplierName.trim().length < 2) {
//       notify("Enter a supplier name.");
//       return;
//     }
//     if (
//       !rows.length ||
//       rows.some(
//         (row) =>
//           !row.itemCode.trim() ||
//           !row.itemName.trim() ||
//           !Number.isFinite(row.quantity) ||
//           row.quantity <= 0 ||
//           !Number.isFinite(row.unitCost) ||
//           row.unitCost < 0,
//       )
//     ) {
//       notify("Add credit note items and check each item code, quantity, and unit cost.");
//       return;
//     }
//     if (subtotal <= 0 || total <= 0 || subtotal > 1_000_000_000) {
//       notify("Enter a valid credit note amount.");
//       return;
//     }
//     if (
//       numeric(discountPercent) < 0 ||
//       numeric(discountPercent) > 100 ||
//       numeric(freight) < 0 ||
//       Math.abs(numeric(rounding)) > 100_000
//     ) {
//       notify("Check freight, discount, and rounding values.");
//       return;
//     }

//     const apCreditNote: APCreditNoteDetails = {
//       supplierCode: supplierCode.trim(),
//       phone: phone.trim(),
//       street: street.trim(),
//       block: block.trim(),
//       city: city.trim(),
//       zipCode: zipCode.trim(),
//       shipFrom,
//       serialNumber: serialNumber.trim(),
//       gstNumber: gstNumber.trim(),
//       receivedDate,
//       supplierInvoiceDate,
//       registerMode: "APCreditNote",
//       transactionType,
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
//       indicator,
//       eInvoice: Boolean(eInvoice && eInvoice !== "Disabled"),
//     };

//     const input: CreateBusinessTransactionInput = {
//       party: supplierName.trim(),
//       amount: total,
//       date: receivedDate,
//       reference: vendorReference.trim() || serialNumber.trim() || "AP Credit Note",
//       details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
//       apCreditNote,
//     };

//     setSaving(true);
//     try {
//       await onSave(input);
//     } finally {
//       setSaving(false);
//     }
//   }

//   return (
//     <form ref={shellRef} noValidate className="apcn-shell" onSubmit={submit}>
//       {/* TOP BAR */}
//       <div className="apcn-topbar">
//         <div className="apcn-topbar-group">
//           <span className="apcn-pill">MODE: APCreditNote</span>
//           <span className="apcn-pill">{transactionType}</span>
//           <Button type="button" variant="secondary" onClick={() => window.print()}>
//             <Icon name="receipt" size={14} /> Print
//           </Button>
//           <Button type="button" variant="secondary" onClick={createSerial}>
//             Serial
//           </Button>
//         </div>

//         <div className="apcn-topbar-group">
//           <span className="apcn-stat">Items <strong>{rows.length}</strong></span>
//           <span className="apcn-stat">Total Qty <strong>{totalQuantity}</strong></span>
//           <div className="apcn-search-wrap">
//             <Input
//               value={searchNumber}
//               onChange={(event) => setSearchNumber(event.target.value)}
//               placeholder="Search APCN no."
//             />
//           </div>
//         </div>
//       </div>

//       {/* MAIN TWO-COLUMN SPLIT */}
//       <div className="apcn-grid">
//         {/* LEFT: ITEMS + REFERENCE STRIP */}
//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge"><Icon name="grid" size={13} /></span>
//               Credit note items
//             </span>
//             <div className="apcn-topbar-group">
//               <span className="apcn-stat">Lines <strong>{rows.length}</strong></span>
//               <span className="apcn-stat">Total Qty <strong>{totalQuantity}</strong></span>
//             </div>
//           </div>

//          <div className="apcn-item-entry">
//   <label className="apcn-field apcn-choose">
//     <span>Choose From</span>
//     <Select value={chooseFrom} onChange={(e) => setChooseFrom(e.target.value)}>
//       <option value="Item">Item</option>
//       <option value="GReturn">GReturn</option>
//     </Select>
//   </label>

//   <label className="apcn-field apcn-find">
//     <span>Find Item</span>
//     <Input
//       list="apcn-items"
//       value={itemSearch}
//       placeholder="Search item code or name"
//       onChange={(e) => {
//         setItemSearch(e.target.value);
//         setItemCode(e.target.value);
//       }}
//       onKeyDown={(e) => {
//         if (e.key === "Enter") {
//           e.preventDefault();
//           addItem();
//         }
//       }}
//     />
//     <datalist id="apcn-items">
//       {matchingProducts.map((p) => (
//         <option key={p.code} value={p.code}>{p.name}</option>
//       ))}
//     </datalist>
//   </label>

//   <label className="apcn-field apcn-qty">
//     <span>Qty</span>
//     <Input
//       type="number"
//       min="0.01"
//       step="0.01"
//       value={itemQuantity}
//       onChange={(e) => setItemQuantity(e.target.value)}
//     />
//   </label>

//   <Button type="button" onClick={addItem}>
//     <Icon name="plus" size={14} /> Add
//   </Button>
// </div>

//           <div className="apcn-table-wrap">
//             <table className="apcn-table">
//               <thead>
//                 <tr>
//                   <th>DELETE</th>
//                   <th>LINE ID</th>
//                   <th>ITEM CODE</th>
//                   <th>ITEM NAME</th>
//                   <th>QTY</th>
//                   <th>UNIT COST</th>
//                   <th>TAX CODE</th>
//                   <th>WAREHOUSE</th>
//                   <th>TOTAL</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {rows.map((row) => (
//                   <tr key={row.lineId}>
//                     <td>
//                       <Button
//                         type="button"
//                         variant="plain"
//                         aria-label={`Delete ${row.itemName}`}
//                         onClick={() =>
//                           setRows((cur) => cur.filter((i) => i.lineId !== row.lineId))
//                         }
//                       >
//                         <Icon name="close" size={14} />
//                       </Button>
//                     </td>
//                     <td>{row.lineId}</td>
//                     <td>
//                       <Input
//                         value={row.itemCode}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, itemCode: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                         maxLength={50}
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         value={row.itemName}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, itemName: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                         maxLength={120}
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         type="number"
//                         min="0.01"
//                         step="0.01"
//                         value={row.quantity}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, quantity: Number(e.target.value) || 0 }
//                                 : i,
//                             ),
//                           )
//                         }
//                       />
//                     </td>
//                     <td>
//                       <Input
//                         type="number"
//                         min="0"
//                         step="0.01"
//                         value={row.unitCost}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, unitCost: Number(e.target.value) || 0 }
//                                 : i,
//                             ),
//                           )
//                         }
//                       />
//                     </td>
//                     <td>
//                       <Select
//                         value={row.taxCode}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, taxCode: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                       >
//                         <option>GST 0%</option>
//                         <option>GST 5%</option>
//                         <option>GST 12%</option>
//                         <option>GST 18%</option>
//                         <option>GST 28%</option>
//                       </Select>
//                     </td>
//                     <td>
//                       <Select
//                         value={row.warehouse}
//                         onChange={(e) =>
//                           setRows((cur) =>
//                             cur.map((i) =>
//                               i.lineId === row.lineId
//                                 ? { ...i, warehouse: e.target.value }
//                                 : i,
//                             ),
//                           )
//                         }
//                       >
//                         <option>Main</option>
//                         <option>Branch</option>
//                         <option>Supplier warehouse</option>
//                       </Select>
//                     </td>
//                     <td className="apcn-num">
//                       {formatCurrency(row.quantity * row.unitCost)}
//                     </td>
//                   </tr>
//                 ))}
//                 {!rows.length && (
//                   <tr>
//                     <td colSpan={9} className="apcn-empty">
//                       Search and select an item to load item details, or copy from a Goods Return.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </section>

//         {/* RIGHT: SUPPLIER, DOCUMENT & TOTALS */}
//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge"><Icon name="grid" size={13} /></span>
//               Supplier &amp; document details
//             </span>
//           </div>

//           <div className="apcn-right-body">
//             <div className="apcn-meta-grid">
//          <label className="apcn-field">
//   <span>DocNum</span>
//   <div className="apcn-pair">
//     <Select value={series} onChange={(e) => setSeries(e.target.value)}>
//       <option value="">Select</option>
//     </Select>
//     <Input
//       value={searchNumber}
//       onChange={(e) => setSearchNumber(e.target.value)}
//       onKeyDown={(e) => {
//         if (e.key === "Enter") {
//           e.preventDefault();
//           searchCreditNote();
//         }
//       }}
//     />
//   </div>
// </label>
//               <label className="apcn-field">
//                 <span>Register Mode</span>
//                 <Input value="APCreditNote" readOnly />
//               </label>

//               <label className="apcn-field">
//                 <span>Supplier Code</span>
//                 <Input
//                   value={supplierCode}
//                   onChange={(e) => setSupplierCode(e.target.value)}
//                   maxLength={50}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Name</span>
//                 <Input
//                   list="apcn-suppliers"
//                   value={supplierName}
//                   onChange={(e) => selectSupplier(e.target.value)}
//                   maxLength={100}
//                   required
//                 />
//                 <datalist id="apcn-suppliers">
//                   {supplierOptions.map((s) => (
//                     <option key={s.custId} value={s.custName}>{s.custId}</option>
//                   ))}
//                   {suppliers.map((s) => (
//                     <option key={s.code} value={s.name} />
//                   ))}
//                 </datalist>
//               </label>

//               <label className="apcn-field">
//                 <span>Mobile No</span>
//                 <Input
//                   value={phone}
//                   onChange={(e) => setPhone(e.target.value)}
//                   maxLength={30}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Ship From</span>
//                 <Select value={shipFrom} onChange={(e) => setShipFrom(e.target.value)}>
//                   <option>Main</option>
//                   <option>Branch</option>
//                   <option>Supplier warehouse</option>
//                   {shipFromList.map((address) => (
//                     <option key={address} value={address}>{address}</option>
//                   ))}
//                 </Select>
//               </label>

//               <label className="apcn-field">
//                 <span>Street</span>
//                 <Input
//                   value={street}
//                   onChange={(e) => setStreet(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Block</span>
//                 <Input
//                   value={block}
//                   onChange={(e) => setBlock(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>City</span>
//                 <Input
//                   value={city}
//                   onChange={(e) => setCity(e.target.value)}
//                   maxLength={100}
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>ZipCode</span>
//                 <Input
//                   value={zipCode}
//                   onChange={(e) => setZipCode(e.target.value)}
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Received Date</span>
//                 <Input
//                   type="date"
//                   value={receivedDate}
//                   onChange={(e) => setReceivedDate(e.target.value)}
//                   required
//                 />
//               </label>
//               <label className="apcn-field">
//                 <span>Supplier Invoice Date</span>
//                 <Input
//                   type="date"
//                   value={supplierInvoiceDate}
//                   onChange={(e) => setSupplierInvoiceDate(e.target.value)}
//                   required
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Trans. Type</span>
//                 <Select
//                   value={transactionType}
//                   onChange={(e) =>
//                     setTransactionType(
//                       e.target.value as APCreditNoteDetails["transactionType"],
//                     )
//                   }
//                 >
//                   <option>GST Tax Invoice</option>
//                   <option>Bill of Supply</option>
//                   <option>Export Invoice</option>
//                 </Select>
//               </label>
//               <label className="apcn-field">
//                 <span>GST No</span>
//                 <Input
//                   value={gstNumber}
//                   onChange={(e) => setGstNumber(e.target.value)}
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field apcn-span-2">
//                 <span>Serial No</span>
//                 <div className="apcn-pair">
//                   <Input
//                     value={serialNumber}
//                     onChange={(e) => setSerialNumber(e.target.value)}
//                     maxLength={50}
//                   />
//                   <Button type="button" variant="secondary" onClick={createSerial}>
//                     Serial
//                   </Button>
//                 </div>
//               </label>
//             <label className="apcn-field">
//               <span>Vendor Ref.No</span>
//               <Input
//                 value={vendorReference}
//                 onChange={(e) => setVendorReference(e.target.value)}
//                 maxLength={100}
//               />
//             </label>
//             <label className="apcn-field">
//               <span>Indicator</span>
//               <Select
//                 value={indicator}
//                 onChange={(e) =>
//                   setIndicator(e.target.value as APCreditNoteDetails["indicator"])
//                 }
//               >
//                 <option>Default</option>
//                 <option>Information</option>
//                 <option>Warning</option>
//               </Select>
//             </label>
//             <label className="apcn-field">
//               <span>Remarks</span>
//               <Input
//                 value={remarks}
//                 onChange={(e) => setRemarks(e.target.value)}
//                 maxLength={500}
//                 placeholder="Enter remarks"
//               />
//             </label>
//             </div>

//             <div className="apcn-amounts">
//             <label className="apcn-field">
//               <span>Total Before Discount</span>
//               <Input value={formatCurrency(subtotal)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Freight</span>
//               <Input type="number" step="0.01" min="0" value={freight} onChange={(e) => setFreight(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Discount (%)</span>
//               <Input type="number" step="0.01" min="0" max="100" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Discount Amount</span>
//               <Input value={formatCurrency(discountAmount)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Rounding</span>
//               <Input type="number" step="0.01" value={rounding} onChange={(e) => setRounding(e.target.value)} />
//             </label>
//             <label className="apcn-field">
//               <span>Tax</span>
//               <Input value={formatCurrency(tax)} readOnly />
//             </label>
//             <label className="apcn-field">
//               <span>Total</span>
//               <Input value={formatCurrency(total)} readOnly />
//             </label>
//           </div>
//           </div>
//         </section>
//       </div>
// {/* BOTTOM ACTIONS */}
// <div className="apcn-actions">
//   <div className="apcn-actions-right">
//     <label className="apcn-einvoice">
//       <span>E-Invoice</span>
//       <Select value={eInvoice} onChange={(e) => setEInvoice(e.target.value)}>
//         <option value="">Select</option>
//         <option value="Enabled">Enabled</option>
//         <option value="Disabled">Disabled</option>
//         <option value="Pending">Pending</option>
//         <option value="Generated">Generated</option>setSupplierInvoiceDate(source.goodsReturn.supplierInvoiceDate);grpo-section
//       </Select>
//     </label>
//     <button type="button" className="apcn-btn" onClick={copyFromDeliverySheet}>
//       Copy From DS
//     </button>
//     <button type="button" className="apcn-btn" onClick={copyFromGoodsReturn}>
//       Copy From GReturn
//     </button>
//   </div>
//   <div className="apcn-actions-left">
//     <button type="submit" className="apcn-btn" disabled={saving}>
//       {saving ? "Saving..." : "ADD"}
//     </button>
//     <button type="button" className="apcn-btn" onClick={onCancel}>
//       CANCEL
//     </button>
//     <button type="button" className="apcn-btn" onClick={searchCreditNote}>
//       SEARCH
//     </button>
//   </div>
// </div>
      

      
//     </form>
//   );
// }


// "use client";

// import {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
//   type FormEvent,
// } from "react";

// import { Button } from "@/components/ui/button";
// import { Input, Select } from "@/components/ui/fields";
// import { Icon } from "@/components/ui/icon";
// import { useToast } from "@/hooks/use-toast";
// import { formatCurrency } from "@/services/orders";

// import type {
//   APCreditNoteDetails,
//   BusinessTransaction,
//   CreateBusinessTransactionInput,
//   GRPORow,
// } from "@/types/pos";

// import {
//   searchSuppliers,
//   getSupplierDetails,
//   getShipFromList,
//   type SearchBy,
//   type SupplierSearchResult,
// } from "@/services/ap-credit-note-api";

// type APCreditNoteFormProps = {
//   currentDate: string;
//   existingCreditNotes: BusinessTransaction[];
//   goodsReturns: BusinessTransaction[];
//   onCancel: () => void;
//   onFindCreditNote: (record: BusinessTransaction) => void;
//   onSave: (input: CreateBusinessTransactionInput) => Promise<void>;

//   // Pass the real logged-in application user ID when available.
//   userId?: number | string;
// };

// type SupplierLookupFieldProps = {
//   label: string;
//   searchBy: SearchBy;
//   value: string;
//   placeholder: string;
//   onValueChange: (value: string) => void;
//   onSelect: (supplier: SupplierSearchResult) => void;
// };

// function numeric(value: string) {
//   const parsed = Number(value);
//   return Number.isFinite(parsed) ? parsed : 0;
// }

// function SupplierLookupField({
//   label,
//   searchBy,
//   value,
//   placeholder,
//   onValueChange,
//   onSelect,
// }: SupplierLookupFieldProps) {
//   const [options, setOptions] = useState<SupplierSearchResult[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [open, setOpen] = useState(false);
//   const [activeIndex, setActiveIndex] = useState(-1);
//   const abortRef = useRef<AbortController | null>(null);
//   const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
//   const skipSearchRef = useRef(false);

//   useEffect(() => {
//     if (skipSearchRef.current) {
//       skipSearchRef.current = false;
//       return;
//     }

//     const query = value.trim();

//     abortRef.current?.abort();

//     if (query.length < 2) {
//       setOptions([]);
//       setOpen(false);
//       setLoading(false);
//       return;
//     }

//     const controller = new AbortController();
//     abortRef.current = controller;

//     const timer = setTimeout(async () => {
//       setLoading(true);

//       try {
//         const results = await searchSuppliers(
//           query,
//           searchBy,
//           controller.signal,
//         );

//         if (!controller.signal.aborted) {
//           setOptions(results);
//           setOpen(results.length > 0);
//           setActiveIndex(-1);
//         }
//       } catch (error) {
//         if (
//           !controller.signal.aborted &&
//           !(error instanceof DOMException && error.name === "AbortError")
//         ) {
//           setOptions([]);
//           setOpen(false);
//         }
//       } finally {
//         if (!controller.signal.aborted) {
//           setLoading(false);
//         }
//       }
//     }, 350);

//     return () => {
//       clearTimeout(timer);
//       controller.abort();
//     };
//   }, [value, searchBy]);

//   function chooseSupplier(supplier: SupplierSearchResult) {
//     if (blurTimerRef.current) {
//       clearTimeout(blurTimerRef.current);
//     }

//     skipSearchRef.current = true;
//     onValueChange(
//       searchBy === "code"
//         ? supplier.custId
//         : searchBy === "phone"
//           ? supplier.phoneNo
//           : supplier.custName,
//     );

//     setOpen(false);
//     setOptions([]);
//     setActiveIndex(-1);
//     onSelect(supplier);
//   }

//   function handleKeyDown(
//     event: React.KeyboardEvent<HTMLInputElement>,
//   ) {
//     if (event.key === "ArrowDown" && options.length) {
//       event.preventDefault();
//       setOpen(true);
//       setActiveIndex((current) =>
//         Math.min(current + 1, options.length - 1),
//       );
//     }

//     if (event.key === "ArrowUp" && options.length) {
//       event.preventDefault();
//       setActiveIndex((current) => Math.max(current - 1, 0));
//     }

//     if (event.key === "Enter" && open && options.length) {
//       event.preventDefault();
//       const selected =
//         options[activeIndex >= 0 ? activeIndex : 0];
//       chooseSupplier(selected);
//     }

//     if (event.key === "Escape") {
//       setOpen(false);
//       setActiveIndex(-1);
//     }
//   }

//   return (
//     <label className="apcn-field apcn-supplier-lookup">
//       <span>{label}</span>

//       <div className="apcn-supplier-input-wrap">
//         <Input
//           value={value}
//           placeholder={placeholder}
//           onChange={(event) => {
//             onValueChange(event.target.value);
//             setOpen(true);
//           }}
//           onFocus={() => {
//             if (options.length) setOpen(true);
//           }}
//           onBlur={() => {
//             blurTimerRef.current = setTimeout(() => {
//               setOpen(false);
//             }, 180);
//           }}
//           onKeyDown={handleKeyDown}
//           autoComplete="off"
//         />

//         {loading && (
//           <span className="apcn-lookup-loading">Loading...</span>
//         )}

//         {open && options.length > 0 && (
//           <div className="apcn-supplier-dropdown">
//             {options.map((supplier, index) => (
//               <button
//                 key={`${supplier.custId}-${index}`}
//                 type="button"
//                 className={`apcn-supplier-option ${
//                   index === activeIndex ? "active" : ""
//                 }`}
//                 onMouseDown={(event) => event.preventDefault()}
//                 onClick={() => chooseSupplier(supplier)}
//               >
//                 <strong>{supplier.custId}</strong>
//                 <span>{supplier.custName}</span>
//                 <small>{supplier.phoneNo}</small>
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     </label>
//   );
// }

// export function APCreditNoteForm({
//   currentDate,
//   existingCreditNotes,
//   goodsReturns,
//   onCancel,
//   onFindCreditNote,
//   onSave,
//   userId,
// }: APCreditNoteFormProps) {
//   const { notify } = useToast();

//   const [supplierName, setSupplierName] = useState("");
//   const [supplierCode, setSupplierCode] = useState("");
//   const [phone, setPhone] = useState("");
//   const [street, setStreet] = useState("");
//   const [block, setBlock] = useState("");
//   const [city, setCity] = useState("");
//   const [zipCode, setZipCode] = useState("");
//   const [shipFrom, setShipFrom] = useState("");
//   const [shipFromList, setShipFromList] = useState<string[]>([]);

//   const [receivedDate, setReceivedDate] = useState(currentDate);
//   const [supplierInvoiceDate, setSupplierInvoiceDate] =
//     useState(currentDate);

//   const [transactionType, setTransactionType] =
//     useState<APCreditNoteDetails["transactionType"]>(
//       "GST Tax Invoice",
//     );

//   const [gstNumber, setGstNumber] = useState("");
//   const [serialNumber, setSerialNumber] = useState("");

//   const [itemCode, setItemCode] = useState("");
//   const [itemName, setItemName] = useState("");
//   const [itemQuantity, setItemQuantity] = useState("1");
//   const [itemUnitCost, setItemUnitCost] = useState("0");
//   const [itemTaxCode, setItemTaxCode] = useState("GST 0%");
//   const [itemWarehouse, setItemWarehouse] = useState("");

//   const [rows, setRows] = useState<GRPORow[]>([]);
//   const [vendorReference, setVendorReference] = useState("");

//   const [indicator, setIndicator] =
//     useState<APCreditNoteDetails["indicator"]>("Default");

//   const [remarks, setRemarks] = useState("");
//   const [freight, setFreight] = useState("0");
//   const [discountPercent, setDiscountPercent] = useState("0");
//   const [rounding, setRounding] = useState("0");
//   const [eInvoice, setEInvoice] = useState("");
//   const [searchNumber, setSearchNumber] = useState("");
//   const [series, setSeries] = useState("");
//   const [saving, setSaving] = useState(false);

//   const shellRef = useRef<HTMLFormElement>(null);
//   const latestSupplier = useRef("");

//   useEffect(() => {
//     const fit = () => {
//       const element = shellRef.current;
//       if (element) {
//         element.style.height = `${
//           window.innerHeight -
//           element.getBoundingClientRect().top
//         }px`;
//       }
//     };

//     fit();
//     window.addEventListener("resize", fit);

//     return () => window.removeEventListener("resize", fit);
//   }, []);

//   const totalQuantity = rows.reduce(
//     (sum, row) => sum + row.quantity,
//     0,
//   );

//   const subtotal =
//     Math.round(
//       rows.reduce(
//         (sum, row) => sum + row.quantity * row.unitCost,
//         0,
//       ) * 100,
//     ) / 100;

//   const discountAmount =
//     Math.round(subtotal * numeric(discountPercent)) / 100;

//   const tax =
//     Math.round(
//       rows.reduce((sum, row) => {
//         const rate = Number(
//           row.taxCode.match(/\d+/)?.[0] ?? 0,
//         );

//         return (
//           sum +
//           (row.quantity *
//             row.unitCost *
//             (1 - numeric(discountPercent) / 100) *
//             rate) /
//             100
//         );
//       }, 0) * 100,
//     ) / 100;

//   const total =
//     Math.round(
//       (
//         subtotal -
//         discountAmount +
//         numeric(freight) +
//         numeric(rounding) +
//         tax
//       ) * 100,
//     ) / 100;

//   async function loadSupplier(
//     code: string,
//     name: string,
//   ) {
//     latestSupplier.current = code;

//     setShipFromList([]);
//     setShipFrom("");

//     try {
//       const details = await getSupplierDetails(code, name);

//       if (latestSupplier.current !== code) return;

//       if (!details) {
//         notify("Supplier details not found.");
//         return;
//       }

//       setSupplierCode(details.cardCode || code);
//       setSupplierName(details.cardName || name);
//       setStreet(details.street);
//       setBlock(details.block);
//       setCity(details.city);
//       setZipCode(details.zipCode);
//       setGstNumber(details.gsTinNo);

//       if (userId !== undefined && String(userId).trim()) {
//         const addresses = await getShipFromList(
//           userId,
//           details.cardCode || code,
//         );

//         if (latestSupplier.current !== code) return;

//         setShipFromList(addresses);
//         if (addresses.length) {
//           setShipFrom(addresses[0]);
//         }
//       }
//     } catch (error) {
//       if (latestSupplier.current === code) {
//         notify(
//           error instanceof Error
//             ? error.message
//             : "Unable to load supplier details.",
//         );
//       }
//     }
//   }

//   function selectSupplier(supplier: SupplierSearchResult) {
//     latestSupplier.current = supplier.custId;

//     setSupplierCode(supplier.custId);
//     setSupplierName(supplier.custName);
//     setPhone(supplier.phoneNo);

//     setStreet("");
//     setBlock("");
//     setCity("");
//     setZipCode("");
//     setGstNumber("");
//     setShipFrom("");
//     setShipFromList([]);

//     void loadSupplier(supplier.custId, supplier.custName);
//   }

//   function addItem() {
//     const code = itemCode.trim();
//     const name = itemName.trim();
//     const quantity = Number(itemQuantity);
//     const unitCost = Number(itemUnitCost);

//     if (!code || !name) {
//       notify("Enter both item code and item name.");
//       return;
//     }

//     if (
//       !Number.isFinite(quantity) ||
//       quantity <= 0 ||
//       quantity > 1_000_000
//     ) {
//       notify("Enter a valid credit note quantity.");
//       return;
//     }

//     if (!Number.isFinite(unitCost) || unitCost < 0) {
//       notify("Enter a valid unit cost.");
//       return;
//     }

//     if (rows.length >= 50) {
//       notify("An AP credit note can contain at most 50 item rows.");
//       return;
//     }

//     setRows((current) => [
//       ...current,
//       {
//         lineId:
//           Math.max(0, ...current.map((row) => row.lineId)) + 1,
//         itemCode: code,
//         itemName: name,
//         quantity,
//         unitCost,
//         taxCode: itemTaxCode,
//         warehouse: itemWarehouse.trim(),
//       },
//     ]);

//     setItemCode("");
//     setItemName("");
//     setItemQuantity("1");
//     setItemUnitCost("0");
//     setItemTaxCode("GST 0%");
//     setItemWarehouse("");
//   }

//   function copyFromGoodsReturn() {
//     const source = goodsReturns.find(
//       (record) => record.goodsReturn?.rows.length,
//     );

//     if (!source?.goodsReturn) {
//       notify("No saved Goods Return item rows are available to copy.");
//       return;
//     }

//     setRows(source.goodsReturn.rows.map((row) => ({ ...row })));
//     setSupplierName(source.party);
//     setSupplierCode(source.goodsReturn.supplierCode);
//     setPhone(source.goodsReturn.phone);
//     setStreet(source.goodsReturn.street);
//     setBlock(source.goodsReturn.block);
//     setCity(source.goodsReturn.city);
//     setZipCode(source.goodsReturn.zipCode);

//     latestSupplier.current = source.goodsReturn.supplierCode;

//     setShipFromList(
//       source.goodsReturn.shipFrom
//         ? [source.goodsReturn.shipFrom]
//         : [],
//     );

//     setShipFrom(source.goodsReturn.shipFrom);
//     setGstNumber(source.goodsReturn.gstNumber);
//     setSupplierInvoiceDate(
//       source.goodsReturn.supplierInvoiceDate,
//     );
//     setVendorReference(
//       source.goodsReturn.vendorReference || source.reference,
//     );
//     setIndicator(
//       source.goodsReturn.indicator as APCreditNoteDetails["indicator"],
//     );

//     notify(`Copied supplier and item details from ${source.id}.`);
//   }

//   function copyFromDeliverySheet() {
//     notify("Delivery Sheet records are not available in this workspace yet.");
//   }

//   function createSerial() {
//     setSerialNumber(
//       `APCN-${currentDate.replace(/-/g, "")}-${String(
//         existingCreditNotes.length + 1,
//       ).padStart(3, "0")}`,
//     );
//   }

//   function searchCreditNote() {
//     const query = searchNumber.trim().toLowerCase();

//     if (!query) {
//       notify("Enter an AP credit note number to search.");
//       return;
//     }

//     const record = existingCreditNotes.find(
//       (item) =>
//         item.id.toLowerCase() === query ||
//         item.apCreditNote?.serialNumber.toLowerCase() === query ||
//         item.reference.toLowerCase() === query,
//     );

//     if (!record) {
//       notify("No AP credit note found with that number.");
//       return;
//     }

//     onFindCreditNote(record);
//   }

//   async function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();

//     if (!supplierCode.trim() || supplierName.trim().length < 2) {
//       notify("Select a supplier from the search results.");
//       return;
//     }

//     if (
//       !rows.length ||
//       rows.some(
//         (row) =>
//           !row.itemCode.trim() ||
//           !row.itemName.trim() ||
//           !Number.isFinite(row.quantity) ||
//           row.quantity <= 0 ||
//           !Number.isFinite(row.unitCost) ||
//           row.unitCost < 0,
//       )
//     ) {
//       notify("Add credit note items and check each item code, quantity, and unit cost.");
//       return;
//     }

//     if (
//       subtotal <= 0 ||
//       total <= 0 ||
//       subtotal > 1_000_000_000
//     ) {
//       notify("Enter a valid credit note amount.");
//       return;
//     }

//     if (
//       numeric(discountPercent) < 0 ||
//       numeric(discountPercent) > 100 ||
//       numeric(freight) < 0 ||
//       Math.abs(numeric(rounding)) > 100_000
//     ) {
//       notify("Check freight, discount, and rounding values.");
//       return;
//     }

//     const apCreditNote: APCreditNoteDetails = {
//       supplierCode: supplierCode.trim(),
//       phone: phone.trim(),
//       street: street.trim(),
//       block: block.trim(),
//       city: city.trim(),
//       zipCode: zipCode.trim(),
//       shipFrom,
//       serialNumber: serialNumber.trim(),
//       gstNumber: gstNumber.trim(),
//       receivedDate,
//       supplierInvoiceDate,
//       registerMode: "APCreditNote",
//       transactionType,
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
//       indicator,
//       eInvoice: Boolean(eInvoice && eInvoice !== "Disabled"),
//     };

//     const input: CreateBusinessTransactionInput = {
//       party: supplierName.trim(),
//       amount: total,
//       date: receivedDate,
//       reference:
//         vendorReference.trim() ||
//         serialNumber.trim() ||
//         "AP Credit Note",
//       details: `${totalQuantity} units · ${rows.length} item${
//         rows.length === 1 ? "" : "s"
//       }`,
//       apCreditNote,
//     };

//     setSaving(true);

//     try {
//       await onSave(input);
//     } finally {
//       setSaving(false);
//     }
//   }

//   return (
//     <form
//       ref={shellRef}
//       noValidate
//       className="apcn-shell"
//       onSubmit={submit}
//     >
//       <div className="apcn-topbar">
//         <div className="apcn-topbar-group">
//           <span className="apcn-pill">MODE: APCreditNote</span>
//           <span className="apcn-pill">{transactionType}</span>

//           <Button
//             type="button"
//             variant="secondary"
//             onClick={() => window.print()}
//           >
//             <Icon name="receipt" size={14} /> Print
//           </Button>

//           <Button
//             type="button"
//             variant="secondary"
//             onClick={createSerial}
//           >
//             Serial
//           </Button>
//         </div>

//         <div className="apcn-topbar-group">
//           <span className="apcn-stat">
//             Items <strong>{rows.length}</strong>
//           </span>
//           <span className="apcn-stat">
//             Total Qty <strong>{totalQuantity}</strong>
//           </span>

//           <div className="apcn-search-wrap">
//             <Input
//               value={searchNumber}
//               onChange={(event) =>
//                 setSearchNumber(event.target.value)
//               }
//               placeholder="Search APCN no."
//               onKeyDown={(event) => {
//                 if (event.key === "Enter") {
//                   event.preventDefault();
//                   searchCreditNote();
//                 }
//               }}
//             />
//           </div>
//         </div>
//       </div>

//       <div className="apcn-grid">
//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge">
//                 <Icon name="grid" size={13} />
//               </span>
//               Credit note items
//             </span>

//             <div className="apcn-topbar-group">
//               <span className="apcn-stat">
//                 Lines <strong>{rows.length}</strong>
//               </span>
//               <span className="apcn-stat">
//                 Total Qty <strong>{totalQuantity}</strong>
//               </span>
//             </div>
//           </div>

//           <div className="apcn-item-entry">
//             <label className="apcn-field">
//               <span>Item Code</span>
//               <Input
//                 value={itemCode}
//                 onChange={(event) =>
//                   setItemCode(event.target.value)
//                 }
//                 placeholder="Enter item code"
//                 maxLength={50}
//               />
//             </label>

//             <label className="apcn-field">
//               <span>Item Name</span>
//               <Input
//                 value={itemName}
//                 onChange={(event) =>
//                   setItemName(event.target.value)
//                 }
//                 placeholder="Enter item name"
//                 maxLength={120}
//               />
//             </label>

//             <label className="apcn-field">
//               <span>Qty</span>
//               <Input
//                 type="number"
//                 min="0.01"
//                 step="0.01"
//                 value={itemQuantity}
//                 onChange={(event) =>
//                   setItemQuantity(event.target.value)
//                 }
//               />
//             </label>

//             <label className="apcn-field">
//               <span>Unit Cost</span>
//               <Input
//                 type="number"
//                 min="0"
//                 step="0.01"
//                 value={itemUnitCost}
//                 onChange={(event) =>
//                   setItemUnitCost(event.target.value)
//                 }
//               />
//             </label>

//             <Button type="button" onClick={addItem}>
//               <Icon name="plus" size={14} /> Add
//             </Button>
//           </div>

//           <div className="apcn-item-entry">
//             <label className="apcn-field">
//               <span>Tax Code</span>
//               <Select
//                 value={itemTaxCode}
//                 onChange={(event) =>
//                   setItemTaxCode(event.target.value)
//                 }
//               >
//                 <option>GST 0%</option>
//                 <option>GST 5%</option>
//                 <option>GST 12%</option>
//                 <option>GST 18%</option>
//                 <option>GST 28%</option>
//               </Select>
//             </label>

//             <label className="apcn-field">
//               <span>Warehouse</span>
//               <Input
//                 value={itemWarehouse}
//                 onChange={(event) =>
//                   setItemWarehouse(event.target.value)
//                 }
//                 placeholder="Enter warehouse"
//               />
//             </label>
//           </div>

//           <div className="apcn-table-wrap">
//             <table className="apcn-table">
//               <thead>
//                 <tr>
//                   <th>DELETE</th>
//                   <th>LINE ID</th>
//                   <th>ITEM CODE</th>
//                   <th>ITEM NAME</th>
//                   <th>QTY</th>
//                   <th>UNIT COST</th>
//                   <th>TAX CODE</th>
//                   <th>WAREHOUSE</th>
//                   <th>TOTAL</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {rows.map((row) => (
//                   <tr key={row.lineId}>
//                     <td>
//                       <Button
//                         type="button"
//                         variant="plain"
//                         aria-label={`Delete ${row.itemName}`}
//                         onClick={() =>
//                           setRows((current) =>
//                             current.filter(
//                               (item) => item.lineId !== row.lineId,
//                             ),
//                           )
//                         }
//                       >
//                         <Icon name="close" size={14} />
//                       </Button>
//                     </td>

//                     <td>{row.lineId}</td>

//                     <td>
//                       <Input
//                         value={row.itemCode}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     itemCode: event.target.value,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                         maxLength={50}
//                       />
//                     </td>

//                     <td>
//                       <Input
//                         value={row.itemName}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     itemName: event.target.value,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                         maxLength={120}
//                       />
//                     </td>

//                     <td>
//                       <Input
//                         type="number"
//                         min="0.01"
//                         step="0.01"
//                         value={row.quantity}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     quantity:
//                                       Number(event.target.value) || 0,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                       />
//                     </td>

//                     <td>
//                       <Input
//                         type="number"
//                         min="0"
//                         step="0.01"
//                         value={row.unitCost}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     unitCost:
//                                       Number(event.target.value) || 0,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                       />
//                     </td>

//                     <td>
//                       <Select
//                         value={row.taxCode}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     taxCode: event.target.value,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                       >
//                         <option>GST 0%</option>
//                         <option>GST 5%</option>
//                         <option>GST 12%</option>
//                         <option>GST 18%</option>
//                         <option>GST 28%</option>
//                       </Select>
//                     </td>

//                     <td>
//                       <Input
//                         value={row.warehouse}
//                         onChange={(event) =>
//                           setRows((current) =>
//                             current.map((item) =>
//                               item.lineId === row.lineId
//                                 ? {
//                                     ...item,
//                                     warehouse: event.target.value,
//                                   }
//                                 : item,
//                             ),
//                           )
//                         }
//                       />
//                     </td>

//                     <td className="apcn-num">
//                       {formatCurrency(
//                         row.quantity * row.unitCost,
//                       )}
//                     </td>
//                   </tr>
//                 ))}

//                 {!rows.length && (
//                   <tr>
//                     <td colSpan={9} className="apcn-empty">
//                       Enter item details above or copy from a Goods Return.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </section>

//         <section className="apcn-card">
//           <div className="apcn-card-head">
//             <span className="apcn-card-title">
//               <span className="apcn-badge">
//                 <Icon name="grid" size={13} />
//               </span>
//               Supplier &amp; document details
//             </span>
//           </div>

//           <div className="apcn-right-body">
//             <div className="apcn-meta-grid">
//               <label className="apcn-field">
//                 <span>DocNum</span>
//                 <div className="apcn-pair">
//                   <Select
//                     value={series}
//                     onChange={(event) =>
//                       setSeries(event.target.value)
//                     }
//                   >
//                     <option value="">Select</option>
//                   </Select>
//                   <Input
//                     value={searchNumber}
//                     onChange={(event) =>
//                       setSearchNumber(event.target.value)
//                     }
//                   />
//                 </div>
//               </label>

//               <label className="apcn-field">
//                 <span>Register Mode</span>
//                 <Input value="APCreditNote" readOnly />
//               </label>

//               <SupplierLookupField
//                 label="Supplier Code"
//                 searchBy="code"
//                 value={supplierCode}
//                 placeholder="Search supplier code"
//                 onValueChange={setSupplierCode}
//                 onSelect={selectSupplier}
//               />

//               <SupplierLookupField
//                 label="Supplier Name"
//                 searchBy="name"
//                 value={supplierName}
//                 placeholder="Search supplier name"
//                 onValueChange={setSupplierName}
//                 onSelect={selectSupplier}
//               />

//               <SupplierLookupField
//                 label="Mobile No"
//                 searchBy="phone"
//                 value={phone}
//                 placeholder="Search mobile number"
//                 onValueChange={setPhone}
//                 onSelect={selectSupplier}
//               />

//               <label className="apcn-field">
//                 <span>Ship From</span>
//                 <Select
//                   value={shipFrom}
//                   onChange={(event) =>
//                     setShipFrom(event.target.value)
//                   }
//                 >
//                   <option value="">Select Ship From</option>
//                   {shipFromList.map((address) => (
//                     <option key={address} value={address}>
//                       {address}
//                     </option>
//                   ))}
//                 </Select>
//               </label>

//               <label className="apcn-field">
//                 <span>Street</span>
//                 <Input
//                   value={street}
//                   onChange={(event) =>
//                     setStreet(event.target.value)
//                   }
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Block</span>
//                 <Input
//                   value={block}
//                   onChange={(event) =>
//                     setBlock(event.target.value)
//                   }
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>City</span>
//                 <Input
//                   value={city}
//                   onChange={(event) =>
//                     setCity(event.target.value)
//                   }
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>ZipCode</span>
//                 <Input
//                   value={zipCode}
//                   onChange={(event) =>
//                     setZipCode(event.target.value)
//                   }
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Received Date</span>
//                 <Input
//                   type="date"
//                   value={receivedDate}
//                   onChange={(event) =>
//                     setReceivedDate(event.target.value)
//                   }
//                   required
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Supplier Invoice Date</span>
//                 <Input
//                   type="date"
//                   value={supplierInvoiceDate}
//                   onChange={(event) =>
//                     setSupplierInvoiceDate(event.target.value)
//                   }
//                   required
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Trans. Type</span>
//                 <Select
//                   value={transactionType}
//                   onChange={(event) =>
//                     setTransactionType(
//                       event.target.value as APCreditNoteDetails["transactionType"],
//                     )
//                   }
//                 >
//                   <option>GST Tax Invoice</option>
//                   <option>Bill of Supply</option>
//                   <option>Export Invoice</option>
//                 </Select>
//               </label>

//               <label className="apcn-field">
//                 <span>GST No</span>
//                 <Input
//                   value={gstNumber}
//                   onChange={(event) =>
//                     setGstNumber(event.target.value)
//                   }
//                   maxLength={20}
//                 />
//               </label>

//               <label className="apcn-field apcn-span-2">
//                 <span>Serial No</span>
//                 <div className="apcn-pair">
//                   <Input
//                     value={serialNumber}
//                     onChange={(event) =>
//                       setSerialNumber(event.target.value)
//                     }
//                     maxLength={50}
//                   />
//                   <Button
//                     type="button"
//                     variant="secondary"
//                     onClick={createSerial}
//                   >
//                     Serial
//                   </Button>
//                 </div>
//               </label>

//               <label className="apcn-field">
//                 <span>Vendor Ref.No</span>
//                 <Input
//                   value={vendorReference}
//                   onChange={(event) =>
//                     setVendorReference(event.target.value)
//                   }
//                   maxLength={100}
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Indicator</span>
//                 <Select
//                   value={indicator}
//                   onChange={(event) =>
//                     setIndicator(
//                       event.target.value as APCreditNoteDetails["indicator"],
//                     )
//                   }
//                 >
//                   <option>Default</option>
//                   <option>Information</option>
//                   <option>Warning</option>
//                 </Select>
//               </label>

//               <label className="apcn-field">
//                 <span>Remarks</span>
//                 <Input
//                   value={remarks}
//                   onChange={(event) =>
//                     setRemarks(event.target.value)
//                   }
//                   maxLength={500}
//                   placeholder="Enter remarks"
//                 />
//               </label>
//             </div>

//             <div className="apcn-amounts">
//               <label className="apcn-field">
//                 <span>Total Before Discount</span>
//                 <Input value={formatCurrency(subtotal)} readOnly />
//               </label>

//               <label className="apcn-field">
//                 <span>Freight</span>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   min="0"
//                   value={freight}
//                   onChange={(event) =>
//                     setFreight(event.target.value)
//                   }
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Discount (%)</span>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   min="0"
//                   max="100"
//                   value={discountPercent}
//                   onChange={(event) =>
//                     setDiscountPercent(event.target.value)
//                   }
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Discount Amount</span>
//                 <Input
//                   value={formatCurrency(discountAmount)}
//                   readOnly
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Rounding</span>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   value={rounding}
//                   onChange={(event) =>
//                     setRounding(event.target.value)
//                   }
//                 />
//               </label>

//               <label className="apcn-field">
//                 <span>Tax</span>
//                 <Input value={formatCurrency(tax)} readOnly />
//               </label>

//               <label className="apcn-field">
//                 <span>Total</span>
//                 <Input value={formatCurrency(total)} readOnly />
//               </label>
//             </div>
//           </div>
//         </section>
//       </div>

//       <div className="apcn-actions">
//         <div className="apcn-actions-right">
//           <label className="apcn-einvoice">
//             <span>E-Invoice</span>
//             <Select
//               value={eInvoice}
//               onChange={(event) =>
//                 setEInvoice(event.target.value)
//               }
//             >
//               <option value="">Select</option>
//               <option value="Enabled">Enabled</option>
//               <option value="Disabled">Disabled</option>
//               <option value="Pending">Pending</option>
//               <option value="Generated">Generated</option>
//             </Select>
//           </label>

//           <button
//             type="button"
//             className="apcn-btn"
//             onClick={copyFromDeliverySheet}
//           >
//             Copy From DS
//           </button>

//           <button
//             type="button"
//             className="apcn-btn"
//             onClick={copyFromGoodsReturn}
//           >
//             Copy From GReturn
//           </button>
//         </div>

//         <div className="apcn-actions-left">
//           <button
//             type="submit"
//             className="apcn-btn"
//             disabled={saving}
//           >
//             {saving ? "Saving..." : "ADD"}
//           </button>

//           <button
//             type="button"
//             className="apcn-btn"
//             onClick={onCancel}
//           >
//             CANCEL
//           </button>

//           <button
//             type="button"
//             className="apcn-btn"
//             onClick={searchCreditNote}
//           >
//             SEARCH
//           </button>
//         </div>
//       </div>
//     </form>
//   );
// }
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";

import type {
  APCreditNoteDetails,
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GRPORow,
} from "@/types/pos";

import {
  searchSuppliers,
  getSupplierDetails,
  type SearchBy,
  type SupplierSearchResult,
} from "@/services/ap-credit-note-api";

type APCreditNoteFormProps = {
  currentDate: string;
  existingCreditNotes: BusinessTransaction[];
  goodsReturns: BusinessTransaction[];
  onCancel: () => void;
  onFindCreditNote: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
  userId?: number | string;
};

type SupplierLookupFieldProps = {
  label: string;
  searchBy: SearchBy;
  value: string;
  placeholder: string;
  onValueChange: (value: string) => void;
  onSelect: (supplier: SupplierSearchResult) => void;
};

function numeric(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function SupplierLookupField({
  label,
  searchBy,
  value,
  placeholder,
  onValueChange,
  onSelect,
}: SupplierLookupFieldProps) {
  const [options, setOptions] = useState<SupplierSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const abortRef = useRef<AbortController | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typedRef = useRef(false);

  useEffect(() => {
    if (!typedRef.current) {
      setOptions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const query = value.trim();

    abortRef.current?.abort();

    if (query.length < 2) {
      setOptions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const results = await searchSuppliers(
          query,
          searchBy,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setOptions(results);
          setOpen(results.length > 0 && typedRef.current);
          setActiveIndex(-1);
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          !(error instanceof DOMException && error.name === "AbortError")
        ) {
          setOptions([]);
          setOpen(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, searchBy]);

  function chooseSupplier(supplier: SupplierSearchResult) {
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
    }

    typedRef.current = false;

    onValueChange(
      searchBy === "code"
        ? supplier.custId
        : searchBy === "phone"
          ? supplier.phoneNo
          : supplier.custName,
    );

    setOpen(false);
    setOptions([]);
    setActiveIndex(-1);
    onSelect(supplier);
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        Math.min(current + 1, options.length - 1),
      );
    }

    if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    }

    if (event.key === "Enter" && open && options.length) {
      event.preventDefault();
      const selected = options[activeIndex >= 0 ? activeIndex : 0];
      chooseSupplier(selected);
    }

    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div className={`apcn-field apcn-supplier-lookup is-${searchBy}`}>
      <span>{label}</span>

      <div className="apcn-supplier-input-wrap">
        <Input
          value={value}
          placeholder={placeholder}
          onChange={(event) => {
            typedRef.current = true;
            onValueChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (options.length) setOpen(true);
          }}
          onBlur={() => {
            typedRef.current = false;
            blurTimerRef.current = setTimeout(() => {
              setOpen(false);
            }, 180);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />

        {loading && (
          <span className="apcn-lookup-loading">Loading...</span>
        )}

        {open && options.length > 0 && (
          <div className="apcn-supplier-dropdown" style={{ zIndex: 1000 }}>
            {options.map((supplier, index) => (
              <button
                key={`${supplier.custId}-${index}`}
                type="button"
                className={`apcn-supplier-option ${
                  index === activeIndex ? "active" : ""
                }`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  chooseSupplier(supplier);
                }}
              >
                <strong>{supplier.custId}</strong>
                <span>{supplier.custName}</span>
                <small>{supplier.phoneNo}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function APCreditNoteForm({
  currentDate,
  existingCreditNotes,
  goodsReturns,
  onCancel,
  onFindCreditNote,
  onSave,
  userId,
}: APCreditNoteFormProps) {
  const { notify } = useToast();

  const [supplierName, setSupplierName] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [shipFrom, setShipFrom] = useState("");
  const [shipFromList, setShipFromList] = useState<string[]>([]);

  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] =
    useState(currentDate);

  const [transactionType, setTransactionType] =
    useState<APCreditNoteDetails["transactionType"]>(
      "GST Tax Invoice",
    );

  const [gstNumber, setGstNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");

  const [itemCode, setItemCode] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [itemUnitCost, setItemUnitCost] = useState("0");
  const [itemTaxCode, setItemTaxCode] = useState("GST 0%");
  const [itemWarehouse, setItemWarehouse] = useState("");

  const [chooseFrom, setChooseFrom] =
    useState<"Item" | "BarCode">("Item");

  const [itemSearch, setItemSearch] = useState("");

  const [itemSearchResults, setItemSearchResults] = useState<
    { itemCode: string; itemName: string }[]
  >([]);

  const [itemSearchLoading, setItemSearchLoading] = useState(false);
  const [showItemResults, setShowItemResults] = useState(false);

  const [rows, setRows] = useState<GRPORow[]>([]);
  const [vendorReference, setVendorReference] = useState("");

  const [indicator, setIndicator] =
    useState<APCreditNoteDetails["indicator"]>("Default");

  const [remarks, setRemarks] = useState("");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [eInvoice, setEInvoice] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [series, setSeries] = useState("");
  const [saving, setSaving] = useState(false);

  const shellRef = useRef<HTMLFormElement>(null);
  const latestSupplier = useRef("");

  // Calculate item quantity, subtotal, discount, tax and total.
  const totalQuantity = useMemo(
    () =>
      rows.reduce(
        (sum, row) => sum + Number(row.quantity || 0),
        0,
      ),
    [rows],
  );

  const subtotal = useMemo(
    () =>
      round(
        rows.reduce(
          (sum, row) =>
            sum +
            Number(row.quantity || 0) *
              Number(row.unitCost || 0),
          0,
        ),
      ),
    [rows],
  );

  const discountAmount = useMemo(
    () =>
      round(
        subtotal * (numeric(discountPercent) / 100),
      ),
    [subtotal, discountPercent],
  );

  const tax = useMemo(() => {
    const discountRate = numeric(discountPercent) / 100;

    return round(
      rows.reduce((sum, row) => {
        const lineAmount =
          Number(row.quantity || 0) *
          Number(row.unitCost || 0);

        const taxMatch = String(row.taxCode || "").match(
          /(\d+(?:\.\d+)?)\s*%/,
        );

        const taxRate = taxMatch ? Number(taxMatch[1]) : 0;

        const discountedAmount =
          lineAmount * (1 - discountRate);

        return sum + discountedAmount * (taxRate / 100);
      }, 0),
    );
  }, [rows, discountPercent]);

  const total = useMemo(
    () =>
      round(
        subtotal -
          discountAmount +
          numeric(freight) +
          numeric(rounding) +
          tax,
      ),
    [subtotal, discountAmount, freight, rounding, tax],
  );

  // Supplier selection -> fetch supplier details from API.
  async function selectSupplier(supplier: SupplierSearchResult) {
    try {
      latestSupplier.current = supplier.custId;

      const details = await getSupplierDetails(supplier.custId);

      const selected = Array.isArray(details)
        ? details[0]
        : details;

      if (!selected) {
        notify("Supplier details not found.");
        return;
      }

      if (latestSupplier.current !== supplier.custId) {
        return;
      }

      setSupplierCode(selected.cardCode || supplier.custId);
      setSupplierName(selected.cardName || supplier.custName);
      setPhone(supplier.phoneNo || "");
      setStreet(selected.street || "");
      setBlock(selected.block || "");
      setCity(selected.city || "");
      setZipCode(selected.zipCode || "");
      setGstNumber(
        selected.gsTinNo || selected.gstinNo || "",
      );

      setShipFrom("");
      setShipFromList([]);
    } catch (error) {
      notify(`Supplier details error: ${String(error)}`);
    }
  }

  // Supplier code -> API -> Ship From.
 useEffect(() => {
  const code = supplierCode.trim();

  if (code.length < 5) {
    setShipFromList([]);
    setShipFrom("");
    return;
  }

  const controller = new AbortController();

  const timer = setTimeout(async () => {
    try {
      console.log("Ship From API called");
      console.log("User ID:", userId);
      console.log("Supplier Code:", code);

      const response = await fetch(
        "https://localhost:7135/api/APCreditNote/GetAPShipFromList",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            userId: String(userId ?? "1"),
            supplierCode: code,
          }),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        throw new Error(
          `Ship From API failed: ${response.status} ${await response.text()}`
        );
      }

      const data = await response.json();

      console.log("Ship From API Response:", data);

      const resultList = Array.isArray(data)
        ? data
        : Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.items)
            ? data.items
            : [];

      const addresses = [
        ...new Set(
          resultList
            .map((item: any) =>
              String(item.address ?? item.Address ?? "").trim()
            )
            .filter(Boolean)
        ),
      ];

      if (!controller.signal.aborted) {
        console.log("Ship From Addresses:", addresses);

        // setShipFromList(addresses);
        // setShipFrom(addresses[0] ?? "");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Ship From API Error:", error);
        setShipFromList([]);
        setShipFrom("");
        notify(`Ship From error: ${String(error)}`);
      }
    }
  }, 500);

  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [supplierCode, userId, notify]);
  // Item search API.
  
  // Item search API - fetch backend results while typing.
  useEffect(() => {
    const query = itemSearch.trim();

    if (!query) {
      setItemSearchResults([]);
      setShowItemResults(false);
      setItemSearchLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setItemSearchLoading(true);

      try {
        const response = await fetch(
          "https://localhost:7135/api/APCreditNote/search-item",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              searchText: query,
              regMode: "APCreditNote",

searchType: chooseFrom === "BarCode" ? "Barcode" : "Item",        
      whsPrefix: itemWarehouse.trim(),
            }),
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `API Error: ${response.status} ${await response.text()}`
          );
        }

        const data = await response.json();

        console.log("API RESPONSE:", data);

        // Support direct arrays and common wrapped API responses.
        const resultList = Array.isArray(data)
          ? data
          : Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.items)
              ? data.items
              : [];

        const mapped = resultList.map((item: any) => ({
          itemCode: String(
            item.code ??
            item.Code ??
            item.itemCode ??
            item.ItemCode ??
            ""
          ),
          itemName: String(
            item.desc ??
            item.Desc ??
            item.itemName ??
            item.ItemName ??
            ""
          ),
        })).filter(
          (item: { itemCode: string; itemName: string }) =>
            item.itemCode || item.itemName
        );

        console.log("MAPPED DROPDOWN RESULTS:", mapped);

        if (!controller.signal.aborted) {
          setItemSearchResults(mapped);
          setShowItemResults(mapped.length > 0);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("ITEM SEARCH ERROR:", error);
          setItemSearchResults([]);
          setShowItemResults(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setItemSearchLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [itemSearch, chooseFrom, itemWarehouse]);


  // Select item from API results.
  function selectAPItem(item: {
    itemCode: string;
    itemName: string;
  }) {
    setItemCode(item.itemCode);
    setItemName(item.itemName);

    setItemSearch("");
    setItemSearchResults([]);
    setShowItemResults(false);
  }

  // Existing Add Item functionality.
  function addItem() {
    const code = itemCode.trim();
    const name = itemName.trim();
    const quantity = Number(itemQuantity);
    const unitCost = Number(itemUnitCost);

    if (!code || !name) {
      notify("Enter both item code and item name.");
      return;
    }

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > 1_000_000
    ) {
      notify("Enter a valid credit note quantity.");
      return;
    }

    if (!Number.isFinite(unitCost) || unitCost < 0) {
      notify("Enter a valid unit cost.");
      return;
    }

    if (rows.length >= 50) {
      notify("An AP credit note can contain at most 50 item rows.");
      return;
    }

    setRows((current) => [
      ...current,
      {
        lineId:
          Math.max(0, ...current.map((row) => row.lineId)) + 1,
        itemCode: code,
        itemName: name,
        quantity,
        unitCost,
        taxCode: itemTaxCode,
        warehouse: itemWarehouse.trim(),
      },
    ]);

    setItemCode("");
    setItemName("");
    setItemQuantity("1");
    setItemUnitCost("0");
    setItemTaxCode("GST 0%");
    setItemWarehouse("");
  }

  function copyFromGoodsReturn() {
    const source = goodsReturns.find(
      (record) => record.goodsReturn?.rows.length,
    );

    if (!source?.goodsReturn) {
      notify("No saved Goods Return item rows are available to copy.");
      return;
    }

    setRows(source.goodsReturn.rows.map((row) => ({ ...row })));
    setSupplierName(source.party);
    setSupplierCode(source.goodsReturn.supplierCode);
    setPhone(source.goodsReturn.phone);
    setStreet(source.goodsReturn.street);
    setBlock(source.goodsReturn.block);
    setCity(source.goodsReturn.city);
    setZipCode(source.goodsReturn.zipCode);

    latestSupplier.current = source.goodsReturn.supplierCode;

    setShipFromList(
      source.goodsReturn.shipFrom
        ? [source.goodsReturn.shipFrom]
        : [],
    );

    setShipFrom(source.goodsReturn.shipFrom);
    setGstNumber(source.goodsReturn.gstNumber);
    setSupplierInvoiceDate(
      source.goodsReturn.supplierInvoiceDate,
    );
    setVendorReference(
      source.goodsReturn.vendorReference || source.reference,
    );
    setIndicator(
      source.goodsReturn.indicator as APCreditNoteDetails["indicator"],
    );

    notify(`Copied supplier and item details from ${source.id}.`);
  }

  function copyFromDeliverySheet() {
    notify(
      "Delivery Sheet records are not available in this workspace yet.",
    );
  }

  function createSerial() {
    setSerialNumber(
      `APCN-${currentDate.replace(/-/g, "")}-${String(
        existingCreditNotes.length + 1,
      ).padStart(3, "0")}`,
    );
  }

  function searchCreditNote() {
    const query = searchNumber.trim().toLowerCase();

    if (!query) {
      notify("Enter an AP credit note number to search.");
      return;
    }

    const record = existingCreditNotes.find(
      (item) =>
        item.id.toLowerCase() === query ||
        item.apCreditNote?.serialNumber.toLowerCase() === query ||
        item.reference.toLowerCase() === query,
    );

    if (!record) {
      notify("No AP credit note found with that number.");
      return;
    }

    onFindCreditNote(record);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supplierCode.trim() || supplierName.trim().length < 2) {
      notify("Select a supplier from the search results.");
      return;
    }

    if (
      !rows.length ||
      rows.some(
        (row) =>
          !row.itemCode.trim() ||
          !row.itemName.trim() ||
          !Number.isFinite(row.quantity) ||
          row.quantity <= 0 ||
          !Number.isFinite(row.unitCost) ||
          row.unitCost < 0,
      )
    ) {
      notify(
        "Add credit note items and check each item code, quantity, and unit cost.",
      );
      return;
    }

    if (
      subtotal <= 0 ||
      total <= 0 ||
      subtotal > 1_000_000_000
    ) {
      notify("Enter a valid credit note amount.");
      return;
    }

    if (
      numeric(discountPercent) < 0 ||
      numeric(discountPercent) > 100 ||
      numeric(freight) < 0 ||
      Math.abs(numeric(rounding)) > 100_000
    ) {
      notify("Check freight, discount, and rounding values.");
      return;
    }

    const apCreditNote: APCreditNoteDetails = {
      supplierCode: supplierCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      shipFrom,
      serialNumber: serialNumber.trim(),
      gstNumber: gstNumber.trim(),
      receivedDate,
      supplierInvoiceDate,
      registerMode: "APCreditNote",
      transactionType,
      rows,
      totalQuantity,
      vendorReference: vendorReference.trim(),
      totalBeforeDiscount: subtotal,
      freight: numeric(freight),
      discountPercent: numeric(discountPercent),
      discountAmount,
      rounding: numeric(rounding),
      tax,
      total,
      remarks: remarks.trim(),
      indicator,
      eInvoice: Boolean(eInvoice && eInvoice !== "Disabled"),
    };

    const input: CreateBusinessTransactionInput = {
      party: supplierName.trim(),
      amount: total,
      date: receivedDate,
      reference:
        vendorReference.trim() ||
        serialNumber.trim() ||
        "AP Credit Note",
      details: `${totalQuantity} units · ${rows.length} item${
        rows.length === 1 ? "" : "s"
      }`,
      apCreditNote,
    };

    setSaving(true);

    try {
      await onSave(input);
    } catch (error) {
      notify(`Save failed: ${String(error)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      ref={shellRef}
      noValidate
      className="apcn-shell"
      onSubmit={submit}
    >
      <div className="apcn-topbar">
        <div className="apcn-topbar-group">
          <span className="apcn-pill">MODE: APCreditNote</span>
          <span className="apcn-pill">{transactionType}</span>

          <Button
            type="button"
            variant="secondary"
            onClick={() => window.print()}
          >
            <Icon name="receipt" size={14} /> Print
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={createSerial}
          >
            Serial
          </Button>
        </div>

        <div className="apcn-topbar-group">
          <span className="apcn-stat">
            Items <strong>{rows.length}</strong>
          </span>

          <span className="apcn-stat">
            Total Qty <strong>{totalQuantity}</strong>
          </span>

          <div className="apcn-search-wrap">
            <Input
              value={searchNumber}
              onChange={(event) =>
                setSearchNumber(event.target.value)
              }
              placeholder="Search APCN no."
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  searchCreditNote();
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="apcn-grid">
        <section className="apcn-card">
          <div className="apcn-card-head">
            <span className="apcn-card-title">
              <span className="apcn-badge">
                <Icon name="grid" size={13} />
              </span>
              Credit note items
            </span>

            <div className="apcn-topbar-group">
              <span className="apcn-stat">
                Lines <strong>{rows.length}</strong>
              </span>

              <span className="apcn-stat">
                Total Qty <strong>{totalQuantity}</strong>
              </span>
            </div>
          </div>

          {/* Choose From and Search Item */}
          {/* Choose From and large Search Item */}
<div className="apcn-item-entry apcn-item-search-row">
  <label className="apcn-field apcn-choose">
    <span>Choose From</span>

    <Select
      value={chooseFrom}
      onChange={(event) => {
        setChooseFrom(
          event.target.value as "Item" | "BarCode",
        );
        setItemSearch("");
        setItemSearchResults([]);
        setShowItemResults(false);
      }}
    >
      <option value="Item">Item</option>
      <option value="BarCode">Barcode</option>
    </Select>
  </label>

  <div className="apcn-field apcn-item-search">
    <span>Search Item</span>

    <div className="apcn-search-input-row">
      <Input
        value={itemSearch}
        onChange={(event) => {
          setItemSearch(event.target.value);
          setShowItemResults(true);
        }}
        placeholder="Search item code or name"
        autoComplete="off"
      />

      {itemSearchLoading && <small>Searching...</small>}

      {showItemResults && itemSearchResults.length > 0 && (
        <div className="apcn-item-dropdown">
          {itemSearchResults.map((item, index) => (
           <button
  key={`${item.itemCode}-${index}`}
  type="button"
  className="apcn-item-option"
  style={{
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    textAlign: "left",
    gap: "20px",
    whiteSpace: "nowrap",
  }}
  onMouseDown={(event) => {
    event.preventDefault();
    selectAPItem(item);
  }}
>
  <strong style={{ minWidth: "190px", flexShrink: 0 }}>
    {item.itemCode}
  </strong>

  <span style={{ flex: 1 }}>
    {item.itemName}
  </span>
</button>
          ))}
        </div>
      )}
    </div>
  </div>

 </div>




          {/* Item table */}
          <div className="apcn-table-wrap">
            <table className="apcn-table">
              <thead>
                <tr>
                  <th>DELETE</th>
                  <th>LINE ID</th>
                  <th>ITEM CODE</th>
                  <th>ITEM NAME</th>
                  <th>QTY</th>
                  <th>UNIT COST</th>
                  <th>TAX CODE</th>
                  <th>WAREHOUSE</th>
                  <th>TOTAL</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => (
                  <tr key={row.lineId}>
                    <td>
                      <Button
                        type="button"
                        variant="plain"
                        aria-label={`Delete ${row.itemName}`}
                        onClick={() =>
                          setRows((current) =>
                            current.filter(
                              (item) => item.lineId !== row.lineId,
                            ),
                          )
                        }
                      >
                        <Icon name="close" size={14} />
                      </Button>
                    </td>

                    <td>{row.lineId}</td>

                    <td>
                      <Input
                        value={row.itemCode}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    itemCode: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                        maxLength={50}
                      />
                    </td>

                    <td>
                      <Input
                        value={row.itemName}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    itemName: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                        maxLength={120}
                      />
                    </td>

                    <td>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={row.quantity}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    quantity:
                                      Number(event.target.value) || 0,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </td>

                    <td>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.unitCost}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    unitCost:
                                      Number(event.target.value) || 0,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </td>

                    <td>
                      <Select
                        value={row.taxCode}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    taxCode: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                      >
                        <option>GST 0%</option>
                        <option>GST 5%</option>
                        <option>GST 12%</option>
                        <option>GST 18%</option>
                        <option>GST 28%</option>
                      </Select>
                    </td>

                    <td>
                      <Input
                        value={row.warehouse}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.lineId === row.lineId
                                ? {
                                    ...item,
                                    warehouse: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </td>

                    <td className="apcn-num">
                      {formatCurrency(
                        row.quantity * row.unitCost,
                      )}
                    </td>
                  </tr>
                ))}

                {!rows.length && (
                  <tr>
                    <td colSpan={9} className="apcn-empty">
                      Enter item details above or copy from a Goods Return.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Supplier & document details */}
        <section className="apcn-card">
          <div className="apcn-card-head">
            <span className="apcn-card-title">
              <span className="apcn-badge">
                <Icon name="grid" size={13} />
              </span>
              Supplier &amp; document details
            </span>
          </div>

          <div className="apcn-right-body">
            <div className="apcn-meta-grid">
              <label className="apcn-field">
                <span>DocNum</span>

                <div className="apcn-pair">
                  <Select
                    value={series}
                    onChange={(event) =>
                      setSeries(event.target.value)
                    }
                  >
                    <option value="">Select</option>
                  </Select>

                  <Input
                    value={searchNumber}
                    onChange={(event) =>
                      setSearchNumber(event.target.value)
                    }
                  />
                </div>
              </label>

              <label className="apcn-field">
                <span>Register Mode</span>
                <Input value="APCreditNote" readOnly />
              </label>

              <SupplierLookupField
                label="Supplier Code"
                searchBy="code"
                value={supplierCode}
                placeholder="Search supplier code"
                onValueChange={setSupplierCode}
                onSelect={selectSupplier}
              />

              <SupplierLookupField
                label="Supplier Name"
                searchBy="name"
                value={supplierName}
                placeholder="Search supplier name"
                onValueChange={setSupplierName}
                onSelect={selectSupplier}
              />

              <SupplierLookupField
                label="Mobile No"
                searchBy="phone"
                value={phone}
                placeholder="Search mobile number"
                onValueChange={setPhone}
                onSelect={selectSupplier}
              />

              <label className="apcn-field">
                <span>Ship From</span>

                <Select
                  value={shipFrom}
                  onChange={(event) =>
                    setShipFrom(event.target.value)
                  }
                >
                  <option value="">Select Ship From</option>

                  {shipFromList.map((address) => (
                    <option key={address} value={address}>
                      {address}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="apcn-field">
                <span>Street</span>
                <Input
                  value={street}
                  onChange={(event) =>
                    setStreet(event.target.value)
                  }
                  maxLength={100}
                />
              </label>

              <label className="apcn-field">
                <span>Block</span>
                <Input
                  value={block}
                  onChange={(event) =>
                    setBlock(event.target.value)
                  }
                  maxLength={100}
                />
              </label>

              <label className="apcn-field">
                <span>City</span>
                <Input
                  value={city}
                  onChange={(event) =>
                    setCity(event.target.value)
                  }
                  maxLength={100}
                />
              </label>

              <label className="apcn-field">
                <span>ZipCode</span>
                <Input
                  value={zipCode}
                  onChange={(event) =>
                    setZipCode(event.target.value)
                  }
                  maxLength={20}
                />
              </label>

              <label className="apcn-field">
                <span>Received Date</span>
                <Input
                  type="date"
                  value={receivedDate}
                  onChange={(event) =>
                    setReceivedDate(event.target.value)
                  }
                  required
                />
              </label>

              <label className="apcn-field">
                <span>Supplier Invoice Date</span>
                <Input
                  type="date"
                  value={supplierInvoiceDate}
                  onChange={(event) =>
                    setSupplierInvoiceDate(event.target.value)
                  }
                  required
                />
              </label>

              <label className="apcn-field">
                <span>Trans. Type</span>

                <Select
                  value={transactionType}
                  onChange={(event) =>
                    setTransactionType(
                      event.target.value as APCreditNoteDetails["transactionType"],
                    )
                  }
                >
                  <option>GST Tax Invoice</option>
                  <option>Bill of Supply</option>
                  <option>Export Invoice</option>
                </Select>
              </label>

              <label className="apcn-field">
                <span>GST No</span>
                <Input
                  value={gstNumber}
                  onChange={(event) =>
                    setGstNumber(event.target.value)
                  }
                  maxLength={20}
                />
              </label>

              <label className="apcn-field apcn-span-2">
                <span>Serial No</span>

                <div className="apcn-pair">
                  <Input
                    value={serialNumber}
                    onChange={(event) =>
                      setSerialNumber(event.target.value)
                    }
                    maxLength={50}
                  />

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={createSerial}
                  >
                    Serial
                  </Button>
                </div>
              </label>

              <label className="apcn-field">
                <span>Vendor Ref.No</span>
                <Input
                  value={vendorReference}
                  onChange={(event) =>
                    setVendorReference(event.target.value)
                  }
                  maxLength={100}
                />
              </label>

              <label className="apcn-field">
                <span>Indicator</span>

                <Select
                  value={indicator}
                  onChange={(event) =>
                    setIndicator(
                      event.target.value as APCreditNoteDetails["indicator"],
                    )
                  }
                >
                  <option>Default</option>
                  <option>Information</option>
                  <option>Warning</option>
                </Select>
              </label>

              <label className="apcn-field">
                <span>Remarks</span>
                <Input
                  value={remarks}
                  onChange={(event) =>
                    setRemarks(event.target.value)
                  }
                  maxLength={500}
                  placeholder="Enter remarks"
                />
              </label>
            </div>

            <div className="apcn-amounts">
              <label className="apcn-field">
                <span>Total Before Discount</span>
                <Input value={formatCurrency(subtotal)} readOnly />
              </label>

              <label className="apcn-field">
                <span>Freight</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={freight}
                  onChange={(event) =>
                    setFreight(event.target.value)
                  }
                />
              </label>

              <label className="apcn-field">
                <span>Discount (%)</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(event) =>
                    setDiscountPercent(event.target.value)
                  }
                />
              </label>

              <label className="apcn-field">
                <span>Discount Amount</span>
                <Input
                  value={formatCurrency(discountAmount)}
                  readOnly
                />
              </label>

              <label className="apcn-field">
                <span>Rounding</span>
                <Input
                  type="number"
                  step="0.01"
                  value={rounding}
                  onChange={(event) =>
                    setRounding(event.target.value)
                  }
                />
              </label>

              <label className="apcn-field">
                <span>Tax</span>
                <Input value={formatCurrency(tax)} readOnly />
              </label>

              <label className="apcn-field">
                <span>Total</span>
                <Input value={formatCurrency(total)} readOnly />
              </label>
            </div>
          </div>
        </section>
      </div>

      <div className="apcn-actions">
        <div className="apcn-actions-right">
          <label className="apcn-einvoice">
            <span>E-Invoice</span>

            <Select
              value={eInvoice}
              onChange={(event) =>
                setEInvoice(event.target.value)
              }
            >
              <option value="">Select</option>
              <option value="Enabled">Enabled</option>
              <option value="Disabled">Disabled</option>
              <option value="Pending">Pending</option>
              <option value="Generated">Generated</option>
            </Select>
          </label>

          <button
            type="button"
            className="apcn-btn"
            onClick={copyFromDeliverySheet}
          >
            Copy From DS
          </button>

          <button
            type="button"
            className="apcn-btn"
            onClick={copyFromGoodsReturn}
          >
            Copy From GReturn
          </button>
        </div>

        <div className="apcn-actions-left">
          <button
            type="submit"
            className="apcn-btn"
            disabled={saving}
          >
            {saving ? "Saving..." : "ADD"}
          </button>

          <button
            type="button"
            className="apcn-btn"
            onClick={onCancel}
          >
            CANCEL
          </button>

          <button
            type="button"
            className="apcn-btn"
            onClick={searchCreditNote}
          >
            SEARCH
          </button>
        </div>
      </div>
    </form>
  );
}