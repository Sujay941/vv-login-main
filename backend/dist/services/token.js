import { createHmac, timingSafeEqual } from "node:crypto";
const encode = (value) => Buffer.from(value).toString("base64url");
const secret = () => process.env.JWT_SECRET;
export function signToken(userId, role) {
    const key = secret();
    if (!key)
        return undefined;
    const issuedAt = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = encode(JSON.stringify({ sub: userId, role, iat: issuedAt, exp: issuedAt + 900 }));
    const data = `${header}.${payload}`;
    const signature = createHmac("sha256", key).update(data).digest("base64url");
    return `${data}.${signature}`;
}
export function verifyToken(token) {
    const key = secret();
    if (!key)
        return undefined;
    const [header, payload, signature, extra] = token.split(".");
    if (!header || !payload || !signature || extra !== undefined)
        return undefined;
    const data = `${header}.${payload}`;
    const expected = createHmac("sha256", key).update(data).digest();
    let actual;
    try {
        actual = Buffer.from(signature, "base64url");
    }
    catch {
        return undefined;
    }
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
        return undefined;
    try {
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (typeof claims.sub !== "string" ||
            (claims.role !== "student" && claims.role !== "reviewer") ||
            typeof claims.exp !== "number" ||
            claims.exp <= Math.floor(Date.now() / 1000))
            return undefined;
        return claims;
    }
    catch {
        return undefined;
    }
}
