/**
 * /api/admin/settings — تنظیمات ربات
 * GET — خواندن | PUT — ذخیره
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";
import type { AppSettings } from "../../../lib/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });

  if (req.method === "GET") {
    return res.status(200).json({ ok: true, settings: await store.getSettings() });
  }

  if (req.method === "PUT") {
    const current = await store.getSettings();
    const incoming = req.body || {};
    const next: AppSettings = { ...current };
    for (const key of Object.keys(current) as (keyof AppSettings)[]) {
      const v = incoming[key];
      if (v === undefined || v === null) continue;
      if (typeof current[key] === "number") {
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0) (next[key] as number) = n;
      } else {
        (next[key] as string) = String(v);
      }
    }
    await store.saveSettings(next);
    return res.status(200).json({ ok: true, settings: next });
  }

  return res.status(405).json({ ok: false, error: "method not allowed" });
}
