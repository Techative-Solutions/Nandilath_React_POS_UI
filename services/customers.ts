import type { CreateCustomerInput, Customer } from "@/types/pos";

const customers: Customer[] = [
  { id: "CUS-1005", name: "Aarav Mehta", phone: "+91 98765 43210", email: "aarav.mehta@example.com", joinedAt: "Oct 08, 2026", orders: 8, totalSpent: 12480, notes: "Prefers UPI payments." },
  { id: "CUS-1004", name: "Priya Sharma", phone: "+91 98765 12340", email: "priya.sharma@example.com", joinedAt: "Oct 06, 2026", orders: 5, totalSpent: 8250, notes: "" },
  { id: "CUS-1003", name: "Rohan Kapoor", phone: "+91 98765 11223", email: "rohan.kapoor@example.com", joinedAt: "Oct 03, 2026", orders: 12, totalSpent: 18320, notes: "Regular customer." },
  { id: "CUS-1002", name: "Ananya Patel", phone: "+91 98765 77889", email: "ananya.patel@example.com", joinedAt: "Sep 28, 2026", orders: 3, totalSpent: 4690, notes: "" },
  { id: "CUS-1001", name: "Kabir Singh", phone: "+91 98765 99001", email: "kabir.singh@example.com", joinedAt: "Sep 22, 2026", orders: 6, totalSpent: 9790, notes: "" },
];

let nextCustomerNumber = 1006;

export function getCustomers() {
  return customers.map((customer) => ({ ...customer }));
}

export function addCustomer(input: CreateCustomerInput) {
  const customer: Customer = {
    id: `CUS-${nextCustomerNumber++}`,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim().toLowerCase(),
    notes: input.notes.trim(),
    joinedAt: new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date()),
    orders: 0,
    totalSpent: 0,
  };

  customers.unshift(customer);
  return { ...customer };
}
