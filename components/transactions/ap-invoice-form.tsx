"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";
import type {
  APInvoiceDetails,
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GRPORow,
} from "@/types/pos";

type APInvoiceFormProps = {
  currentDate: string;
  existingInvoices: BusinessTransaction[];
  goodsReceipts: BusinessTransaction[];
  onCancel: () => void;
  onFindInvoice: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const suppliers = [
  { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", block: "", city: "Kochi", zipCode: "682001" },
  { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", block: "", city: "Ernakulam", zipCode: "682011" },
  { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", block: "", city: "Thrissur", zipCode: "680001" },
];

const products = [
  { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
  { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
  { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
  { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
  { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
];

function numeric(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function APInvoiceForm({
  currentDate,
  existingInvoices,
  goodsReceipts,
  onCancel,
  onFindInvoice,
  onSave,
}: APInvoiceFormProps) {
  const { notify } = useToast();
  const [supplierName, setSupplierName] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [shipFrom, setShipFrom] = useState("Main");
  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
  const [transactionType, setTransactionType] = useState<APInvoiceDetails["transactionType"]>("GST Tax Invoice");
  const [gstNumber, setGstNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [rows, setRows] = useState<GRPORow[]>([]);
  const [vendorReference, setVendorReference] = useState("");
  const [remarks, setRemarks] = useState("");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [appliedAmount, setAppliedAmount] = useState("0");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const matchingProducts = useMemo(() => {
    const query = itemSearch.trim().toLowerCase();
    return products.filter((product) =>
      !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
    );
  }, [itemSearch]);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const subtotal = Math.round(rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100) / 100;
  const discountAmount = Math.round(subtotal * numeric(discountPercent)) / 100;
  const tax = Math.round(rows.reduce((sum, row) => {
    const rate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
    return sum + row.quantity * row.unitCost * (1 - numeric(discountPercent) / 100) * rate / 100;
  }, 0) * 100) / 100;
  const total = Math.round((subtotal - discountAmount + numeric(freight) + numeric(rounding) + tax) * 100) / 100;
  const applied = numeric(appliedAmount);
  const balanceDue = Math.max(0, Math.round((total - applied) * 100) / 100);

  function selectSupplier(name: string) {
    setSupplierName(name);
    const supplier = suppliers.find((item) => item.name.toLowerCase() === name.trim().toLowerCase());
    if (!supplier) return;
    setSupplierCode(supplier.code);
    setPhone(supplier.phone);
    setStreet(supplier.street);
    setBlock(supplier.block);
    setCity(supplier.city);
    setZipCode(supplier.zipCode);
  }

  function addItem() {
    const product = products.find((item) => item.code === itemCode) ??
      products.find((item) => item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
        item.name.toLowerCase() === itemSearch.trim().toLowerCase());
    const quantity = Number(itemQuantity);
    if (!product) {
      notify("Select an item from the demo item catalog.");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
      notify("Enter a valid invoice quantity.");
      return;
    }
    if (rows.length >= 50) {
      notify("An AP invoice can contain at most 50 item rows.");
      return;
    }
    const row: GRPORow = {
      lineId: Math.max(0, ...rows.map((item) => item.lineId)) + 1,
      itemCode: product.code,
      itemName: product.name,
      quantity,
      unitCost: product.cost,
      taxCode: product.taxCode,
      warehouse: shipFrom,
    };
    setRows((current) => [...current, row]);
    setItemCode("");
    setItemSearch("");
    setItemQuantity("1");
  }

  function copyFromGRPO() {
    const receipt = goodsReceipts.find((record) => record.grpo?.rows.length);
    if (!receipt?.grpo) {
      notify("No saved GRPO item rows are available to copy.");
      return;
    }
    setRows(receipt.grpo.rows.map((row) => ({ ...row })));
    setSupplierName(receipt.party);
    setSupplierCode(receipt.grpo.supplierCode);
    setPhone(receipt.grpo.phone);
    setStreet(receipt.grpo.street);
    setBlock(receipt.grpo.block);
    setCity(receipt.grpo.city);
    setZipCode(receipt.grpo.zipCode);
    setShipFrom(receipt.grpo.shipFrom);
    setGstNumber(receipt.grpo.gstNumber);
    setVendorReference(receipt.grpo.vendorReference || receipt.reference);
    notify(`Copied supplier and item details from ${receipt.id}.`);
  }

  function createSerial() {
    setSerialNumber(`AP-${currentDate.replace(/-/g, "")}-${String(existingInvoices.length + 1).padStart(3, "0")}`);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (supplierName.trim().length < 2) {
      notify("Enter a supplier name.");
      return;
    }
    if (!rows.length || rows.some((row) =>
      !row.itemCode.trim() || !row.itemName.trim() || !Number.isFinite(row.quantity) ||
      row.quantity <= 0 || !Number.isFinite(row.unitCost) || row.unitCost < 0,
    )) {
      notify("Add invoice items and check each item code, name, quantity, and cost.");
      return;
    }
    if (total <= 0 || subtotal > 1_000_000_000) {
      notify("Enter valid item costs and invoice adjustments.");
      return;
    }
    if (
      numeric(discountPercent) < 0 || numeric(discountPercent) > 100 ||
      numeric(freight) < 0 || Math.abs(numeric(rounding)) > 100_000 ||
      applied < 0 || applied > total
    ) {
      notify("Applied amount cannot exceed the invoice total. Check all adjustments.");
      return;
    }

    const apInvoice: APInvoiceDetails = {
      supplierCode: supplierCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      shipFrom,
      grnNumber: "",
      serialNumber: serialNumber.trim(),
      gstNumber: gstNumber.trim(),
      receivedDate,
      supplierInvoiceDate,
      registerMode: "APInvoice",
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
      transactionType,
      appliedAmount: applied,
      balanceDue,
    };
    const input: CreateBusinessTransactionInput = {
      party: supplierName.trim(),
      amount: total,
      date: receivedDate,
      reference: vendorReference.trim() || serialNumber.trim() || "AP Invoice",
      details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
      apInvoice,
    };
    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  function searchInvoice() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter an AP invoice number to search.");
      return;
    }
    const record = existingInvoices.find((item) =>
      item.id.toLowerCase() === query ||
      item.apInvoice?.serialNumber.toLowerCase() === query ||
      item.reference.toLowerCase() === query,
    );
    if (!record) {
      notify("No AP invoice found with that number.");
      return;
    }
    onFindInvoice(record);
  }

  return (
    <form noValidate className="grpo-form" onSubmit={submit}>
      <FormTabs>
      <section className="grpo-section">
        <h3>Supplier and invoice details</h3>
        <div className="grpo-fields">
          <label className="form-field"><span>Supplier code</span><Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} /></label>
          <label className="form-field">
            <span>Supplier name</span>
            <Input list="ap-invoice-suppliers" value={supplierName} onChange={(event) => selectSupplier(event.target.value)} maxLength={100} required />
            <datalist id="ap-invoice-suppliers">{suppliers.map((supplier) => <option key={supplier.code} value={supplier.name} />)}</datalist>
          </label>
          <label className="form-field"><span>Mobile no.</span><Input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} /></label>
          <label className="form-field"><span>Street</span><Input value={street} onChange={(event) => setStreet(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>Block</span><Input value={block} onChange={(event) => setBlock(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>City</span><Input value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>ZIP code</span><Input value={zipCode} onChange={(event) => setZipCode(event.target.value)} maxLength={20} /></label>
          <label className="form-field">
            <span>Ship from</span>
            <Select value={shipFrom} onChange={(event) => setShipFrom(event.target.value)}><option>Main</option><option>Branch</option><option>Supplier warehouse</option></Select>
          </label>
          <label className="form-field"><span>Document no.</span><Input value="Generated on save" readOnly /></label>
          <label className="form-field"><span>Received date</span><Input type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} required /></label>
          <label className="form-field"><span>Supplier invoice date</span><Input type="date" value={supplierInvoiceDate} onChange={(event) => setSupplierInvoiceDate(event.target.value)} required /></label>
          <label className="form-field">
            <span>Transaction type</span>
            <Select value={transactionType} onChange={(event) => setTransactionType(event.target.value as APInvoiceDetails["transactionType"])}>
              <option>GST Tax Invoice</option><option>Bill of Supply</option><option>Export Invoice</option>
            </Select>
          </label>
          <label className="form-field"><span>GST no.</span><Input value={gstNumber} onChange={(event) => setGstNumber(event.target.value)} maxLength={20} /></label>
          <label className="form-field">
            <span>Serial no.</span>
            <span className="grpo-serial-control"><Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} /><Button type="button" variant="secondary" onClick={createSerial}>Serial</Button></span>
          </label>
          <label className="form-field"><span>Register mode</span><Input value="APInvoice" readOnly /></label>
        </div>
      </section>

      <section className="grpo-section">
        <div className="grpo-item-entry">
          <label className="form-field">
            <span>Choose from</span>
            <Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}>
              <option value="">Item</option>{products.map((product) => <option key={product.code} value={product.code}>{product.code} · {product.name}</option>)}
            </Select>
          </label>
          <label className="form-field">
            <span>Find item</span>
            <Input list="ap-invoice-items" value={itemSearch} onChange={(event) => setItemSearch(event.target.value)} placeholder="Search item code or name" />
            <datalist id="ap-invoice-items">{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.name}</option>)}</datalist>
          </label>
          <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" step="0.01" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} /></label>
          <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
          <label className="form-field"><span>Total quantity</span><Input value={totalQuantity} readOnly /></label>
        </div>
        <div className="grpo-table-scroll">
          <table className="grpo-table">
            <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th><th>Unit cost</th><th>Tax code</th><th>Warehouse</th><th>Line total</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td><Button variant="plain" aria-label={`Delete invoice item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
                  <td>{row.lineId}</td>
                  <td><Input value={row.itemCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemCode: event.target.value } : item))} maxLength={50} /></td>
                  <td><Input value={row.itemName} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemName: event.target.value } : item))} maxLength={120} /></td>
                  <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Input type="number" min="0" max="1000000000" step="0.01" value={row.unitCost} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, unitCost: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Select value={row.taxCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, taxCode: event.target.value } : item))}><option>GST 0%</option><option>GST 5%</option><option>GST 12%</option><option>GST 18%</option><option>GST 28%</option></Select></td>
                  <td><Select value={row.warehouse} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, warehouse: event.target.value } : item))}><option>Main</option><option>Branch</option><option>Supplier warehouse</option></Select></td>
                  <td className="grpo-line-total">{formatCurrency(row.quantity * row.unitCost)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={9} className="grpo-empty-row">Select items above or copy from a GRPO.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grpo-bottom-grid">
        <section className="grpo-section grpo-reference-fields">
          <label className="form-field"><span>Vendor ref. no.</span><Input value={vendorReference} onChange={(event) => setVendorReference(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} maxLength={500} /></label>
          <label className="form-field"><span>Applied amount</span><Input type="number" min="0" max={total} step="0.01" value={appliedAmount} onChange={(event) => setAppliedAmount(event.target.value)} /></label>
          <div className="grpo-total-row"><span>Balance due</span><strong>{formatCurrency(balanceDue)}</strong></div>
        </section>
        <section className="grpo-section grpo-totals">
          <h3>Amount summary</h3>
          <div className="grpo-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
          <label className="form-field"><span>Freight</span><Input type="number" min="0" max="1000000000" step="0.01" value={freight} onChange={(event) => setFreight(event.target.value)} /></label>
          <div className="grpo-discount-row">
            <label className="form-field"><span>Discount %</span><Input type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} /></label>
            <label className="form-field"><span>Discount amount</span><Input value={formatCurrency(discountAmount)} readOnly /></label>
          </div>
          <label className="form-field"><span>Rounding</span><Input type="number" min="-100000" max="100000" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} /></label>
          <label className="form-field"><span>Tax amount</span><Input value={formatCurrency(tax)} readOnly /></label>
          <div className="grpo-grand-total"><span>Invoice total</span><strong>{formatCurrency(total)}</strong></div>
        </section>
      </div>

      <div className="grpo-actions">
        <Button type="button" variant="secondary" onClick={copyFromGRPO}>Copy from GRPO</Button>
        <label className="form-field"><span>Search AP invoice</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="AP-2026-0001" /></label>
        <Button type="button" variant="secondary" onClick={searchInvoice}><Icon name="search" size={15} /> Search</Button>
        <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add AP Invoice"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
