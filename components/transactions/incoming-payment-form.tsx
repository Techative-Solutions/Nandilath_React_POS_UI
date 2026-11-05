"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  IncomingPaymentAllocation,
  IncomingPaymentDetails,
  SalesOrderPayment,
} from "@/types/pos";

type IncomingPaymentFormProps = {
  currentDate: string;
  invoices: BusinessTransaction[];
  existingPayments: BusinessTransaction[];
  onCancel: () => void;
  onFindPayment: (payment: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const emptyAllocation = (lineId: number): IncomingPaymentAllocation => ({
  lineId,
  selected: false,
  invoiceNumber: "",
  location: "Main",
  amount: 0,
});

export function IncomingPaymentForm({
  currentDate,
  invoices,
  existingPayments,
  onCancel,
  onFindPayment,
  onSave,
}: IncomingPaymentFormProps) {
  const { notify } = useToast();
  const [partnerType, setPartnerType] = useState<IncomingPaymentDetails["partnerType"]>("Customer");
  const [partnerName, setPartnerName] = useState("");
  const [partnerCode, setPartnerCode] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [block, setBlock] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [salesOrderNumber, setSalesOrderNumber] = useState("");
  const [documentDate, setDocumentDate] = useState(currentDate);
  const [documentDueDate, setDocumentDueDate] = useState(currentDate);
  const [allocations, setAllocations] = useState<IncomingPaymentAllocation[]>([emptyAllocation(1)]);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [payments, setPayments] = useState<SalesOrderPayment[]>([]);
  const [paymentOnAccount, setPaymentOnAccount] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  const partnerOptions = useMemo(
    () => partnerType === "Customer"
      ? [...new Set(invoices.map((invoice) => invoice.party))]
      : [],
    [invoices, partnerType],
  );
  const paymentTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const allocationTotal = allocations.reduce(
    (sum, allocation) => sum + (allocation.selected ? allocation.amount : 0),
    0,
  );
  const accountAmount = Number(paymentOnAccount) || 0;

  function updateAllocation(
    lineId: number,
    update: Partial<IncomingPaymentAllocation>,
  ) {
    setAllocations((current) =>
      current.map((allocation) =>
        allocation.lineId === lineId ? { ...allocation, ...update } : allocation,
      ),
    );
  }

  function addPayment() {
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
      notify("Enter a payment amount greater than zero.");
      return;
    }
    if (payments.length >= 30) {
      notify("A payment can contain at most 30 payment rows.");
      return;
    }
    setPayments((current) => [...current, { mode: paymentMode, amount, reference: "" }]);
    setPaymentAmount("");
  }

  function addAllocation() {
    if (allocations.length >= 50) {
      notify("A payment can contain at most 50 allocation rows.");
      return;
    }
    setAllocations((current) => [
      ...current,
      emptyAllocation(Math.max(0, ...current.map((item) => item.lineId)) + 1),
    ]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const party = partnerName.trim();
    if (party.length < 2) {
      notify(`Enter a ${partnerType.toLowerCase()} name.`);
      return;
    }
    if (payments.length === 0) {
      notify("Add at least one payment.");
      return;
    }
    if (payments.length > 30) {
      notify("A payment can contain at most 30 payment rows.");
      return;
    }
    if (allocationTotal + accountAmount > paymentTotal + 0.01) {
      notify("Invoice allocations and payment on account cannot exceed the payment total.");
      return;
    }
    if (allocations.some((allocation) => allocation.selected && !allocation.invoiceNumber.trim())) {
      notify("Enter an invoice number for each selected allocation.");
      return;
    }

    const incomingPayment: IncomingPaymentDetails = {
      partnerType,
      partnerCode: partnerCode.trim(),
      phone: phone.trim(),
      street: street.trim(),
      block: block.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      salesOrderNumber: salesOrderNumber.trim(),
      documentDueDate,
      paymentOnAccount: accountAmount,
      allocations,
      payments,
      remarks: remarks.trim(),
    };
    const selectedInvoices = allocations.filter(
      (allocation) => allocation.selected && allocation.invoiceNumber.trim(),
    );
    const payment: CreateBusinessTransactionInput = {
      party,
      amount: paymentTotal,
      date: documentDate,
      reference: payments.map((item) => item.mode).join(", "),
      details: selectedInvoices.length
        ? `Payment on ${selectedInvoices.map((item) => item.invoiceNumber).join(", ")}`
        : "Payment on account",
      incomingPayment,
    };

    setSaving(true);
    try {
      await onSave(payment);
    } finally {
      setSaving(false);
    }
  }

  function findPayment() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a payment number to search.");
      return;
    }
    const payment = existingPayments.find((record) => record.id.toLowerCase() === query);
    if (!payment) {
      notify("No incoming payment found with that number.");
      return;
    }
    onFindPayment(payment);
  }

  return (
    <form noValidate className="incoming-payment-form" onSubmit={submit}>
      <FormTabs>
      <div className="incoming-payment-type" role="group" aria-label="Partner type">
        <label>
          <input
            type="radio"
            name="partnerType"
            value="Customer"
            checked={partnerType === "Customer"}
            onChange={() => setPartnerType("Customer")}
          />
          Customer
        </label>
        <label>
          <input
            type="radio"
            name="partnerType"
            value="Supplier"
            checked={partnerType === "Supplier"}
            onChange={() => setPartnerType("Supplier")}
          />
          Supplier
        </label>
      </div>

      <section className="incoming-payment-section">
        <h3>{partnerType} details</h3>
        <div className="incoming-payment-fields">
          <label className="form-field">
            <span>{partnerType} name</span>
            <Input
              list="incoming-payment-partners"
              value={partnerName}
              onChange={(event) => setPartnerName(event.target.value)}
              placeholder={`Enter ${partnerType.toLowerCase()} name`}
              maxLength={100}
              required
            />
            <datalist id="incoming-payment-partners">
              {partnerOptions.map((name) => <option key={name} value={name} />)}
            </datalist>
          </label>
          <label className="form-field">
            <span>Code</span>
            <Input value={partnerCode} onChange={(event) => setPartnerCode(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Mobile</span>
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
            <span>Sales Order No.</span>
            <Input value={salesOrderNumber} onChange={(event) => setSalesOrderNumber(event.target.value)} maxLength={50} />
          </label>
          <label className="form-field">
            <span>Document date</span>
            <Input type="date" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} required />
          </label>
          <label className="form-field">
            <span>Due date</span>
            <Input type="date" value={documentDueDate} onChange={(event) => setDocumentDueDate(event.target.value)} required />
          </label>
        </div>
      </section>

      <section className="incoming-payment-section">
        <div className="incoming-payment-section-heading">
          <h3>Invoice allocation</h3>
          <Button
            variant="secondary"
            onClick={addAllocation}
          >
            <Icon name="plus" size={15} /> Add row
          </Button>
        </div>
        <div className="incoming-payment-allocation-scroll">
          <table className="incoming-payment-allocation-table">
            <thead>
              <tr>
                <th>Line ID</th>
                <th>Select</th>
                <th>Invoice No.</th>
                <th>Location</th>
                <th>Amount</th>
                <th aria-label="Remove allocation" />
              </tr>
            </thead>
            <tbody>
              {allocations.map((allocation) => (
                <tr key={allocation.lineId}>
                  <td>{allocation.lineId}</td>
                  <td><Checkbox checked={allocation.selected} onChange={(event) => updateAllocation(allocation.lineId, { selected: event.target.checked })} /></td>
                  <td>
                    <Input
                      list="incoming-payment-invoices"
                      value={allocation.invoiceNumber}
                      onChange={(event) => updateAllocation(allocation.lineId, { invoiceNumber: event.target.value })}
                      placeholder="Invoice number"
                      maxLength={50}
                    />
                  </td>
                  <td>
                    <Select value={allocation.location} onChange={(event) => updateAllocation(allocation.lineId, { location: event.target.value })}>
                      <option value="Main">Main</option>
                      <option value="Branch">Branch</option>
                    </Select>
                  </td>
                  <td><Input type="number" min="0" step="0.01" value={allocation.amount} onChange={(event) => updateAllocation(allocation.lineId, { amount: Number(event.target.value) || 0 })} /></td>
                  <td>
                    {allocations.length > 1 && (
                      <Button
                        variant="plain"
                        aria-label={`Remove allocation row ${allocation.lineId}`}
                        onClick={() => setAllocations((current) => current.filter((item) => item.lineId !== allocation.lineId))}
                      >
                        <Icon name="close" size={15} />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <datalist id="incoming-payment-invoices">
          {invoices.map((invoice) => <option key={invoice.id} value={invoice.id} />)}
        </datalist>
      </section>

      <div className="incoming-payment-lower-grid">
        <section className="incoming-payment-section incoming-payment-method-panel">
          <h3>Payment method</h3>
          <div className="incoming-payment-entry">
            <label className="form-field">
              <span>Mode</span>
              <Select value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}>
                <option>Cash</option>
                <option>UPI</option>
                <option>Card</option>
              </Select>
            </label>
            <label className="form-field">
              <span>Amount</span>
              <Input type="number" min="0.01" max="1000000000" step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="0.00" />
            </label>
            <Button onClick={addPayment}><Icon name="plus" size={15} /> Add payment</Button>
          </div>
          <div className="incoming-payment-list" aria-live="polite">
            {payments.map((payment, index) => (
              <div className="incoming-payment-list-row" key={`${payment.mode}-${index}`}>
                <span>{payment.mode} · {formatCurrency(payment.amount)}</span>
                <Button
                  variant="plain"
                  aria-label={`Remove ${payment.mode} payment`}
                  onClick={() => setPayments((current) => current.filter((_, paymentIndex) => paymentIndex !== index))}
                >
                  <Icon name="close" size={15} />
                </Button>
              </div>
            ))}
            {payments.length === 0 && <p>No payments added.</p>}
          </div>
          <div className="incoming-payment-total-row">
            <span>Total Amount Due</span>
            <strong>{formatCurrency(paymentTotal)}</strong>
          </div>
          <label className="form-field incoming-payment-account">
            <span>Payment On Account</span>
            <Input type="number" min="0" max="1000000000" step="0.01" value={paymentOnAccount} onChange={(event) => setPaymentOnAccount(event.target.value)} />
          </label>
          <div className="incoming-payment-total-row incoming-payment-unallocated">
            <span>Unallocated</span>
            <strong>{formatCurrency(Math.max(0, paymentTotal - allocationTotal - accountAmount))}</strong>
          </div>
        </section>
        <label className="form-field incoming-payment-remarks">
          <span>Remarks</span>
          <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={5} maxLength={500} />
        </label>
      </div>

      <div className="incoming-payment-search">
        <label className="form-field">
          <span>Search payment</span>
          <Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="PAY-2026-0031" />
        </label>
        <Button variant="secondary" onClick={findPayment}><Icon name="search" size={15} /> Search</Button>
        <Button variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
      </div>

      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>
          <Icon name="check" size={16} /> {saving ? "Saving..." : "Add Payment"}
        </Button>
      </div>
      </FormTabs>
    </form>
  );
}
