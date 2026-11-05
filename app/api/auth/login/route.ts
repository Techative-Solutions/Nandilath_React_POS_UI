import { NextResponse } from "next/server";
import {
  BACKEND_SESSION_COOKIE_NAME,
  createSessionToken,
  isSessionSigningConfigured,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
} from "@/services/auth-session";

const loginApiUrl =
  process.env.GMART_LOGIN_API_URL ??
  "https://endeared-dugout-hydrant.ngrok-free.dev/api/Login";

export async function POST(request: Request) {
  if (!isSessionSigningConfigured()) {
    return NextResponse.json(
      { error: "Login is not configured on this server." },
      { status: 503 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }
    throw error;
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Username and password are required." },
      { status: 400 },
    );
  }

  const input = body as { userName?: unknown; password?: unknown };
  if (
    typeof input.userName !== "string" ||
    typeof input.password !== "string" ||
    input.userName.trim().length === 0 ||
    input.userName.length > 254 ||
    input.password.length > 1024
  ) {
    return NextResponse.json(
      { error: "Enter your username and password." },
      { status: 400 },
    );
  }

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(loginApiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        UserName: input.userName.trim(),
        Password: input.password,
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach the login service. Please try again." },
      { status: 502 },
    );
  }

  const responseText = await upstreamResponse.text();
  let result: unknown;
  try {
    result = JSON.parse(responseText);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return NextResponse.json(
      { error: "The login service returned an invalid response." },
      { status: 502 },
    );
  }

  if (
    typeof result !== "object" ||
    result === null ||
    !("Success" in result) ||
    result.Success !== true ||
    !("UserName" in result) ||
    typeof result.UserName !== "string" ||
    !("SessionId" in result) ||
    typeof result.SessionId !== "string" ||
    result.SessionId.length === 0
  ) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "Message" in result &&
      typeof result.Message === "string"
        ? result.Message
        : "Username or password is incorrect.";
    return NextResponse.json(
      { error: message },
      { status: upstreamResponse.status === 401 ? 401 : 502 },
    );
  }

  const response = NextResponse.json({
    success: true,
    userName: input.userName.trim(),
  });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    createSessionToken(input.userName.trim()),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
    },
  );
  response.cookies.set(BACKEND_SESSION_COOKIE_NAME, result.SessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}
