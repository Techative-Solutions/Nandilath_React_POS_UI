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
  GoodsReceiptDetails,
  GoodsReceiptRow,
} from "@/types/pos";

type GoodsReceiptFormProps = {
  currentDate: string;
  existingReceipts: BusinessTransaction[];
  onCancel: () => void;
  onFindReceipt: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const warehouses = ["TCR1-EGD", "TCR1-JMJ", "Main", "Branch"] as const;

const products = [
  { code: "ITM-001", name: "Grocery item", cost: 1000 },
  { code: "ITM-002", name: "Household item", cost: 480 },
  { code: "ITM-003", name: "Kitchen item", cost: 2490 },
  { code: "ITM-004", name: "Cleaning item", cost: 600 },
  { code: "ITM-005", name: "Personal care item", cost: 350 },
];

export function GoodsReceiptForm({
  currentDate,
  existingReceipts,
  onCancel,
  onFindReceipt,
  onSave,
}: GoodsReceiptFormProps) {
  const { notify } = useToast();
  const [supplierCode, setSupplierCode] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [grNumber, setGrNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [itemCode, setItemCode] = useState("");
  const [itemQuery, setItemQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [warehouse, setWarehouse] = useState<string>("Main");
  const [rows, setRows] = useState<GoodsReceiptRow[]>([]);
  const [reference, setReference] = useState("");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const matchingProducts = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return products.filter((product) =>
      !query || [product.code, product.name].some((value) => value.toLowerCase().includes(query)),
    );
  }, [itemQuery]);
  const total = Math.round(rows.reduce((sum, row) => sum + row.quantity * row.unitCost, 0) * 100) / 100;
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);

  function addItem() {
    const product = products.find((candidate) => candidate.code === itemCode) ??
      products.find((candidate) =>
        candidate.code.toLowerCase() === itemQuery.trim().toLowerCase() ||
        candidate.name.toLowerCase() === itemQuery.trim().toLowerCase(),
      );
    const itemQuantity = Number(quantity);
    if (!product) {
      notify("Select an item from the demo item catalog.");
      return;
    }
    if (!Number.isFinite(itemQuantity) || itemQuantity <= 0 || itemQuantity > 1_000_000) {
      notify("Enter a valid received quantity.");
      return;
    }
    if (rows.length >= 50) {
      notify("A goods receipt can contain at most 50 item rows.");
      return;
    }
    setRows((current) => [
      ...current,
      {
        lineId: Math.max(0, ...current.map((row) => row.lineId)) + 1,
        itemCode: product.code,
        itemName: product.name,
        quantity: itemQuantity,
        unitCost: product.cost,
        warehouse,
      },
    ]);
    setItemCode("");
    setItemQuery("");
    setQuantity("1");
  }

  function createSerial() {
    setSerialNumber(
      `GR-${currentDate.replace(/-/g, "")}-${String(existingReceipts.length + 1).padStart(3, "0")}`,
    );
  }

  function searchReceipt() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a goods receipt number to search.");
      return;
    }
    const record = existingReceipts.find((item) =>
      item.id.toLowerCase() === query ||
      item.goodsReceipt?.serialNumber.toLowerCase() === query ||
      item.goodsReceipt?.grNumber.toLowerCase() === query ||
      item.reference.toLowerCase() === query,
    );
    if (!record) {
      notify("No goods receipt found with that number.");
      return;
    }
    onFindReceipt(record);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supplierName.trim() || !rows.length || total <= 0) {
      notify("Enter a supplier name and add at least one valid item.");
      return;
    }
    if (rows.some((row) =>
      !row.itemCode.trim() || !row.itemName.trim() ||
      !Number.isFinite(row.quantity) || row.quantity <= 0 ||
      !Number.isFinite(row.unitCost) || row.unitCost < 0,
    )) {
      notify("Check each item, received quantity, cost, and warehouse.");
      return;
    }
    if (total > 1_000_000_000 || !postingDate || !documentDate) {
      notify("Check the receipt total and posting/document dates.");
      return;
    }

    const goodsReceipt: GoodsReceiptDetails = {
      supplierCode: supplierCode.trim(),
      supplierName: supplierName.trim(),
      grNumber: grNumber.trim(),
      serialNumber: serialNumber.trim(),
      postingDate,
      documentDate,
      rows,
      total,
      reference: reference.trim(),
      remarks: remarks.trim(),
    };

    setSaving(true);
    try {
      await onSave({
        party: supplierName.trim(),
        amount: total,
        date: postingDate,
        reference: reference.trim() || grNumber.trim() || serialNumber.trim() || "Goods Receipt",
        details: `${rows.length} item${rows.length === 1 ? "" : "s"} · ${totalQuantity} units`,
        goodsReceipt,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate className="grpo-form goods-receipt-form" onSubmit={submit}>
      <FormTabs>
      <section className="grpo-section">
        <h3>Supplier and receipt details</h3>
        <div className="goods-receipt-fields">
          <label className="form-field"><span>Supplier code</span><Input value={supplierCode} onChange={(event) => setSupplierCode(event.target.value)} maxLength={50} /></label>
          <label className="form-field"><span>Supplier name</span><Input value={supplierName} onChange={(event) => setSupplierName(event.target.value)} maxLength={100} required /></label>
          <label className="form-field"><span>GR No</span><Input value={grNumber} onChange={(event) => setGrNumber(event.target.value)} maxLength={50} /></label>
          <label className="form-field"><span>Document no.</span><Input value={serialNumber || "Generated on save"} readOnly /></label>
          <div className="goods-receipt-tools">
            <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
            <Button type="button" variant="secondary" onClick={createSerial}>Serial</Button>
          </div>
          <label className="form-field"><span>Posting date</span><Input type="date" value={postingDate} onChange={(event) => setPostingDate(event.target.value)} required /></label>
          <label className="form-field"><span>Document date</span><Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required /></label>
        </div>
      </section>

      <section className="grpo-section">
        <div className="grpo-item-entry goods-receipt-item-entry">
          <label className="form-field"><span>Choose item</span><Select value={itemCode} onChange={(event) => setItemCode(event.target.value)}><option value="">Item</option>{products.map((product) => <option key={product.code} value={product.code}>{product.code} · {product.name}</option>)}</Select></label>
          <label className="form-field"><span>Find item</span><Input list="goods-receipt-items" value={itemQuery} onChange={(event) => setItemQuery(event.target.value)} placeholder="Search item code or name" /><datalist id="goods-receipt-items">{matchingProducts.map((product) => <option key={product.code} value={product.code}>{product.name}</option>)}</datalist></label>
          <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" max="1000000" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
          <label className="form-field"><span>Warehouse</span><Select value={warehouse} onChange={(event) => setWarehouse(event.target.value)}>{warehouses.map((item) => <option key={item}>{item}</option>)}</Select></label>
          <Button type="button" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
        </div>
        <div className="grpo-table-scroll">
          <table className="grpo-table goods-receipt-table">
            <thead><tr><th>Delete</th><th>Line ID</th><th>Item code</th><th>Item name</th><th>Quantity</th><th>Unit cost</th><th>Warehouse code</th><th>Line total</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td><Button variant="plain" aria-label={`Delete receipt item ${row.itemName}`} onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}><Icon name="close" size={15} /></Button></td>
                  <td>{row.lineId}</td>
                  <td>{row.itemCode}</td>
                  <td>{row.itemName}</td>
                  <td><Input type="number" min="0.01" max="1000000" step="0.01" value={row.quantity} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, quantity: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Input type="number" min="0" max="1000000000" step="0.01" value={row.unitCost} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, unitCost: Number(event.target.value) || 0 } : item))} /></td>
                  <td><Select value={row.warehouse} onChange={(event) => setRows((current) => current.map((item) => item.lineId === row.lineId ? { ...item, warehouse: event.target.value } : item))}>{warehouses.map((item) => <option key={item}>{item}</option>)}</Select></td>
                  <td className="grpo-line-total">{formatCurrency(row.quantity * row.unitCost)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} className="grpo-empty-row">Add products and select the receiving warehouse.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="goods-receipt-bottom">
        <label className="form-field"><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} /></label>
        <div className="goods-receipt-summary">
          <div className="grpo-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
          <label className="form-field"><span>Reference</span><Input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={100} /></label>
        </div>
      </div>

      <div className="grpo-actions goods-receipt-actions">
        <label className="form-field"><span>Search goods receipt</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="GR-20261013-001" /></label>
        <Button type="button" variant="secondary" onClick={searchReceipt}><Icon name="search" size={15} /> Search</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Goods Receipt"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
