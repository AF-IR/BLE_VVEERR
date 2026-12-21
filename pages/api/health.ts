/** GET /api/health — بررسی سلامت سرویس و اتصال دیتابیس */
import type { NextApiRequest, NextApiResponse } from "next";
import { kv } from "../../lib/kv";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  try {
    await kv.ping();
    return res.status(200).json({ ok: true, kv: "connected" });
  } catch (e) {
    return res.status(200).json({ ok: false, kv: "error", error: String(e) });
  }
}
