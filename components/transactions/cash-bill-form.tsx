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
  SalesOrderDetails,
  SalesOrderItem,
  SalesOrderPayment,
} from "@/types/pos";

type CashBillFormProps = {
  currentDate: string;
  existingBills: BusinessTransaction[];
  onCancel: () => void;
  onFindBill: (bill: BusinessTransaction) => void;
  onSave: (input: CreateBusinessTransactionInput) => Promise<void>;
};

const products = [
  { code: "ITM-001", barcode: "8901001000011", name: "Grocery item", price: 1000, warehouse: "Main", tax: "GST 5%", branchStock: 12, inStock: 24 },
  { code: "ITM-002", barcode: "8901001000028", name: "Household item", price: 480, warehouse: "Main", tax: "GST 12%", branchStock: 7, inStock: 18 },
  { code: "ITM-003", barcode: "8901001000035", name: "Kitchen item", price: 2490, warehouse: "Main", tax: "GST 18%", branchStock: 3, inStock: 8 },
  { code: "ITM-004", barcode: "8901001000042", name: "Cleaning item", price: 600, warehouse: "Branch", tax: "GST 18%", branchStock: 16, inStock: 32 },
  { code: "ITM-005", barcode: "8901001000059", name: "Personal care item", price: 350, warehouse: "Main", tax: "GST 5%", branchStock: 6, inStock: 15 },
];

