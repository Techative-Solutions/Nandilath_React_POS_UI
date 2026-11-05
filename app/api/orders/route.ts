import { addOrder, getOrders } from "@/services/orders";
import type { CreateOrderInput, PaymentMethod } from "@/types/pos";

const paymentMethods: PaymentMethod[] = ["UPI", "Card", "Cash"];

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return paymentMethods.some((payment) => payment === value);
}

export function GET() {
  return Response.json(getOrders());
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    throw error;
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Order details are required." }, { status: 400 });
  }

  const input = body as Partial<CreateOrderInput>;
  const customer = typeof input.customer === "string" ? input.customer.trim() : "";
  const amount = input.amount;

  if (!customer) {
    return Response.json({ error: "Customer name is required." }, { status: 400 });
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return Response.json({ error: "Enter a valid order total." }, { status: 400 });
  }

  if (!isPaymentMethod(input.payment)) {
    return Response.json({ error: "Select a valid payment method." }, { status: 400 });
  }

  const order = addOrder({
    customer,
    amount,
    payment: input.payment,
  });

  return Response.json(order, { status: 201 });
}
