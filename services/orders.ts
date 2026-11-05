import type { CreateOrderInput, Order } from "@/types/pos";

const orders: Order[] = [
  { id: "ORD-2024-0847", customer: "Aarav Mehta", initials: "AM", color: "lavender", date: "Today, 10:42 AM", items: 4, amount: 2480, payment: "UPI", status: "Completed" },
  { id: "ORD-2024-0846", customer: "Priya Sharma", initials: "PS", color: "peach", date: "Today, 10:36 AM", items: 2, amount: 1250, payment: "Card", status: "Completed" },
  { id: "ORD-2024-0845", customer: "Rohan Kapoor", initials: "RK", color: "mint", date: "Today, 10:18 AM", items: 6, amount: 4320, payment: "Cash", status: "Pending" },
  { id: "ORD-2024-0844", customer: "Ananya Patel", initials: "AP", color: "butter", date: "Today, 9:54 AM", items: 3, amount: 1890, payment: "UPI", status: "Completed" },
  { id: "ORD-2024-0843", customer: "Kabir Singh", initials: "KS", color: "sky", date: "Today, 9:32 AM", items: 1, amount: 640, payment: "Card", status: "Refunded" },
];
let nextOrderNumber = 848;

export function getOrders() {
  return orders.map((order) => ({ ...order }));
}

export function addOrder(input: CreateOrderInput): Order {
  const customer = input.customer.trim();
  const initials = customer
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const order: Order = {
    id: `ORD-2024-${String(nextOrderNumber++).padStart(4, "0")}`,
    customer,
    initials,
    color: "mint",
    date: new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date()),
    items: 1,
    amount: input.amount,
    payment: input.payment,
    status: "Completed",
  };

  orders.unshift(order);
  return { ...order };
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
