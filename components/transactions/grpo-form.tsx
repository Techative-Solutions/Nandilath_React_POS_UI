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
  GRPODetails,
  GRPORow,
} from "@/types/pos";

type GRPOFormProps = {
  currentDate: string;
  existingGRPOs: BusinessTransaction[];
  onCancel: () => void;
  onFindGRPO: (grpo: BusinessTransaction) => void;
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

const purchaseOrderCopy = [
  { lineId: 1, itemCode: "ITM-001", itemName: "Grocery item", quantity: 12, unitCost: 1550, taxCode: "GST 5%", warehouse: "Main" },
  { lineId: 2, itemCode: "ITM-002", itemName: "Household item", quantity: 5, unitCost: 480, taxCode: "GST 12%", warehouse: "Main" },
];

const goodsReturnCopy = [
  { lineId: 1, itemCode: "ITM-003", itemName: "Kitchen item", quantity: 2, unitCost: 2490, taxCode: "GST 18%", warehouse: "Branch" },
];

function parseAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function createRow(lineId: number, product: typeof products[number], quantity: number): GRPORow {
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

export function GRPOForm({
  currentDate,
  existingGRPOs,
  onCancel,
  onFindGRPO,
  onSave,
}: GRPOFormProps) {
  const { notify } = useToast();
  const [supplierName, setSupplierName] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [shipFrom, setShipFrom] = useState("Main");
  const [grnNumber, setGrnNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState(currentDate);
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState(currentDate);
  const [gstNumber, setGstNumber] = useState("");
  const [itemQuery, setItemQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("");
  const [entryQuantity, setEntryQuantity] = useState("1");
  const [rows, setRows] = useState<GRPORow[]>([]);
  const [vendorReference, setVendorReference] = useState("");
  const [freight, setFreight] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const itemMatches = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return products.filter((item) =>
      !query || [item.code, item.name].some((value) => value.toLowerCase().includes(query)),
    );
  }, [itemQuery]);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const subtotal = Math.round(rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100) / 100;
  const discountAmount = Math.round(subtotal * parseAmount(discountPercent) / 100 * 100) / 100;
  const tax = Math.round(rows.reduce((sum, row) => {
    const taxRate = Number(row.taxCode.match(/\d+/)?.[0] ?? 0);
    const lineSubtotal = row.quantity * row.unitCost;
    return sum + (lineSubtotal - lineSubtotal * parseAmount(discountPercent) / 100) * taxRate / 100;
  }, 0) * 100) / 100;
  const calculatedTotal = Math.round(
    (subtotal - discountAmount + parseAmount(freight) + parseAmount(rounding) + tax) * 100,
  ) / 100;

  function updateSupplier(name: string) {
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
    const selectedProduct = products.find((item) => item.code === selectedCode) ??
      products.find((item) => item.code.toLowerCase() === itemQuery.trim().toLowerCase() ||
        item.name.toLowerCase() === itemQuery.trim().toLowerCase());
    const quantity = Number(entryQuantity);
    if (!selectedProduct) {
      notify("Choose an item from the demo item list.");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
      notify("Enter a valid received quantity.");
      return;
    }
    if (rows.length >= 50) {
      notify("A goods receipt can contain at most 50 item rows.");
      return;
    }
    setRows((current) => [
      ...current,
      createRow(Math.max(0, ...current.map((row) => row.lineId)) + 1, selectedProduct, quantity),
    ]);
    setItemQuery("");
    setSelectedCode("");
    setEntryQuantity("1");
  }

  function copyFrom(source: "po" | "return") {
    const sourceRows = source === "po" ? purchaseOrderCopy : goodsReturnCopy;
    const copiedRows = sourceRows.map((row, index) => ({ ...row, lineId: index + 1 }));
    setRows(copiedRows);
    if (!supplierName) updateSupplier(source === "po" ? suppliers[0].name : suppliers[1].name);
    setVendorReference(source === "po" ? "PO-2026-0012" : "GRET-2026-0004");
    notify(`Copied sample ${source === "po" ? "purchase order" : "goods return"} lines.`);
  }

  function createSerial() {
    setSerialNumber(`GRN-${currentDate.replace(/-/g, "")}-${String(existingGRPOs.length + 1).padStart(3, "0")}`);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (supplierName.trim().length < 2) {
      notify("Enter a supplier name.");
      return;
    }
    if (rows.length === 0) {
      notify("Add at least one item to the goods receipt.");
      return;
    }
    if (rows.some((row) =>
      !row.itemCode.trim() ||
      !row.itemName.trim() ||
      !Number.isFinite(row.quantity) ||
      row.quantity <= 0 ||
      !Number.isFinite(row.unitCost) ||
      row.unitCost < 0,
    )) {
      notify("Check each item code, name, quantity, and unit cost.");
      return;
    }
    if (calculatedTotal <= 0 || subtotal > 1_000_000_000) {
      notify("Enter valid item costs and receipt adjustments.");
      return;
    }
    if (
      parseAmount(discountPercent) < 0 ||
      parseAmount(discountPercent) > 100 ||
      parseAmount(freight) < 0 ||
      Math.abs(parseAmount(rounding)) > 100_000
    ) {
      notify("Check the freight, discount, rounding, and tax values.");
      return;
    }

    const grpo: GRPODetails = {
      supplierCode: supplierCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      shipFrom,
      grnNumber: grnNumber.trim(),
      serialNumber: serialNumber.trim(),
      gstNumber: gstNumber.trim(),
      receivedDate,
      supplierInvoiceDate,
      registerMode: "GRPO",
      rows,
      totalQuantity,
      vendorReference: vendorReference.trim(),
      totalBeforeDiscount: subtotal,
      freight: parseAmount(freight),
      discountPercent: parseAmount(discountPercent),
      discountAmount,
      rounding: parseAmount(rounding),
      tax,
      total: calculatedTotal,
      remarks: remarks.trim(),
    };
    const input: CreateBusinessTransactionInput = {
      party: supplierName.trim(),
      amount: calculatedTotal,
      date: receivedDate,
      reference: vendorReference.trim() || grnNumber.trim() || "GRPO",
      details: `${totalQuantity} units · ${rows.length} item${rows.length === 1 ? "" : "s"}`,
      grpo,
    };

    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  function findGRPO() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a GRPO number to search.");
      return;
    }
    const found = existingGRPOs.find(
      (record) => record.id.toLowerCase() === query ||
        record.grpo?.grnNumber.toLowerCase() === query ||
        record.reference.toLowerCase() === query,
    );
    if (!found) {
      notify("No GRPO record found with that number.");
      return;
    }
    onFindGRPO(found);
  }

  return (
    <form noValidate className="grpo-form" onSubmit={submit}>
      <FormTabs>
      <section className="grpo-section">
        <h3>Supplier and receipt details</h3>
        <div className="grpo-fields">
          <label className="form-field">
            <span>Supplier code</span>
            <Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Supplier name</span>
            <Input
              list="grpo-suppliers"
              value={supplierName}
              onChange={(event) => updateSupplier(event.target.value)}
              maxLength={100}
              required
            />
            <datalist id="grpo-suppliers">
              {suppliers.map((supplier) => <option key={supplier.code} value={supplier.name} />)}
            </datalist>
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
            <span>GRN no.</span>
            <Input value={grnNumber} onChange={(event) => setGrnNumber(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>GST no.</span>
            <Input value={gstNumber} onChange={(event) => setGstNumber(event.target.value)} maxLength={20} />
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
            <span>Register mode</span>
            <Input value="GRPO" readOnly />
          </label>
          <label className="form-field">
            <span>Serial no.</span>
            <span className="grpo-serial-control">
              <Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} />
              <Button type="button" variant="secondary" onClick={createSerial}>Serial</Button>
            </span>
          </label>
        </div>
      </section>

      <section className="grpo-section">
        <div className="grpo-item-entry">
          <label className="form-field">
            <span>Choose from</span>
            <Select value={selectedCode} onChange={(event) => setSelectedCode(event.target.value)}>
              <option value="">Item</option>
              {products.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
            </Select>
          </label>
          <label className="form-field">
            <span>Find item</span>
            <Input
              list="grpo-items"
              value={itemQuery}
              onChange={(event) => setItemQuery(event.target.value)}
              placeholder="Search item code or name"
            />
            <datalist id="grpo-items">
              {itemMatches.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </datalist>
          </label>
          <label className="form-field">
            <span>Quantity</span>
            <Input type="number" min="0.01" step="0.01" value={entryQuantity} onChange={(event) => setEntryQuantity(event.target.value)} />
          </label>
          <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
          <label className="form-field grpo-quantity-display">
            <span>Total quantity</span>
            <Input value={totalQuantity} readOnly />
          </label>
        </div>
        <div className="grpo-table-scroll">
          <table className="grpo-table">
            <thead>
              <tr>
                <th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th>
                <th>Unit cost</th><th>Tax code</th><th>Warehouse</th><th>Line total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td>
                    <Button
                      variant="plain"
                      aria-label={`Delete item ${row.itemName}`}
                      onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}
                    >
                      <Icon name="close" size={15} />
                    </Button>
                  </td>
                  <td>{row.lineId}</td>
                  <td><Input value={row.itemCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemCode: event.target.value } : item))} maxLength={50} /></td>
                  <td><Input value={row.itemName} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, itemName: event.target.value } : item))} maxLength={120} required /></td>
                  <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Input type="number" min="0" max="1000000000" step="0.01" value={row.unitCost} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, unitCost: Number(event.target.value) || 0 } : item))} /></td>
                  <td>
                    <Select value={row.taxCode} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, taxCode: event.target.value } : item))}>
                      <option>GST 0%</option><option>GST 5%</option><option>GST 12%</option><option>GST 18%</option><option>GST 28%</option>
                    </Select>
                  </td>
                  <td>
                    <Select value={row.warehouse} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, warehouse: event.target.value } : item))}>
                      <option>Main</option><option>Branch</option><option>Supplier warehouse</option>
                    </Select>
                  </td>
                  <td className="grpo-line-total">{formatCurrency(row.quantity * row.unitCost)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="grpo-empty-row">Choose items above or copy from a sample PO/GRN.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grpo-bottom-grid">
        <section className="grpo-section grpo-reference-fields">
          <label className="form-field">
            <span>Vendor reference no.</span>
            <Input value={vendorReference} onChange={(event) => setVendorReference(event.target.value)} maxLength={100} />
          </label>
          <label className="form-field">
            <span>Remarks</span>
            <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} />
          </label>
        </section>
        <section className="grpo-section grpo-totals">
          <h3>Amount summary</h3>
          <div className="grpo-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
          <label className="form-field">
            <span>Freight</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={freight} onChange={(event) => setFreight(event.target.value)} />
          </label>
          <div className="grpo-discount-row">
            <label className="form-field">
              <span>Discount %</span>
              <Input type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} />
            </label>
            <label className="form-field">
              <span>Discount amount</span>
              <Input value={formatCurrency(discountAmount)} readOnly />
            </label>
          </div>
          <label className="form-field">
            <span>Rounding</span>
            <Input type="number" min="-100000" max="100000" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} />
          </label>
          <label className="form-field">
            <span>Tax amount</span>
            <Input value={formatCurrency(tax)} readOnly />
          </label>
          <div className="grpo-grand-total"><span>Total</span><strong>{formatCurrency(calculatedTotal)}</strong></div>
        </section>
      </div>

      <div className="grpo-actions">
        <Button variant="secondary" onClick={() => copyFrom("po")}>Copy from PO</Button>
        <Button variant="secondary" onClick={() => copyFrom("return")}>Copy from GReturn</Button>
        <label className="form-field">
          <span>Search GRPO</span>
          <Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="GRPO-2026-0036" />
        </label>
        <Button variant="secondary" onClick={findGRPO}><Icon name="search" size={15} /> Search</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add GRPO"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
