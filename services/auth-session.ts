import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE_NAME = "marketly_session";
export const BACKEND_SESSION_COOKIE_NAME = "gmart_backend_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function authSecret() {
  const secret =
    process.env.POS_AUTH_SECRET ??
    (process.env.NODE_ENV === "development"
      ? "gmartpos-local-development-secret-do-not-use-in-production"
      : undefined);
  return secret && secret.length >= 32 ? secret : null;
}

export function isSessionSigningConfigured() {
  return Boolean(authSecret());
}

function signaturesMatch(left: string, right: string) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return (
    leftBytes.length === rightBytes.length &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}

export function createSessionToken(userName: string) {
  const secret = authSecret();
  if (!secret) {
    throw new Error("POS_AUTH_SECRET must contain at least 32 characters.");
  }

  const payload = Buffer.from(
    JSON.stringify({
      userName: userName.trim(),
      expiresAt: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function getSessionUserName(token: string | undefined) {
  const secret = authSecret();
  if (!secret || !token || token.length > 2048) return null;

  const [payload, signature, ...extra] = token.split(".");
  if (
    !payload ||
    !signature ||
    extra.length > 0 ||
    !/^[A-Za-z0-9_-]{43}$/.test(signature)
  ) {
    return null;
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  if (!signaturesMatch(signature, expectedSignature)) return null;

  try {
    const claims: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (
      typeof claims === "object" &&
      claims !== null &&
      "userName" in claims &&
      typeof claims.userName === "string" &&
      claims.userName.length > 0 &&
      "expiresAt" in claims &&
      typeof claims.expiresAt === "number" &&
      claims.expiresAt > Math.floor(Date.now() / 1000)
    ) {
      return claims.userName;
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidSession(token: string | undefined) {
  return getSessionUserName(token) !== null;
}
