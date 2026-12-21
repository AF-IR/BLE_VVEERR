/** تنظیم وب‌هوک: GET /api/setwebhook?secret=<WEBHOOK_SECRET> */
import type { NextApiRequest, NextApiResponse } from "next";
import { config } from "../../lib/config";
import { bale } from "../../lib/bale";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const secret = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  if (secret !== config.webhookSecret) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  const domain = config.publicUrl;
  if (!domain) {
    return res.status(400).json({
      ok: false,
      error:
        "آدرس عمومی پیدا نشد. بعد از دیپلوی متغیر PUBLIC_APP_URL را تنظیم کنید یا از VERCEL_URL استفاده کنید.",
    });
  }

  const url = `${domain}/api/webhook/${config.webhookSecret}`;
  try {
    const result = await bale.setWebhook(url);
    const info = await bale.getWebhookInfo();
    return res.status(200).json({ ok: true, url, result, info });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
}
