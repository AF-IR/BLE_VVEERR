/** وب‌هوک ربات: POST /api/webhook/<WEBHOOK_SECRET> */
import type { NextApiRequest, NextApiResponse } from "next";
import { config as appConfig } from "../../../lib/config";
import { handleUpdate } from "../../../lib/bot/handler";
import type { BaleUpdate } from "../../../lib/types";

export const config = {
  api: { bodyParser: { sizeLimit: "1mb" } },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }

  // بررسی مخفی بودن آدرس
  const secret = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  if (secret !== appConfig.webhookSecret) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  try {
    const update = req.body as BaleUpdate;
    if (update && typeof update.update_id === "number") {
      await handleUpdate(update);
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("webhook error:", e);
    // به بله پاسخ 200 بده تا retry بی‌پایان رخ ندهد
    return res.status(200).json({ ok: true, handled: false });
  }
}
