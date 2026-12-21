/**
 * /api/admin/broadcast — پیام همگانی
 * POST { text } — به همه کاربران غیرمسدود (تا ۵۰۰ نفر در هر فراخوان)
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";
import { bale } from "../../../lib/bale";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }

  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ ok: false, error: "متن الزامی است" });

  const users = (await store.allUsers()).filter((u) => !u.blocked).slice(0, 500);
  let sent = 0;
  let failed = 0;
  // ارسال دسته‌ای با کنترل خطا
  for (const u of users) {
    try {
      await bale.sendMessage(u.id, text);
      sent++;
    } catch {
      failed++;
    }
  }
  return res.status(200).json({ ok: true, sent, failed, total: users.length });
}
