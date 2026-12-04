import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "../shared/types";

interface TokenClaims {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

const encode = (value: string): string => Buffer.from(value).toString("base64url");
const secret = (): string | undefined => process.env.JWT_SECRET;

export function signToken(userId: string, role: UserRole): string | undefined {
  const key = secret();
  if (!key) return undefined;
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = encode(JSON.stringify({ sub: userId, role, iat: issuedAt, exp: issuedAt + 900 }));
  const data = `${header}.${payload}`;
  const signature = createHmac("sha256", key).update(data).digest("base64url");
  return `${data}.${signature}`;
}

export function verifyToken(token: string): TokenClaims | undefined {
  const key = secret();
  if (!key) return undefined;
  const [header, payload, signature, extra] = token.split(".");
  if (!header || !payload || !signature || extra !== undefined) return undefined;
  try {
    const parsedHeader = JSON.parse(Buffer.from(header, "base64url").toString("utf8")) as { alg?: string; typ?: string };
    if (parsedHeader.alg !== "HS256" || parsedHeader.typ !== "JWT") return undefined;
  } catch {
    return undefined;
  }
  const data = `${header}.${payload}`;
  const expected = createHmac("sha256", key).update(data).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return undefined;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return undefined;

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as TokenClaims;
    if (
      typeof claims.sub !== "string" ||
      (claims.role !== "student" && claims.role !== "reviewer") ||
      typeof claims.exp !== "number" ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) return undefined;
    return claims;
  } catch {
    return undefined;
  }
}
