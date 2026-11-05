"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  DamageStockDetails,
  DamageStockRow,
} from "@/types/pos";

type DamageStockFormProps = {
  currentDate: string;
  existingDamageStocks: BusinessTransaction[];
  onCancel: () => void;
  onFindDamageStock: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const warehouses = ["TCR1-EGD", "TCR1-JMJ", "TCR1-DAM", "Main", "Branch"] as const;
const brands = ["Marketly", "Nandilath", "Fresh Farms", "Other"] as const;
const products = [
  { code: "ITM-001", name: "Grocery item", brand: "Fresh Farms" },
  { code: "ITM-002", name: "Household item", brand: "Marketly" },
  { code: "ITM-003", name: "Kitchen item", brand: "Nandilath" },
  { code: "ITM-004", name: "Cleaning item", brand: "Marketly" },
  { code: "ITM-005", name: "Personal care item", brand: "Other" },
];
const damageStatuses = ["Damaged", "Pending", "Approved", "Written off"] as const;

export function DamageStockForm({
  currentDate,
  existingDamageStocks,
  onCancel,
  onFindDamageStock,
  onSave,
}: DamageStockFormProps) {
  const { notify } = useToast();
  const [supplierCode, setSupplierCode] = useState("");
  const [name, setName] = useState("");
  const [fromWarehouse, setFromWarehouse] = useState<string>("TCR1-EGD");
  const [toWarehouse, setToWarehouse] = useState<string>("TCR1-DAM");
  const [brand, setBrand] = useState<string>("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [serialNumber, setSerialNumber] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [itemQuery, setItemQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rows, setRows] = useState<DamageStockRow[]>([]);
  const [remarks, setRemarks] = useState("");
  const [reference, setReference] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const matchingProducts = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return products.filter((product) =>
      (!query || [product.code, product.name].some((value) => value.toLowerCase().includes(query))) &&
      (!brand || product.brand === brand),
    );
  }, [brand, itemQuery]);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);

  function addItem() {
    const product = products.find((candidate) => candidate.code === itemCode) ??
      products.find((candidate) =>
        (candidate.code.toLowerCase() === itemQuery.trim().toLowerCase() ||
          candidate.name.toLowerCase() === itemQuery.trim().toLowerCase()) &&
        (!brand || candidate.brand === brand),
      );
    const itemQuantity = Number(quantity);
    if (!product) {
      notify("Select an item matching the selected brand.");
      return;
    }
    if (!Number.isFinite(itemQuantity) || itemQuantity <= 0 || itemQuantity > 1_000_000) {
      notify("Enter a valid damaged quantity.");
      return;
    }
    if (rows.length >= 50) {
      notify("A damage stock document can contain at most 50 item rows.");
      return;
    }
    setRows((current) => [
      ...current,
      {
        lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
        itemCode: product.code,
        itemName: product.name,
        quantity: itemQuantity,
        status: "Damaged",
      },
    ]);
    setItemCode("");
    setItemQuery("");
    setQuantity("1");
  }

  function createSerial() {
    setSerialNumber(`DAMAGE-${currentDate.replace(/-/g, "")}-${String(existingDamageStocks.length + 1).padStart(3, "0")}`);
  }

  function findDamageStock() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a damage stock document number to search.");
      return;
    }
    const record = existingDamageStocks.find((item) =>
      item.id.toLowerCase() === query ||
      item.damageStock?.serialNumber.toLowerCase() === query ||
      item.reference.toLowerCase() === query,
    );
    if (!record) {
      notify("No damage stock document found with that number.");
      return;
    }
    onFindDamageStock(record);
  }

  function showPendingDamageStock() {
    const pending = existingDamageStocks.find((record) =>
      record.status === "Pending" ||
      record.damageStock?.rows.some((row) => row.status === "Pending"),
    );
    if (!pending) {
      notify("There are no pending damage stock records.");
      return;
    }
    onFindDamageStock(pending);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fromWarehouse === toWarehouse) {
      notify("Choose different source and damage warehouses.");
      return;
    }
    if (!rows.length || rows.some((row) =>
      !row.itemCode.trim() || !row.itemName.trim() ||
      !Number.isFinite(row.quantity) || row.quantity <= 0,
    )) {
      notify("Add at least one item and check each damaged quantity.");
      return;
    }
    if (!postingDate || !documentDate) {
      notify("Choose valid posting and document dates.");
      return;
    }

    const damageStock: DamageStockDetails = {
      supplierCode: supplierCode.trim(),
      name: name.trim(),
      fromWarehouse,
      toWarehouse,
      brand,
      postingDate,
      documentDate,
      serialNumber: serialNumber.trim(),
      rows,
      remarks: remarks.trim(),
      reference: reference.trim(),
    };
    const input: CreateBusinessTransactionInput = {
      party: name.trim() || `${fromWarehouse} → ${toWarehouse}`,
      amount: totalQuantity,
      date: postingDate,
      reference: reference.trim() || serialNumber.trim() || "Damage Stock",
      details: `${rows.length} item${rows.length === 1 ? "" : "s"} · ${totalQuantity} damaged units`,
      damageStock,
    };

    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate className="grpo-form damage-stock-form" onSubmit={submit}>
      <FormTabs>
      <section className="grpo-section">
        <h3>Damage stock details</h3>
        <div className="damage-stock-fields">
          <label className="form-field"><span>Supplier code</span><Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} /></label>
          <label className="form-field"><span>Name</span><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>Document no.</span><Input value={serialNumber || "Generated on save"} readOnly /></label>
          <label className="form-field"><span>From Whs</span><Select value={fromWarehouse} onChange={(event) => setFromWarehouse(event.target.value)}>{warehouses.map((item) => <option key={item}>{item}</option>)}</Select></label>
          <label className="form-field"><span>To Whs</span><Select value={toWarehouse} onChange={(event) => setToWarehouse(event.target.value)}>{warehouses.map((item) => <option key={item}>{item}</option>)}</Select></label>
          <label className="form-field"><span>Brand</span><Select value={brand} onChange={(event) => setBrand(event.target.value)}><option value="">All brands</option>{brands.map((item) => <option key={item}>{item}</option>)}</Select></label>
          <div className="damage-stock-serial"><Button type="button" variant="secondary" onClick={createSerial}>Serial</Button></div>
          <label className="form-field"><span>Posting date</span><Input type="date" value={postingDate} onChange={(event) => setPostingDate(event.target.value)} required /></label>
          <label className="form-field"><span>Document date</span><Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required /></label>
        </div>
      </section>

      <section className="grpo-section">
        <div className="grpo-item-entry damage-stock-item-entry">
          <label className="form-field"><span>Choose item</span><Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}><option value="">Item</option>{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.code} · {product.name}</option>)}</Select></label>
          <label className="form-field"><span>Find item</span><Input list="damage-stock-items" value={itemQuery} onChange={(event) => setItemQuery(event.target.value)} placeholder="Search item code or name" /><datalist id="damage-stock-items">{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.name}</option>)}</datalist></label>
          <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" max="1000000" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
          <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
          <div className="grpo-total-row damage-stock-quantity"><span>Total qty</span><strong>{totalQuantity}</strong></div>
        </div>
        <div className="grpo-table-scroll">
          <table className="grpo-table damage-stock-table">
            <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td><Button variant="plain" aria-label={`Delete damaged item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
                  <td>{row.lineId}</td><td>{row.itemCode}</td><td>{row.itemName}</td>
                  <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Select value={row.status} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, status: event.target.value as DamageStockRow["status"] } : item))}>{damageStatuses.map((status) => <option key={status}>{status}</option>)}</Select></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6} className="grpo-empty-row">Select the item and record its damage status.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="damage-stock-bottom">
        <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} /></label>
        <label className="form-field"><span>Reference</span><Input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={100} /></label>
      </div>
      <div className="grpo-actions damage-stock-actions">
        <label className="form-field"><span>Search Damage Stock</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="DAMAGE-20261013-001" /></label>
        <Button type="button" variant="secondary" onClick={findDamageStock}><Icon name="search" size={15} /> Search</Button>
        <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
        <Button type="button" variant="secondary" onClick={showPendingDamageStock}>Pending DamageStock</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Damage Stock"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
