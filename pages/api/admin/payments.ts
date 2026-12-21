/** GET /api/admin/payments — پرداخت‌های اخیر */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });
  const limit = Math.min(200, Number(req.query.limit) || 50);
  return res.status(200).json({ ok: true, payments: await store.recentPayments(limit) });
}
