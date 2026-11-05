"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";
import type {
  ARCreditNoteDetails,
  ARCreditNoteRow,
  BusinessTransaction,
  CreateBusinessTransactionInput,
} from "@/types/pos";

type ARCreditNoteFormProps = {
  currentDate: string;
  invoices: BusinessTransaction[];
  existingCreditNotes: BusinessTransaction[];
  onCancel: () => void;
  onFindCreditNote: (creditNote: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const createRow = (lineId: number): ARCreditNoteRow => ({
  lineId,
  action: "Return",
  salesEmployee: "",
  deliveryOrderNumber: "",
});

function amount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ARCreditNoteForm({
  currentDate,
  invoices,
  existingCreditNotes,
  onCancel,
  onFindCreditNote,
  onSave,
}: ARCreditNoteFormProps) {
  const { notify } = useToast();
  const [partnerName, setPartnerName] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [gstin, setGstin] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [deliveryDate, setDeliveryDate] = useState(currentDate);
  const [placeOfSupply, setPlaceOfSupply] = useState("Kerala");
  const [gstType, setGstType] = useState("Registered");
  const [transactionType, setTransactionType] = useState("GST Tax Invoice");
  const [salesEmployee, setSalesEmployee] = useState("");
  const [rows, setRows] = useState<ARCreditNoteRow[]>([createRow(1)]);
  const [financeType, setFinanceType] = useState("None");
  const [financeNumber, setFinanceNumber] = useState("");
  const [creditType, setCreditType] = useState("Credit");
  const [returnType, setReturnType] = useState("Sales Return");
  const [approvedBy, setApprovedBy] = useState("");
  const [indicator, setIndicator] = useState("Default");
  const [exportInvoice, setExportInvoice] = useState(false);
  const [totalBeforeDiscount, setTotalBeforeDiscount] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [tax, setTax] = useState("0");
  const [financeDownPayment, setFinanceDownPayment] = useState("0");
  const [tcs, setTcs] = useState("0");
  const [eInvoice, setEInvoice] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const customerOptions = useMemo(
    () => [...new Set(invoices.map((invoice) => invoice.party))],
    [invoices],
  );
  const subtotal = amount(totalBeforeDiscount);
  const discountValue = Math.round(subtotal * amount(discountPercent) / 100 * 100) / 100;
  const total = Math.round((subtotal - discountValue + amount(rounding) + amount(tax) + amount(tcs)) * 100) / 100;

  function updateRow(lineId: number, update: Partial<ARCreditNoteRow>) {
    setRows((current) => current.map((row) => row.lineId === lineId ? { ...row, ...update } : row));
  }

  function addRow() {
    if (rows.length >= 50) {
      notify("A credit note can contain at most 50 rows.");
      return;
    }
    setRows((current) => [
      ...current,
      createRow(Math.max(0, ...current.map((row) => row.lineId)) + 1),
    ]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (partnerName.trim().length < 2) {
      notify("Enter a customer name.");
      return;
    }
    if (!invoiceId.trim()) {
      notify("Enter the original invoice ID for this credit note.");
      return;
    }
    if (rows.length === 0 || rows.some((row) => !row.action.trim())) {
      notify("Add at least one return row and select its action.");
      return;
    }
    if (subtotal <= 0 || total <= 0) {
      notify("Enter a valid amount greater than zero.");
      return;
    }
    if (
      amount(discountPercent) < 0 ||
      amount(discountPercent) > 100 ||
      amount(tax) < 0 ||
      amount(tcs) < 0 ||
      amount(financeDownPayment) < 0
    ) {
      notify("Check discount, tax, TCS, and finance amounts.");
      return;
    }

    const creditNote: ARCreditNoteDetails = {
      customerCode: customerCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      gstin: gstin.trim(),
      invoiceId: invoiceId.trim(),
      serialNumber: serialNumber.trim(),
      deliveryDate,
      placeOfSupply,
      gstType,
      transactionType,
      registerMode: "ARCreditNote",
      salesEmployee: salesEmployee.trim(),
      rows,
      financeType,
      financeNumber: financeNumber.trim(),
      creditType,
      returnType,
      approvedBy: approvedBy.trim(),
      indicator,
      export: exportInvoice,
      totalBeforeDiscount: subtotal,
      discountPercent: amount(discountPercent),
      discountAmount: discountValue,
      rounding: amount(rounding),
      tax: amount(tax),
      total,
      financeDownPayment: amount(financeDownPayment),
      tcs: amount(tcs),
      eInvoice,
      remarks: remarks.trim(),
    };
    const input: CreateBusinessTransactionInput = {
      party: partnerName.trim(),
      amount: total,
      date: documentDate,
      reference: invoiceId.trim(),
      details: `${returnType} · ${rows.length} row${rows.length === 1 ? "" : "s"}`,
      arCreditNote: creditNote,
    };

    setSaving(true);
    try {
      await onSave(input);
    } finally {
      setSaving(false);
    }
  }

  function findCreditNote() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter an AR credit note number to search.");
      return;
    }
    const record = existingCreditNotes.find(
      (item) => item.id.toLowerCase() === query ||
        item.arCreditNote?.serialNumber.toLowerCase() === query,
    );
    if (!record) {
      notify("No AR credit note found with that number.");
      return;
    }
    onFindCreditNote(record);
  }

  return (
    <form noValidate className="ar-credit-note-form" onSubmit={submit}>
      <FormTabs>
      <section className="ar-credit-note-section">
        <h3>Customer and invoice</h3>
        <div className="ar-credit-note-fields">
          <label className="form-field">
            <span>Customer code</span>
            <Input value={customerCode} onChange={(event) => setCustomerCode(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Customer name</span>
            <Input
              list="ar-credit-note-customers"
              value={partnerName}
              onChange={(event) => setPartnerName(event.target.value)}
              maxLength={100}
              required
            />
            <datalist id="ar-credit-note-customers">
              {customerOptions.map((name) => <option key={name} value={name} />)}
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
            <span>GSTIN</span>
            <Input value={gstin} onChange={(event) => setGstin(event.target.value)} maxLength={20} />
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
            <span>Invoice ID</span>
            <Input
              list="ar-credit-note-invoices"
              value={invoiceId}
              onChange={(event) => setInvoiceId(event.target.value)}
              maxLength={50}
              required
            />
          </label>
          <label className="form-field">
            <span>Document no.</span>
            <Input value="Generated on save" readOnly />
          </label>
          <label className="form-field">
            <span>Document date</span>
            <Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required />
          </label>
          <label className="form-field">
            <span>Delivery date</span>
            <Input type="date" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} required />
          </label>
          <label className="form-field">
            <span>Place of supply</span>
            <Select value={placeOfSupply} onChange={(event) => setPlaceOfSupply(event.target.value)}>
              <option>Kerala</option>
              <option>Tamil Nadu</option>
              <option>Karnataka</option>
              <option>Other</option>
            </Select>
          </label>
          <label className="form-field">
            <span>GST type</span>
            <Select value={gstType} onChange={(event) => setGstType(event.target.value)}>
              <option>Registered</option>
              <option>Unregistered</option>
              <option>Consumer</option>
            </Select>
          </label>
          <label className="form-field">
            <span>Transaction type</span>
            <Select value={transactionType} onChange={(event) => setTransactionType(event.target.value)}>
              <option>GST Tax Invoice</option>
              <option>Bill of Supply</option>
              <option>Export Invoice</option>
            </Select>
          </label>
          <label className="form-field">
            <span>Serial no.</span>
            <Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Sales employee</span>
            <Input value={salesEmployee} onChange={(event) => setSalesEmployee(event.target.value)} maxLength={80} />
          </label>
          <label className="form-field">
            <span>Register mode</span>
            <Input value="ARCreditNote" readOnly />
          </label>
        </div>
        <datalist id="ar-credit-note-invoices">
          {invoices.map((invoice) => <option key={invoice.id} value={invoice.id} />)}
        </datalist>
      </section>

      <section className="ar-credit-note-section">
        <div className="ar-credit-note-heading">
          <h3>Return lines</h3>
          <Button variant="secondary" onClick={addRow}><Icon name="plus" size={15} /> Add row</Button>
        </div>
        <div className="ar-credit-note-table-scroll">
          <table className="ar-credit-note-table">
            <thead>
              <tr><th>Delete</th><th>Action</th><th>Sales employee</th><th>DO number</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.lineId}>
                  <td>
                    {rows.length > 1 && (
                      <Button
                        variant="plain"
                        aria-label={`Delete return row ${row.lineId}`}
                        onClick={() => setRows((current) => current.filter((item) => item.lineId !== row.lineId))}
                      >
                        <Icon name="close" size={15} />
                      </Button>
                    )}
                  </td>
                  <td>
                    <Select value={row.action} onChange={(event) => updateRow(row.lineId, { action: event.target.value })}>
                      <option>Return</option>
                      <option>Exchange</option>
                      <option>Credit</option>
                    </Select>
                  </td>
                  <td><Input value={row.salesEmployee} onChange={(event) => updateRow(row.lineId, { salesEmployee: event.target.value })} maxLength={80} /></td>
                  <td><Input value={row.deliveryOrderNumber} onChange={(event) => updateRow(row.lineId, { deliveryOrderNumber: event.target.value })} maxLength={50} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="ar-credit-note-bottom-grid">
        <section className="ar-credit-note-section">
          <h3>Approval and return details</h3>
          <div className="ar-credit-note-fields ar-credit-note-two-columns">
            <label className="form-field">
              <span>Approved by</span>
              <Input value={approvedBy} onChange={(event) => setApprovedBy(event.target.value)} maxLength={80} />
            </label>
            <label className="form-field">
              <span>Indicator</span>
              <Select value={indicator} onChange={(event) => setIndicator(event.target.value)}>
                <option>Default</option><option>Information</option><option>Warning</option>
              </Select>
            </label>
            <label className="form-field">
              <span>Finance type</span>
              <Select value={financeType} onChange={(event) => setFinanceType(event.target.value)}>
                <option>None</option><option>Consumer finance</option><option>Bank finance</option>
              </Select>
            </label>
            <label className="form-field">
              <span>Finance no.</span>
              <Input value={financeNumber} onChange={(event) => setFinanceNumber(event.target.value)} maxLength={50} />
            </label>
            <label className="form-field">
              <span>Type of credit</span>
              <Select value={creditType} onChange={(event) => setCreditType(event.target.value)}>
                <option>Credit</option><option>Cash</option>
              </Select>
            </label>
            <label className="form-field">
              <span>Type of return</span>
              <Select value={returnType} onChange={(event) => setReturnType(event.target.value)}>
                <option>Sales Return</option><option>Damaged</option><option>Wrong item</option><option>Other</option>
              </Select>
            </label>
          </div>
          <div className="ar-credit-note-flags">
            <label><Checkbox checked={exportInvoice} onChange={(event) => setExportInvoice(event.target.checked)} /> Export</label>
            <label><Checkbox checked={eInvoice} onChange={(event) => setEInvoice(event.target.checked)} /> E-Invoice</label>
          </div>
        </section>

        <section className="ar-credit-note-section ar-credit-note-totals">
          <h3>Amount summary</h3>
          <label className="form-field">
            <span>Total before discount</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={totalBeforeDiscount} onChange={(event) => setTotalBeforeDiscount(event.target.value)} required />
          </label>
          <div className="ar-credit-note-discount">
            <label className="form-field">
              <span>Discount %</span>
              <Input type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} />
            </label>
            <label className="form-field">
              <span>Discount amount</span>
              <Input value={formatCurrency(discountValue)} readOnly />
            </label>
          </div>
          <label className="form-field">
            <span>Rounding</span>
            <Input type="number" min="-100000" max="100000" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} />
          </label>
          <label className="form-field">
            <span>Tax amount</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={tax} onChange={(event) => setTax(event.target.value)} />
          </label>
          <div className="ar-credit-note-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
          <label className="form-field">
            <span>Total finance DP</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={financeDownPayment} onChange={(event) => setFinanceDownPayment(event.target.value)} />
          </label>
          <label className="form-field">
            <span>TCS amount</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={tcs} onChange={(event) => setTcs(event.target.value)} />
          </label>
        </section>
      </div>

      <label className="form-field ar-credit-note-remarks">
        <span>Remarks</span>
        <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} maxLength={500} />
      </label>
      <div className="ar-credit-note-search">
        <label className="form-field">
          <span>Search credit note</span>
          <Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="ARCN-2026-0001" />
        </label>
        <Button variant="secondary" onClick={findCreditNote}><Icon name="search" size={15} /> Search</Button>
        <Button variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add credit note"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
