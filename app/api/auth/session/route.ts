import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSessionUserName,
  SESSION_COOKIE_NAME,
} from "@/services/auth-session";

export async function GET() {
  const cookieStore = await cookies();
  const userName = getSessionUserName(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  );

  if (!userName) {
    return NextResponse.json(
      { error: "Authentication is required." },
      { status: 401 },
    );
  }

  return NextResponse.json({ userName });
}
