/**
 * /api/admin/users
 * GET  — فهرست کاربران (جستجو با ?q=)
 * POST — اکشن روی کاربر: { userId, action, value }
 *        actions: block | unblock | addTokens | addPlan(days) | resetQuota
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "../../../lib/auth";
import { store } from "../../../lib/store";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (!requireAdmin(req)) return res.status(401).json({ ok: false, error: "unauthorized" });

  if (req.method === "GET") {
    const q = String(req.query.q || "").toLowerCase();
    const users = await store.allUsers();
    const filtered = q
      ? users.filter(
          (u) =>
            String(u.id).includes(q) ||
            (u.username || "").toLowerCase().includes(q) ||
            (u.profile.name || "").toLowerCase().includes(q) ||
            u.refCode.toLowerCase().includes(q),
        )
      : users;
    filtered.sort((a, b) => b.lastSeen - a.lastSeen);
    return res.status(200).json({ ok: true, users: filtered.slice(0, 200) });
  }

  if (req.method === "POST") {
    const { userId, action, value } = req.body || {};
    const user = await store.getUser(Number(userId));
    if (!user) return res.status(404).json({ ok: false, error: "user not found" });

    switch (action) {
      case "block":
        user.blocked = true;
        break;
      case "unblock":
        user.blocked = false;
        break;
      case "addTokens":
        user.tokens += Math.max(0, Number(value) || 0);
        break;
      case "addPlan": {
        const days = Math.max(1, Number(value) || 30);
        const base = user.planUntil > Date.now() ? user.planUntil : Date.now();
        user.planUntil = base + days * 86400000;
        break;
      }
      case "resetQuota":
        await store.resetQuota(user.id);
        break;
      default:
        return res.status(400).json({ ok: false, error: "unknown action" });
    }
    await store.saveUser(user);
    return res.status(200).json({ ok: true, user });
  }

  return res.status(405).json({ ok: false, error: "method not allowed" });
}
