/** GET /api/admin/stats — آمار کلی */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { kv } from "../../../lib/kv";
import { store } from "../../../lib/store";
import { K } from "../../../lib/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });

  const users = await store.allUsers();
  const dayKey = new Date(Date.now() + 3.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let activeToday = 0;
  for (const u of users) {
    const used = await kv.get<number>(K.daily(u.id, dayKey));
    if (used && used > 0) activeToday++;
  }
  const queue = await kv.hgetall(K.queue);
  const inChat = (await kv.keys("chat:*")).length / 2;
  const payments = await store.recentPayments(20);
  const totalTokens = users.reduce((s, u) => s + u.tokens, 0);
  const activeSubs = users.filter((u) => u.planUntil > Date.now()).length;

  return res.status(200).json({
    ok: true,
    stats: {
      totalUsers: users.length,
      activeToday,
      queued: Object.keys(queue).length,
      inChat,
      totalTokens,
      activeSubs,
      blocked: users.filter((u) => u.blocked).length,
    },
    payments,
  });
}
