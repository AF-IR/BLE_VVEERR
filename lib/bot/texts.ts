/** متن‌های فارسی ربات */
import type { AppSettings } from "../types";

export const texts = {
  welcome(profileComplete: boolean) {
    return [
      "👋 <b>به ربات چت ناشناس خوش آمدید!</b>",
      "",
      "در این ربات می‌توانید به‌صورت کاملاً ناشناس با افراد جدید گفتگو کنید.",
      "",
      "🔹 هر گفتگو نیاز به توکن یا سهمیه روزانه دارد",
      "🔹 روزانه <b>۳ گفتگوی رایگان</b> دارید",
      "🔹 با دعوت دوستان، سهمیه روزانه‌تان افزایش می‌یابد",
      "",
      profileComplete
        ? "برای شروع گفتگو، دکمه «🔍 گفتگوی جدید» را بزنید."
        : "ابتدا باید پروفایل خود را کامل کنید.",
    ].join("\n");
  },

  askName: "لطفاً <b>نام نمایشی</b> خود را وارد کنید (نام مستعار، نه نام واقعی):\n\n/Cancel برای انصراف",
  askAge: "لطفاً <b>سن</b> خود را وارد کنید (عدد بین ۱۰ تا ۹۰):",
  askGender: "جنسیت خود را انتخاب کنید:",
  invalidAge: "❌ لطفاً یک عدد بین ۱۰ تا ۹۰ وارد کنید:",
  profileComplete: "✅ پروفایل شما کامل شد!",
  cancelled: "انصراف داده شد.",

  mustJoinChannels: "🔔 برای استفاده از ربات ابتدا باید در کانال‌های زیر عضو شوید:",
  checkJoinBtn: "✅ بررسی عضویت",
  joinedOk: "✅ عضویت شما تأیید شد!",

  profile(p: { name?: string; age?: number; gender?: string; city?: string }) {
    const g = p.gender === "male" ? "مرد" : p.gender === "female" ? "زن" : "—";
    return [
      "👤 <b>پروفایل شما</b>",
      `▪️ نام نمایشی: ${p.name || "—"}`,
      `▪️ سن: ${p.age ?? "—"}`,
      `▪️ جنسیت: ${g}`,
      `▪️ شهر: ${p.city || "—"}`,
    ].join("\n");
  },

  status(args: {
    tokens: number;
    used: number;
    limit: string;
    invites: number;
    planUntil: string;
    inviteBonus: number;
  }) {
    return [
      "📊 <b>وضعیت شما</b>",
      `💰 توکن: ${args.tokens}`,
      `📅 مصرف امروز: ${args.used} از ${args.limit}`,
      `🎁 سهمیه هدیه دعوت: ${args.inviteBonus}`,
      `👥 دعوت‌های موفق: ${args.invites}`,
      `💳 اکانت ماهانه: ${args.planUntil}`,
    ].join("\n");
  },

  queued: "🔍 در صف جستجوی گفتگو قرار گرفتید...\n\n/end برای لغو",
  queuedLeft: "❌ جستجوی شما لغو شد.",
  noPartner: "⏳ فعلاً همتای مناسبی پیدا نشد. دوباره /next را امتحان کنید.",
  matched: "🎉 <b>وصل شدید!</b>\n\nیک ناشناس پیدا شد. با احترام گفتگو کنید 🌸\n\n/end برای پایان گفتگو",
  partnerLeft: "❌ طرف مقابل گفتگو را ترک کرد.\n\n/next برای گفتگوی جدید",
  chatEnded: "👋 گفتگو پایان یافت.\n\n/next برای گفتگوی جدید",
  notInChat: "در گفتگوی فعالی نیستید.",
  noSelfChat: "😅 خودتان پیدا شدید! کمی صبر کنید و دوباره /next بزنید.",

  quotaExhausted(args: { tokens: number; needed: number; monthly: number }) {
    return [
      "🔒 <b>سهمیه رایگان امروز شما تمام شد!</b>",
      "",
      `برای گفتگوی بیشتر می‌توانید:`,
      `💰 از توکن استفاده کنید (الان ${args.tokens} توکن دارید؛ هر گفتگو ${args.needed} توکن)`,
      `👥 دوستانتان را دعوت کنید (هر ۲ دعوت = ۲ سهمیه روزانه)`,
      `💳 اکانت ماهانه ${args.monthly} تومانی بخرید (گفتگوی نامحدود)`,
    ].join("\n");
  },
  notEnoughTokens: (needed: number, have: number) =>
    `❌ توکن کافی ندارید (نیاز: ${needed} | موجود: ${have}). از منوی خرید توکن استفاده کنید.`,
  chatStartedFree: "✅ گفتگوی رایگان (سهمیه روزانه) شروع شد.",
  chatStartedTokens: (n: number) => `✅ ${n} توکن برای این گفتگو کسر شد.`,
  filterActive: (gender: string, range: string) =>
    `🎯 فیلتر فعال: جنسیت ${gender} | سن ${range}`,

  inviteInfo(args: { link: string; invites: number; bonus: number; step: number; quota: number }) {
    return [
      "👥 <b>دعوت دوستان</b>",
      "",
      "لینک اختصاصی شما:",
      args.link,
      "",
      `📈 دعوت‌های موفق: ${args.invites}`,
      `🎁 سهمیه روزانه اضافه: ${args.bonus}`,
      `ℹ️ هر ${args.step} دعوت موفق = ${args.quota} سهمیه روزانه بیشتر`,
    ].join("\n");
  },

  buyMenu: "🛒 <b>فروشگاه</b>\n\nمورد مورد نظر را انتخاب کنید:",
  buyManual: "💳 پرداخت آنلاین فعلاً غیرفعال است. برای خرید با پشتیبانی در تماس باشید یا رسید را برای ادمین ارسال کنید.",
  invoiceSent: "🧾 فاکتور پرداخت ارسال شد. لطفاً پرداخت را تکمیل کنید.",
  paymentSuccess(args: { what: string }) {
    return `✅ <b>پرداخت موفق بود!</b>\n\n${args.what}\n\nممنون از حمایتتان 🙏`;
  },
  subActivated: (until: string) => `💳 اکانت ماهانه شما فعال شد تا <b>${until}</b>\nاز گفتگوی نامحدود لذت ببرید!`,
  tokensAdded: (n: number) => `💰 ${n} توکن به موجودی شما اضافه شد.`,

  prefsAskGender: "🎯 فیلتر جنسیت مخاطب را انتخاب کنید («بدون فیلتر» هم موجود است).\n⚠️ با فیلتر فعال، مصرف توکن گفتگوها ۲ برابر می‌شود.",
  prefsAskAgeMin: "حداقل سن مخاطب را وارد کنید (عدد) یا «بدون فیلتر» بنویسید:",
  prefsAskAgeMax: "حداکثر سن مخاطب را وارد کنید (عدد):",
  invalidNumber: "❌ عدد نامعتبر است. دوباره تلاش کنید:",
  prefsSaved: "✅ فیلترها ذخیره شدند.",
  prefsCleared: "✅ فیلترها حذف شدند.",
  blocked: "⛔ دسترسی شما مسدود شده است.",
  unknown: "دستور نامعتبر است. /help را امتحان کنید.",
  onlyTextInChat: "⚠️ فعلاً فقط پیام متنی پشتیبانی می‌شود.",

  help: [
    "📖 <b>راهنما</b>",
    "",
    "/start - شروع / منوی اصلی",
    "/next - گفتگوی ناشناس جدید",
    "/end - پایان گفتگوی فعلی",
    "/profile - مشاهده پروفایل",
    "/prefs - تنظیم فیلتر مخاطب (جنسیت/سن)",
    "/tokens - موجودی توکن و سهمیه",
    "/invite - لینک دعوت دوستان",
    "/buy - خرید توکن و اکانت ماهانه",
    "/help - راهنما",
  ].join("\n"),
};

export function genderLabel(g?: "male" | "female" | null): string {
  return g === "male" ? "مرد" : g === "female" ? "زن" : "هر دو";
}

export function statusLimit(settings: AppSettings, inviteBonus: number, planActive: boolean): string {
  return planActive ? "نامحدود (اکانت ماهانه)" : String(settings.freeDaily + inviteBonus);
}
