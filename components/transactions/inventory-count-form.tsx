"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/hooks/use-toast";
import type { CreateBusinessTransactionInput, InventoryCountDetails, InventoryCountRow } from "@/types/pos";

type InventoryCountFormProps = {
  currentDate: string;
  onCancel: () => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const godowns = ["TCR1-EGD", "TCR1-JMJ", "TCR1-DAM", "Main", "Branch"] as const;
const demoItems = [
  { code: "ITM-001", name: "Grocery item", systemQuantity: 24 },
  { code: "ITM-002", name: "Household item", systemQuantity: 18 },
  { code: "ITM-003", name: "Kitchen item", systemQuantity: 8 },
  { code: "ITM-004", name: "Cleaning item", systemQuantity: 32 },
  { code: "ITM-005", name: "Personal care item", systemQuantity: 15 },
];

export function InventoryCountForm({
  currentDate,
  onCancel,
  onSave,
}: InventoryCountFormProps) {
  const { notify } = useToast();
  const [countDate, setCountDate] = useState(currentDate);
  const [countTime, setCountTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [godownCode, setGodownCode] = useState<string>("");
  const [documentMode, setDocumentMode] = useState<"Automatic" | "Manual">("Automatic");
  const [documentNumber, setDocumentNumber] = useState("");
  const [postingDate, setPostingDate] = useState(currentDate);
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [rows, setRows] = useState<InventoryCountRow[]>([]);
  const [remarks, setRemarks] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const varianceTotal = useMemo(
    () => rows.reduce((sum, row) => sum + row.countedQuantity - row.systemQuantity, 0),
    [rows],
  );

  function loadItems() {
    if (!godownCode) {
      notify("Select a godown before loading the inventory items.");
      return;
    }
    setRows(demoItems.map((item, index) => ({
      lineId: index + 1,
      itemCode: item.code,
      itemName: item.name,
      systemQuantity: item.systemQuantity,
      countedQuantity: item.systemQuantity,
    })));
    setLoaded(true);
    notify(`Loaded ${demoItems.length} demo items for ${godownCode}.`);
  }

  function updateCount(lineId: number, value: string) {
    const countedQuantity = value === "" ? 0 : Number(value);
    if (!Number.isFinite(countedQuantity) || countedQuantity < 0 || countedQuantity > 1_000_000) return;
    setRows((current) => current.map((row) =>
      row.lineId === lineId ? { ...row, countedQuantity } : row,
    ));
  }

  function removeRow(lineId: number) {
    setRows((current) => current.filter((row) => row.lineId !== lineId));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!godownCode || !loaded || rows.length === 0) {
      notify("Select a godown and load at least one inventory item.");
      return;
    }
    if (!countDate || !postingDate || !documentDate || !/^\d{2}:\d{2}$/.test(countTime)) {
      notify("Enter valid count, posting, and document dates and time.");
      return;
    }
    if (documentMode === "Manual" && !documentNumber.trim()) {
      notify("Enter the manual document number.");
      return;
    }

    const inventoryCount: InventoryCountDetails = {
      countDate,
      countTime,
      godownCode,
      documentNumber: documentMode === "Manual" ? documentNumber.trim() : "",
      postingDate,
      documentDate,
      rows,
      remarks: remarks.trim(),
    };
    const countedUnits = rows.reduce((sum, row) => sum + row.countedQuantity, 0);
    setSaving(true);
    try {
      await onSave({
        party: godownCode,
        amount: countedUnits,
        date: postingDate,
        reference: inventoryCount.documentNumber || godownCode,
        details: `${rows.length} items · variance ${varianceTotal >= 0 ? "+" : ""}${varianceTotal} units`,
        inventoryCount,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="inventory-count-form" onSubmit={submit}>
      <section className="inventory-count-header">
        <label className="form-field">
          <span>Count Date</span>
          <Input type="date" value={countDate} onChange={(event) => setCountDate(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Time</span>
          <Input type="time" value={countTime} onChange={(event) => setCountTime(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Godown Code</span>
          <Select value={godownCode} onChange={(event) => setGodownCode(event.target.value)} required>
            <option value="">Select godown</option>
            {godowns.map((godown) => <option key={godown}>{godown}</option>)}
          </Select>
        </label>
        <Button type="button" onClick={loadItems}><Icon name="package" size={15} /> Load</Button>

        <label className="form-field">
          <span>DocNum</span>
          <Select value={documentMode} onChange={(event) => setDocumentMode(event.target.value as "Automatic" | "Manual")}>
            <option>Automatic</option><option>Manual</option>
          </Select>
        </label>
        <label className="form-field">
          <span>Document number</span>
          <Input value={documentMode === "Automatic" ? "Generated on save" : documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} disabled={documentMode === "Automatic"} maxLength={50} required={documentMode === "Manual"} />
        </label>
        <label className="form-field">
          <span>Posting Date</span>
          <Input type="date" value={postingDate} onChange={(event) => setPostingDate(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Document Date</span>
          <Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required />
        </label>
      </section>

      <div className="inventory-count-grid-wrap">
        <table className="inventory-count-grid">
          <thead>
            <tr>
              <th>Delete</th>
              <th>LineId</th>
              <th>Item Code</th>
              <th>Item Name</th>
              <th>In Stock</th>
              <th>Counted Qty</th>
              <th>Variance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.lineId}>
                <td>
                  <Button type="button" variant="plain" className="icon-button" aria-label={`Delete line ${row.lineId}`} onClick={() => removeRow(row.lineId)}>
                    <Icon name="close" size={15} />
                  </Button>
                </td>
                <td>{row.lineId}</td>
                <td>{row.itemCode}</td>
                <td>{row.itemName}</td>
                <td>{row.systemQuantity}</td>
                <td><Input aria-label={`Counted quantity for ${row.itemName}`} type="number" min="0" max="1000000" step="1" value={row.countedQuantity} onChange={(event) => updateCount(row.lineId, event.target.value)} /></td>
                <td className={row.countedQuantity - row.systemQuantity < 0 ? "inventory-count-negative" : ""}>
                  {row.countedQuantity - row.systemQuantity > 0 ? "+" : ""}{row.countedQuantity - row.systemQuantity}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td className="inventory-count-empty" colSpan={7}>{loaded ? "No items are available for this godown." : "Select a godown and choose Load to display items."}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="inventory-count-bottom">
        <label className="form-field">
          <span>Remarks</span>
          <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} />
        </label>
        <div className="inventory-count-summary">
          <span>{rows.length} lines</span>
          <strong>Variance: {varianceTotal >= 0 ? "+" : ""}{varianceTotal}</strong>
          <small>Loaded values are sample stock figures; a live inventory connection is not configured.</small>
        </div>
      </section>

      <div className="inventory-count-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add"}</Button>
      </div>
    </form>
  );
}
