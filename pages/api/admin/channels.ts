/**
 * /api/admin/channels — مدیریت کانال‌های اسپانسر
 * GET — لیست | POST — افزودن {chatId, title, link} | DELETE — {chatId}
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
    return res.status(200).json({ ok: true, channels: await store.getChannels() });
  }

  if (req.method === "POST") {
    const { chatId, title, link, active } = req.body || {};
    if (!chatId || !link) {
      return res.status(400).json({ ok: false, error: "chatId و link الزامی است" });
    }
    await store.addChannel({
      chatId: String(chatId).trim(),
      title: String(title || "کانال اسپانسر").trim(),
      link: String(link).trim(),
      active: active !== false,
    });
    return res.status(200).json({ ok: true, channels: await store.getChannels() });
  }

  if (req.method === "DELETE") {
    const chatId = String(req.query.chatId || "");
    if (!chatId) return res.status(400).json({ ok: false, error: "chatId required" });
    await store.removeChannel(chatId);
    return res.status(200).json({ ok: true, channels: await store.getChannels() });
  }

  return res.status(405).json({ ok: false, error: "method not allowed" });
}