export function CashBillForm({
  currentDate,
  existingBills,
  onCancel,
  onFindBill,
  onSave,
}: CashBillFormProps) {
  const { notify } = useToast();
  const [customerName, setCustomerName] = useState("Cash Customer");
  const [customerCode, setCustomerCode] = useState("CASH-manager");
  const [phone, setPhone] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("Kerala");
  const [salesEmployee, setSalesEmployee] = useState("");
  const [refBy, setRefBy] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(currentDate);
  const [serialNumber, setSerialNumber] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [searchBy, setSearchBy] = useState("Barcode");
  const [productQuery, setProductQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [items, setItems] = useState<SalesOrderItem[]>([]);
  const [payments, setPayments] = useState<SalesOrderPayment[]>([]);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [appliedAmount, setAppliedAmount] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [taxPercent, setTaxPercent] = useState("0");
  const [rounding, setRounding] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discount = subtotal * (Number(discountPercent) || 0) / 100;
  const tax = (subtotal - discount) * (Number(taxPercent) || 0) / 100;
  const total = Math.round((subtotal - discount + tax + (Number(rounding) || 0)) * 100) / 100;
  const paidTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, total - paidTotal - (Number(appliedAmount) || 0));
  const matchingProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    return products.filter((product) => !query || [
      product.name,
      product.code,
      product.barcode,
    ].some((value) => value.toLowerCase().includes(query)));
  }, [productQuery]);

  function addItem() {
    const query = productQuery.trim().toLowerCase();
    const product = products.find((candidate) =>
      searchBy === "Barcode"
        ? candidate.barcode.toLowerCase() === query
        : searchBy === "Item code"
          ? candidate.code.toLowerCase() === query
          : candidate.name.toLowerCase() === query,
    );
    const itemQuantity = Number(quantity);
    if (!product) {
      notify(`No product found for this ${searchBy.toLowerCase()}.`);
      return;
    }
    if (!Number.isFinite(itemQuantity) || itemQuantity <= 0) {
      notify("Enter a valid quantity greater than zero.");
      return;
    }

    setItems((current) => [
      ...current,
      {
        code: product.code,
        name: product.name,
        action: "Add",
        quantity: itemQuantity,
        unitPrice: product.price,
        salesEmployee: salesEmployee.trim(),
        deliveryOrderNumber: "",
        warranty: false,
        invoiceType: "GST Tax Invoice",
        warehouse: product.warehouse,
        taxCode: product.tax,
        mrp: product.price,
        cumulative: product.price * itemQuantity,
        branchStock: product.branchStock,
        inStock: product.inStock,
      },
    ]);
    setProductQuery("");
    setQuantity("1");
  }

  function addPayment() {
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
      notify("Enter a payment amount not greater than the remaining balance.");
      return;
    }
    setPayments((current) => [...current, { mode: paymentMode, amount, reference: "" }]);
    setPaymentAmount("");
  }

  function findBill() {
    const query = searchNumber.trim().toLowerCase();
    if (!query) {
      notify("Enter a cash bill number to search.");
      return;
    }
    const bill = existingBills.find((record) => record.id.toLowerCase() === query);
    if (!bill) {
      notify("No cash bill was found with that document number.");
      return;
    }
    onFindBill(bill);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) {
      notify("Add at least one item to the cash bill.");
      return;
    }
    const discountRate = Number(discountPercent);
    const taxRate = Number(taxPercent);
    const roundingAmount = Number(rounding);
    const applied = Number(appliedAmount);
    if (
      customerName.trim().length < 2 ||
      !deliveryDate ||
      !Number.isFinite(discountRate) || discountRate < 0 || discountRate > 100 ||
      !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100 ||
      !Number.isFinite(roundingAmount) || Math.abs(roundingAmount) > 100_000 ||
      !Number.isFinite(applied) || applied < 0 ||
      total <= 0 || paidTotal + applied > total + 0.01
    ) {
      notify("Check the customer, dates, adjustments, and payment balance.");
      return;
    }

    const salesOrder: SalesOrderDetails = {
      customerCode: customerCode.trim(),
      phone: phone.trim(),
      customerBalance: 0,
      street: "",
      block: "",
      city: "",
      zipCode: "",
      gstin: "",
      panNumber: "",
      placeOfSupply: placeOfSupply.trim(),
      gstType: "Consumer",
      salesEmployee: salesEmployee.trim(),
      deliveryDate,
      deliveryAddress: "",
      deliveryPinCode: "",
      paymentMode,
      exchange: false,
      exchangeAmount: 0,
      financeType: "None",
      financeNumber: "",
      creditType: "Cash",
      approvedBy: "",
      financeDownPayment: 0,
      rounding: roundingAmount,
      tcsPercent: 0,
      discountPercent: discountRate,
      taxPercent: taxRate,
      payments,
      remarks: remarks.trim(),
      items,
    };

    setSaving(true);
    try {
      await onSave({
        party: customerName.trim(),
        amount: total,
        date: currentDate,
        reference: payments.map((payment) => payment.mode).join(", ") || "Unpaid",
        details: `${items.length} items${remarks.trim() ? ` · ${remarks.trim()}` : ""}`,
        salesOrder,
        cashBill: { serialNumber: serialNumber.trim(), appliedAmount: applied, refBy: refBy.trim() },
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate className="sales-order-form cash-bill-form" onSubmit={submit}>
      <FormTabs>
      <section className="sales-order-section">
        <div className="sales-order-section-heading">
          <h3>Cash bill details</h3>
          <div className="sales-order-document-meta">
            <span>DocNum <strong>Auto on save</strong></span>
            <span>Register mode <strong>CashBill</strong></span>
          </div>
        </div>
        <div className="cash-bill-tools">
          <label className="form-field"><span>Search cash bill</span><Input value={searchNumber} onChange={(event) => setSearchNumber(event.target.value)} placeholder="Document number" /></label>
          <Button type="button" variant="secondary" onClick={findBill}><Icon name="search" size={15} /> Search</Button>
          <Button type="button" variant="secondary" onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
          <Button type="button" variant="secondary" onClick={() => setSerialNumber(`SER-${Date.now().toString().slice(-8)}`)}>Serial</Button>
        </div>
        <div className="sales-order-grid sales-order-grid-four cash-bill-customer-grid">
          <label className="form-field"><span>Customer name</span><Input value={customerName} onChange={(event) => setCustomerName(event.target.value)} maxLength={100} required /></label>
          <label className="form-field"><span>Customer code</span><Input value={customerCode} onChange={(event) => setCustomerCode(event.target.value)} maxLength={40} required /></label>
          <label className="form-field"><span>Place of supply</span><Input value={placeOfSupply} onChange={(event) => setPlaceOfSupply(event.target.value)} maxLength={60} /></label>
          <label className="form-field"><span>Mobile number</span><Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={20} /></label>
          <label className="form-field"><span>Sales employee</span><Select value={salesEmployee} onChange={(event) => setSalesEmployee(event.target.value)}><option value="">Select employee</option><option>Neha Sharma</option><option>Arjun Kumar</option><option>Priya Nair</option></Select></label>
          <label className="form-field"><span>Ref By</span><Input value={refBy} onChange={(event) => setRefBy(event.target.value)} maxLength={100} /></label>
          <label className="form-field"><span>DocDate</span><Input type="date" value={currentDate} readOnly /></label>
          <label className="form-field"><span>DeliveryDate</span><Input type="date" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} required /></label>
          <label className="form-field"><span>Serial number</span><Input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} maxLength={50} /></label>
        </div>
      </section>

      <section className="sales-order-section">
        <div className="sales-order-section-heading">
          <h3>Bill items</h3><span>{items.length} items</span>
        </div>
        <div className="cash-bill-item-entry">
          <label className="form-field"><span>Search by</span><Select value={searchBy} onChange={(event) => setSearchBy(event.target.value)}><option>Barcode</option><option>Item</option><option>Item code</option></Select></label>
          <label className="form-field"><span>Search by barcode / item</span><Input value={productQuery} list="cash-bill-products" onChange={(event) => setProductQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addItem(); } }} placeholder="Scan barcode or search" /><datalist id="cash-bill-products">{matchingProducts.map((product) => <option key={product.code} value={searchBy === "Barcode" ? product.barcode : searchBy === "Item code" ? product.code : product.name}>{product.name} · {product.code}</option>)}</datalist></label>
          <label className="form-field"><span>Quantity</span><Input type="number" min="0.01" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
          <Button type="button" variant="secondary" onClick={addItem}><Icon name="plus" size={15} /> Add item</Button>
        </div>
        <div className="sales-order-items-scroll">
          <table className="sales-order-items cash-bill-items">
            <thead><tr><th>Delete</th><th>Action</th><th>Description</th><th>Warehouse</th><th>Tax code</th><th>MRP</th><th>Cumulative</th><th>Quantity</th><th>Branch stock</th><th>In stock</th></tr></thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={`${item.code}-${index}`}>
                  <td><Button type="button" variant="plain" className="sales-order-remove" aria-label={`Remove ${item.name}`} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Icon name="close" size={15} /></Button></td>
                  <td><Select value={item.action} onChange={(event) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, action: event.target.value as SalesOrderItem["action"] } : row))}><option>Add</option><option>Exchange</option><option>Free</option></Select></td>
                  <td><strong>{item.name}</strong><small>{item.code}</small></td>
                  <td>{item.warehouse}</td>
                  <td>{item.taxCode}</td>
                  <td><Input aria-label={`MRP for ${item.name}`} type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, unitPrice: Number(event.target.value), mrp: Number(event.target.value), cumulative: Number(event.target.value) * row.quantity } : row))} /></td>
                  <td>{formatCurrency(item.quantity * item.unitPrice)}</td>
                  <td><Input aria-label={`Quantity for ${item.name}`} type="number" min="0.01" step="0.01" value={item.quantity} onChange={(event) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: Number(event.target.value), cumulative: Number(event.target.value) * row.unitPrice } : row))} /></td>
                  <td>{item.branchStock}</td>
                  <td>{item.inStock}</td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={10} className="sales-order-empty">Scan a barcode or search for an item to begin.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sales-order-bottom-grid">
        <div className="sales-order-section">
          <h3>Payments and remarks</h3>
          <div className="cash-bill-payment-entry">
            <label className="form-field"><span>Type</span><Select value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Credit</option></Select></label>
            <label className="form-field"><span>Payment amount</span><Input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label>
            <Button type="button" variant="secondary" onClick={addPayment}><Icon name="plus" size={14} /> Add Payment</Button>
          </div>
          {payments.length > 0 && <div className="sales-order-payments cash-bill-payment-list">{payments.map((payment, index) => <div key={`${payment.mode}-${index}`}><span>{payment.mode}</span><strong>{formatCurrency(payment.amount)}</strong><Button type="button" variant="plain" className="sales-order-remove" aria-label={`Remove payment ${index + 1}`} onClick={() => setPayments((current) => current.filter((_, paymentIndex) => paymentIndex !== index))}><Icon name="close" size={14} /></Button></div>)}</div>}
          <div className="cash-bill-lower-fields">
            <label className="form-field"><span>Applied amount</span><Input type="number" min="0" max={Math.max(0, total - paidTotal)} step="0.01" value={appliedAmount} onChange={(event) => setAppliedAmount(event.target.value)} /></label>
            <label className="form-field"><span>Remarks</span><Input value={remarks} onChange={(event) => setRemarks(event.target.value)} maxLength={500} placeholder="Optional remarks" /></label>
          </div>
        </div>
        <div className="sales-order-section sales-order-total-section cash-bill-total-section">
          <h3>Bill total</h3>
          <div className="sales-order-total-row"><span>Total before discount</span><strong>{formatCurrency(subtotal)}</strong></div>
          <label className="sales-order-rate"><span>Discount (%)</span><Input aria-label="Discount percent" type="number" min="0" max="100" step="0.01" value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} /></label>
          <div className="sales-order-total-row"><span>Discount</span><strong>−{formatCurrency(discount)}</strong></div>
          <label className="sales-order-rate"><span>Tax (%)</span><Input aria-label="Tax percent" type="number" min="0" max="100" step="0.01" value={taxPercent} onChange={(event) => setTaxPercent(event.target.value)} /></label>
          <div className="sales-order-total-row"><span>Tax</span><strong>{formatCurrency(tax)}</strong></div>
          <label className="sales-order-rate"><span>Rounding</span><Input aria-label="Rounding amount" type="number" step="0.01" value={rounding} onChange={(event) => setRounding(event.target.value)} /></label>
          <div className="sales-order-total-row sales-order-grand-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
          <div className="sales-order-total-row"><span>Applied amount</span><strong>{formatCurrency(Number(appliedAmount) || 0)}</strong></div>
          <div className="sales-order-total-row"><span>Payments received</span><strong>{formatCurrency(paidTotal)}</strong></div>
          <div className="sales-order-total-row sales-order-balance"><span>Balance due</span><strong>{formatCurrency(balance)}</strong></div>
        </div>
      </section>

      <div className="modal-actions sales-order-actions">
        <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>Cancel</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={() => window.print()}><Icon name="receipt" size={15} /> Print</Button>
        <Button type="submit" disabled={saving}><Icon name="check" size={16} /> {saving ? "Saving..." : "Add Cash Bill"}</Button>
      </div>
      </FormTabs>
    </form>
  );
}
