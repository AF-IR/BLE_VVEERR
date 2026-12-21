/**
 * کلاینت Upstash Redis از طریق REST API (بدون وابستگی خارجی).
 * روی Vercel Serverless عالی کار می‌کند.
 */
import { config } from "./config";

type Args = (string | number)[];

async function cmd<T = unknown>(...args: Args): Promise<T> {
  const res = await fetch(config.kvUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.kvToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`KV HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  if (data.error) throw new Error(`KV error: ${data.error}`);
  return data.result as T;
}

export const kv = {
  get<T = unknown>(key: string): Promise<T | null> {
    return cmd<T>("GET", key);
  },
  set(key: string, value: unknown, ttlSeconds?: number): Promise<"OK"> {
    if (ttlSeconds) return cmd("SET", key, JSON.stringify(value), "EX", ttlSeconds);
    return cmd("SET", key, JSON.stringify(value));
  },
  del(...keys: string[]): Promise<number> {
    return cmd("DEL", ...keys);
  },
  /** مقادیر JSON ذخیره‌شده با SET را مستقیم می‌گیرد */
  getJson<T>(key: string): Promise<T | null> {
    return cmd<string>("GET", key).then((raw) =>
      raw ? (JSON.parse(raw) as T) : null,
    );
  },
  hset(key: string, field: string, value: unknown): Promise<number> {
    return cmd("HSET", key, field, JSON.stringify(value));
  },
  hget<T>(key: string, field: string): Promise<T | null> {
    return cmd<string | null>("HGET", key, field).then((raw) =>
      raw ? (JSON.parse(raw) as T) : null,
    );
  },
  hdel(key: string, field: string): Promise<number> {
    return cmd("HDEL", key, field);
  },
  hgetall<T>(key: string): Promise<Record<string, T>> {
    return cmd<Record<string, string>>("HGETALL", key).then((raw) => {
      const out: Record<string, T> = {};
      if (!raw) return out;
      for (const [f, v] of Object.entries(raw)) {
        try {
          out[f] = JSON.parse(v) as T;
        } catch {
          out[f] = v as unknown as T;
        }
      }
      return out;
    });
  },
  incr(key: string, ttlSeconds?: number): Promise<number> {
    if (ttlSeconds) return cmd("INCR", key, "EX", ttlSeconds).then((r) => Number(r));
    return cmd("INCR", key).then((r) => Number(r));
  },
  /** اسکن کلیدها با الگو (برای دیتابیس کوچک و متوسط مناسب است) */
  keys(pattern: string): Promise<string[]> {
    return cmd<string[]>("KEYS", pattern).then((r) => r || []);
  },
  ping(): Promise<string> {
    return cmd("PING");
  },
};
