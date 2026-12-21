/** POST /api/admin/login — ورود ادمین (رمز از env) */
import type { NextApiRequest, NextApiResponse } from "next";
import { createSession, verifyCredentials } from "../../../lib/auth";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }
  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ ok: false, error: "bad request" });
  }
  if (!verifyCredentials(username, password)) {
    // تأخیر کوچک برای کند کردن حمله bruteforce
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        res.status(401).json({ ok: false, error: "نام کاربری یا رمز اشتباه است" });
        resolve();
      }, 600),
    );
  }
  const session = createSession(username);
  return res.status(200).json({ ok: true, ...session });
}
