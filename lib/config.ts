/** تنظیمات سراسری — همه از متغیرهای محیطی سمت سرور خوانده می‌شود */

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`متغیر محیطی ${name} تنظیم نشده است`);
  return v;
}

export const config = {
  get botToken() {
    return req("BALE_BOT_TOKEN");
  },
  get apiBase() {
    return process.env.BALE_API_BASE || "https://tapi.bale.ai";
  },
  get webhookSecret() {
    return req("WEBHOOK_SECRET");
  },
  get adminUsername() {
    return process.env.ADMIN_USERNAME || "admin";
  },
  get adminPassword() {
    return req("ADMIN_PASSWORD");
  },
  get adminSecret() {
    return req("ADMIN_SECRET");
  },
  get payToken() {
    return process.env.BALE_PAY_TOKEN || "";
  },
  get kvUrl() {
    return req("KV_REST_API_URL");
  },
  get kvToken() {
    return req("KV_REST_API_TOKEN");
  },
  /** آدرس عمومی سایت (روی Vercel به‌طور خودکار موجود است) */
  get publicUrl() {
    const v =
      process.env.PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "");
    return v.replace(/\/+$/, "");
  },
};

/** تنظیمات قابل تغییر از پنل ادمین (مقادیر پیش‌فرض؛ در KV ذخیره می‌شود) */
export const DEFAULT_SETTINGS = {
  /** توکن لازم برای هر چت */
  tokensPerChat: 100,
  /** ضریب مصرف توکن در صورت فیلتر جنسیت/سن */
  filterMultiplier: 2,
  /** تعداد چت رایگان روزانه */
  freeDaily: 3,
  /** به ازای هر N دعوت موفق */
  inviteBonusStep: 2,
  /** N سهمیه روزانه اضافه می‌شود */
  inviteBonusQuota: 2,
  /** قیمت اکانت ماهانه (تومان) */
  monthlyPriceToman: 35000,
  /** مبلغ هر بسته توکن (تومان) */
  tokenPackPriceToman: 25000,
  /** تعداد توکن هر بسته */
  tokenPackAmount: 500,
  /** تومان به ریال (مبلغ فاکتور بله به ریال است) */
  tomanToRial: 10,
  /** نام نمایشی ربات در فاکتورها */
  botName: "ربات چت ناشناس",
};
