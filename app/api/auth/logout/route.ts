import { NextResponse } from "next/server";
import {
  BACKEND_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/services/auth-session";

export function POST() {
  const response = NextResponse.json({ success: true });
  for (const cookieName of [SESSION_COOKIE_NAME, BACKEND_SESSION_COOKIE_NAME]) {
    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
