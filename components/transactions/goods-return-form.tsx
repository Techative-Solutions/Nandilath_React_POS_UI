"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  GoodsReturnDetails,
  GRPORow,
} from "@/types/pos";

type GoodsReturnFormProps = {
  currentDate: string;
  existingReturns: BusinessTransaction[];
  goodsReceipts: BusinessTransaction[];
  onCancel: () => void;
  onFindReturn: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const supplierCatalog = [
  { code: "SUP-1001", name: "Fresh Farms Supply", phone: "+91 98470 11223", street: "Market Road", city: "Kochi", zipCode: "682001" },
  { code: "SUP-1002", name: "Green Valley Wholesale", phone: "+91 98470 22334", street: "Warehouse Lane", city: "Ernakulam", zipCode: "682011" },
  { code: "SUP-1003", name: "Daily Goods Co.", phone: "+91 98470 33445", street: "Central Market", city: "Thrissur", zipCode: "680001" },
];

const itemCatalog = [
  { code: "ITM-001", name: "Grocery item", cost: 1550, taxCode: "GST 5%" },
  { code: "ITM-002", name: "Household item", cost: 480, taxCode: "GST 12%" },
  { code: "ITM-003", name: "Kitchen item", cost: 2490, taxCode: "GST 18%" },
  { code: "ITM-004", name: "Cleaning item", cost: 600, taxCode: "GST 18%" },
  { code: "ITM-005", name: "Personal care item", cost: 350, taxCode: "GST 5%" },
];

function numeric(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function newRow(lineId: number, product: typeof itemCatalog[number], quantity: number): GRPORow {
  return {
    lineId,
    itemCode: product.code,
    itemName: product.name,
    quantity,
    unitCost: product.cost,
    taxCode: product.taxCode,
    warehouse: "Main",
  };
}

export function GoodsReturnForm({
  currentDate,
  existingReturns,
  goodsReceipts,
  onCancel,
  onFindReturn,
  onSave,
}: GoodsReturnFormProps) {
  const { notify } = useToast();
  const [supplierName, setSupplierName] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [shipFrom, setShipFrom] = useState("Main");
  const [serialNumber, setSerialNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
  const [itemCode, setItemCode] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [rows, setRows] = useState<GRPORow[]>([]);
  const [vendorReference, setVendorReference] = useState("");
  const [indicator, setIndicator] = useState("Default");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const matchingItems = useMemo(() => {
    const query = itemSearch.trim().toLowerCase();
    return itemCatalog.filter((item) =>
      !query || [item.code, item.name].some((value) => value.toLowerCase().includes(query)),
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

  function selectSupplier(name: string) {
    setSupplierName(name);
    const selected = supplierCatalog.find((supplier) => supplier.name.toLowerCase() === name.trim().toLowerCase());
    if (!selected) return;
    setSupplierCode(selected.code);
    setPhone(selected.phone);
    setStreet(selected.street);
    setBlock("");
    setCity(selected.city);
    setZipCode(selected.zipCode);
  }

  function addItem() {
    const product = itemCatalog.find((item) => item.code === itemCode) ??
      itemCatalog.find((item) => item.code.toLowerCase() === itemSearch.trim().toLowerCase() ||
        item.name.toLowerCase() === itemSearch.trim().toLowerCase());
    const quantity = Number(itemQuantity);
    if (!product) {
      notify("Select an item from the demo item catalog.");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
      notify("Enter a valid return quantity.");
      return;
    }
    if (rows.length >= 50) {
      notify("A goods return can contain at most 50 item rows.");
      return;
    }
    setRows((current) => [...current, newRow(Math.max(0, ...current.map((row) => row.lineId)) + 1, product, quantity)]);
    setItemCode("");
    setItemSearch("");
    setItemQuantity("1");
  }

  function copyFromGRPO() {
    const source = goodsReceipts.find((receipt) => receipt.grpo?.rows.length);
    if (!source?.grpo) {
      notify("No saved GRPO item rows are available to copy.");
      return;
    }
    setRows(source.grpo.rows.map((row) => ({ ...row })));
    setSupplierName(source.party);
    setSupplierCode(source.grpo.supplierCode);
    setPhone(source.grpo.phone);
    setStreet(source.grpo.street);
    setBlock(source.grpo.block);
    setCity(source.grpo.city);
    setZipCode(source.grpo.zipCode);
    setShipFrom(source.grpo.shipFrom);
    setVendorReference(source.grpo.vendorReference || source.reference);
    notify(`Copied item rows from ${source.id}. Adjust quantities for the return.`);
  }

  function createSerial() {
    setSerialNumber(`GRET-${currentDate.replace(/-/g, "")}-${String(existingReturns.length + 1).padStart(3, "0")}`);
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
      notify("Add return items and check each item code, quantity, and unit cost.");
      return;
    }
    if (subtotal <= 0 || total <= 0 || subtotal > 1_000_000_000) {
      notify("Enter a valid return amount.");
      return;
    }
    if (
      numeric(discountPercent) < 0 || numeric(discountPercent) > 100 ||
      numeric(freight) < 0 || Math.abs(numeric(rounding)) > 100_000
    ) {
      notify("Check freight, discount, and rounding values.");
      return;
    }

    const goodsReturn: GoodsReturnDetails = {
      supplierCode: supplierCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      shipFrom,
      grnNumber: "",
      serialNumber: serialNumber.trim(),
      gstNumber: "",
      receivedDate,
      supplierInvoiceDate,
      registerMode: "GoodsReturn",
      indicator,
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
    };
    const input: CreateBusinessTransactionInput = {
      party: supplierName.trim(),
      amount: total,
      date: receivedDate,
      reference: vendorReference.trim() || serialNumber.trim() || "Goods Return",
      details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
      goodsReturn,
    };

    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  function searchReturn() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a goods return number to search.");
      return;
    }
    const found = existingReturns.find((record) =>
      record.id.toLowerCase() === query ||
      record.goodsReturn?.serialNumber.toLowerCase() === query ||
      record.reference.toLowerCase() === query,
    );
    if (!found) {
      notify("No goods return found with that number.");
      return;
    }
    onFindReturn(found);
  }

  return (
    <form noValidate className="grpo-form" onSubmit={submit}>
      <FormTabs>
      <section className="grpo-section">
        <h3>Supplier and return details</h3>
        <div className="grpo-fields">
          <label className="form-field">
            <span>Supplier code</span>
            <Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Supplier name</span>
            <Input list="goods-return-suppliers" value={supplierName} onChange={(event) => selectSupplier(event.target.value)} maxLength={100} required />
            <datalist id="goods-return-suppliers">{supplierCatalog.map((supplier) => <option key={supplier.code} value={supplier.name} />)}</datalist>
          </label>
          <label className="form-field">
            <span>Mobile no.</span>
            <Input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} />
          </label>
          <label className="form-field">
            <span>Street</span>
            <Input value={street} onChange={(event) => setStreet(event.target.value)} maxLength={100} />
          </label>
          <label className="form-field">
            <span>Block</span>
            <Input value={block} onChange={(event) => setBlock(event.target.value)} maxLength={100} />
          </label>
          <label className="form-field">
            <span>City</span>
            <Input value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} />
          </label>
          <label className="form-field">
            <span>ZIP code</span>
            <Input value={zipCode} onChange={(event) => setZipCode(event.target.value)} maxLength={20} />
          </label>
          <label className="form-field">
            <span>Ship from</span>
            <Select value={shipFrom} onChange={(event) => setShipFrom(event.target.value)}>
              <option>Main</option><option>Branch</option><option>Supplier warehouse</option>
            </Select>
          </label>
          <label className="form-field">
            <span>Document no.</span>
            <Input value="Generated on save" readOnly />
          </label>
          <label className="form-field">
            <span>Received date</span>
            <Input type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} required />
          </label>
          <label className="form-field">
            <span>Supplier invoice date</span>
            <Input type="date" value={supplierInvoiceDate} onChange={(event) => setSupplierInvoiceDate(event.target.value)} required />
          </label>
          <label className="form-field">
            <span>Serial no.</span>
            <span className="grpo-serial-control">
              <Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} />
              <Button type="button" variant="secondary" onClick={createSerial}>Serial</Button>
            </span>
          </label>
          <label className="form-field">
            <span>Register mode</span>
            <Input value="GoodsReturn" readOnly />
          </label>
        </div>
      </section>

      <section className="grpo-section">
        <div className="grpo-item-entry">
          <label className="form-field">
            <span>Choose from</span>
            <Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}>
              <option value="">Item</option>
              {itemCatalog.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
            </Select>
          </label>
          <label className="form-field">
            <span>Find item</span>
            <Input list="goods-return-items" value={itemSearch} onChange={(event) => setItemSearch(event.target.value)} placeholder="Search item code or name" />
            <datalist id="goods-return-items">{matchingItems.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</datalist>
          </label>
          <label className="form-field">
            <span>Return quantity</span>
            <Input type="number" min="0.01" step="0.01" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} />
          </label>
          <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
          <label className="form-field">
            <span>Total quantity</span>
            <Input value={totalQuantity} readOnly />
          </label>
        </div>
        <div className="grpo-table-scroll">
          <table className="grpo-table">
            <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Return quantity</th><th>Unit cost</th><th>Tax code</th><th>Warehouse</th><th>Line total</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td><Button variant="plain" aria-label={`Delete return item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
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
              {rows.length === 0 && <tr><td colSpan={9} className="grpo-empty-row">Copy a GRPO or select items to record a return.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grpo-bottom-grid">
        <section className="grpo-section grpo-reference-fields">
          <label className="form-field"><span>Vendor reference no.</span><Input value={vendorReference} onChange={(event) => setVendorReference(event.target.value)} maxLength={100} /></label>
          <label className="form-field">
            <span>Indicator</span>
            <Select value={indicator} onChange={(event) => setIndicator(event.target.value)}><option>Default</option><option>Information</option><option>Warning</option></Select>
          </label>
          <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} /></label>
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
          <div className="grpo-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
        </section>
      </div>

      <div className="grpo-actions">
        <Button type="button" variant="secondary" onClick={copyFromGRPO}>Copy from GRPO</Button>
        <label className="form-field"><span>Search goods return</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="GRET-2026-0004" /></label>
        <Button type="button" variant="secondary" onClick={searchReturn}><Icon name="search" size={15} /> Search</Button>
        <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Goods Return"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
