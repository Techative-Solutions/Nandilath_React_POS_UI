"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { FormTabs } from "@/components/ui/form-tabs";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/services/orders";
import type {
  BusinessTransaction,
  CreateBusinessTransactionInput,
  DepositDetails,
} from "@/types/pos";

type DepositFormProps = {
  currentDate: string;
  existingDeposits: BusinessTransaction[];
  onCancel: () => void;
  onFindDeposit: (record: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const paymentModes: DepositDetails["paymentMode"][] = ["Cash", "Cheque", "Card", "UPI"];

export function DepositForm({
  currentDate,
  existingDeposits,
  onCancel,
  onFindDeposit,
  onSave,
}: DepositFormProps) {
  const { notify } = useToast();
  const [ledger, setLedger] = useState("");
  const [amount, setAmount] = useState("");
  const ledgerBalance = "0.00";
  const [paymentMode, setPaymentMode] = useState<DepositDetails["paymentMode"]>("Cash");
  const [documentMode, setDocumentMode] = useState<"Automatic" | "Manual">("Automatic");
  const [documentNumber, setDocumentNumber] = useState("");
  const [depositDate, setDepositDate] = useState(currentDate);
  const [glAccount, setGlAccount] = useState("");
  const [remarks, setRemarks] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [saving, setSaving] = useState(false);

  function findDeposit() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a deposit document number to search.");
      return;
    }
    const record = existingDeposits.find((item) =>
      item.id.toLowerCase() === query ||
      item.deposit?.documentNumber.toLowerCase() === query ||
      item.reference.toLowerCase() === query,
    );
    if (!record) {
      notify("No deposit found with that document number.");
      return;
    }
    onFindDeposit(record);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const depositAmount = Number(amount);
    const balance = Number(ledgerBalance);
    if (ledger.trim().length < 2) {
      notify("Enter a ledger name with at least 2 characters.");
      return;
    }
    if (!Number.isFinite(depositAmount) || depositAmount <= 0 || depositAmount > 1_000_000_000) {
      notify("Enter a valid deposit amount.");
      return;
    }
    if (!Number.isFinite(balance) || balance < 0 || balance > 1_000_000_000) {
      notify("Enter a valid ledger balance.");
      return;
    }
    if (!depositDate || (documentMode === "Manual" && !documentNumber.trim())) {
      notify("Choose a deposit date and enter the manual document number.");
      return;
    }

    const deposit: DepositDetails = {
      ledger: ledger.trim(),
      amount: depositAmount,
      ledgerBalance: balance,
      paymentMode,
      documentNumber: documentMode === "Manual" ? documentNumber.trim() : "",
      depositDate,
      glAccount: glAccount.trim(),
      remarks: remarks.trim(),
    };

    setSaving(true);
    try {
      await onSave({
        party: deposit.ledger,
        amount: deposit.amount,
        date: depositDate,
        reference: deposit.documentNumber || deposit.glAccount || paymentMode,
        details: `${paymentMode} deposit${remarks.trim() ? ` · ${remarks.trim()}` : ""}`,
        deposit,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate className="deposit-form" onSubmit={submit}>
      <FormTabs>
      <section className="deposit-main-fields">
        <label className="form-field deposit-ledger-field">
          <span>Ledger</span>
          <Input value={ledger} onChange={(event) => setLedger(event.target.value)} maxLength={120} required placeholder="Enter ledger name" />
        </label>
        <label className="form-field deposit-amount-field">
          <span>Amount</span>
          <Input type="number" min="0.01" max="1000000000" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
        </label>
        <label className="form-field deposit-balance-field">
          <span>Ledger Balance</span>
          <Input type="number" value={ledgerBalance} readOnly aria-describedby="deposit-ledger-balance-note" />
          <small id="deposit-ledger-balance-note" className="deposit-field-note">Demo snapshot; no live ledger connection.</small>
        </label>
        <fieldset className="deposit-payment-modes">
          <legend>Payment mode</legend>
          {paymentModes.map((mode) => (
            <label key={mode}>
              <input type="radio" name="paymentMode" value={mode} checked={paymentMode === mode} onChange={() => setPaymentMode(mode)} />
              <span>{mode}</span>
            </label>
          ))}
        </fieldset>
        <label className="form-field deposit-doc-mode">
          <span>DocNum mode</span>
          <Select value={documentMode} onChange={(event) => setDocumentMode(event.target.value as "Automatic" | "Manual")}>
            <option>Automatic</option><option>Manual</option>
          </Select>
        </label>
        <label className="form-field deposit-doc-number">
          <span>Document no.</span>
          <Input value={documentMode === "Automatic" ? "Generated on save" : documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} maxLength={50} disabled={documentMode === "Automatic"} required={documentMode === "Manual"} />
        </label>
        <label className="form-field deposit-date">
          <span>Deposit Date</span>
          <Input type="date" value={depositDate} onChange={(event) => setDepositDate(event.target.value)} required />
        </label>
        <label className="form-field deposit-gl-account">
          <span>G/L Account</span>
          <Input value={glAccount} onChange={(event) => setGlAccount(event.target.value)} maxLength={120} />
        </label>
      </section>

      <section className="deposit-bottom-fields">
        <label className="form-field">
          <span>Remarks</span>
          <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} maxLength={500} />
        </label>
        <div className="deposit-total">
          <span>Total Amount</span>
          <strong>{amount && Number.isFinite(Number(amount)) ? formatCurrency(Number(amount)) : formatCurrency(0)}</strong>
        </div>
      </section>

      <div className="deposit-actions">
        <label className="form-field">
          <span>Search deposit</span>
          <Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="DEP-2026-0001" />
        </label>
        <Button type="button" variant="secondary" onClick={findDeposit}><Icon name="search" size={15} /> Search</Button>
        <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Deposit"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
