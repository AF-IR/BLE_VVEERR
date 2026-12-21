/**
 * احراز هویت پنل ادمین.
 * رمز/نام کاربری ادمین و کلید امضا فقط از متغیرهای سمت سرور خوانده می‌شود.
 * نشست: HMAC(username:expiry, ADMIN_SECRET) با اعتبار ۲۴ ساعت
 */
import crypto from "crypto";
import { config } from "./config";

const TTL_MS = 24 * 60 * 60 * 1000;

function sign(data: string): string {
  return crypto
    .createHmac("sha256", config.adminSecret)
    .update(data)
    .digest("hex");
}

export function verifyCredentials(username: string, password: string): boolean {
  const a = Buffer.from(username);
  const b = Buffer.from(config.adminUsername);
  const c = Buffer.from(password);
  const d = Buffer.from(config.adminPassword);
  const userOk =
    a.length === b.length && crypto.timingSafeEqual(a, b);
  const passOk =
    c.length === d.length && crypto.timingSafeEqual(c, d);
  return userOk && passOk;
}

export function createSession(username: string): { token: string; expiresIn: number } {
  const expiry = Date.now() + TTL_MS;
  const payload = `${username}:${expiry}`;
  return {
    token: `${payload}:${sign(payload)}`,
    expiresIn: TTL_MS,
  };
}

export function verifySession(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(":");
  if (parts.length !== 3) return false;
  const [username, expiry, sig] = parts;
  const expected = sign(`${username}:${expiry}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Number(expiry) > Date.now();
}

/** از داخل API route ها استفاده کنید؛ در صورت عدم مجوز پاسخ 401 برمی‌گرداند */
export function requireAdmin(req: { headers: Record<string, string | string[] | undefined> }): boolean {
  const auth = req.headers["authorization"] || req.headers["x-admin-token"];
  const token = Array.isArray(auth) ? auth[0] : auth;
  return verifySession(token?.replace(/^Bearer\s+/i, ""));
}
