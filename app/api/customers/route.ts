import { addCustomer, getCustomers } from "@/services/customers";
import type { CreateCustomerInput } from "@/types/pos";

export function GET() {
  return Response.json(getCustomers());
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
    return Response.json({ error: "Customer details are required." }, { status: 400 });
  }

  const input = body as Partial<CreateCustomerInput>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const notes = typeof input.notes === "string" ? input.notes : "";

  if (name.length < 2) {
    return Response.json({ error: "Enter a customer name with at least 2 characters." }, { status: 400 });
  }

  if (!/^\+?[\d\s()-]{7,20}$/.test(phone)) {
    return Response.json({ error: "Enter a valid phone number." }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const customer = addCustomer({ name, phone, email, notes });
  return Response.json(customer, { status: 201 });
}
