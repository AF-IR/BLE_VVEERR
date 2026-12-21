/** کیبوردهای ربات */
import type { InlineButton, ReplyMarkup } from "../bale";

export function mainKeyboard(inChat: boolean): ReplyMarkup {
  const rows: { text: string }[][] = inChat
    ? [[{ text: "⛔ پایان گفتگو" }], [{ text: "🔍 گفتگوی جدید" }]]
    : [[{ text: "🔍 گفتگوی جدید" }], [{ text: "👤 پروفایل" }, { text: "🎯 فیلتر مخاطب" }], [{ text: "💰 موجودی" }, { text: "🛒 خرید" }, { text: "👥 دعوت" }]];
  return { keyboard: rows, resize_keyboard: true };
}

export const genderButtons: ReplyMarkup = {
  inline_keyboard: [
    [
      { text: "👨 مرد", callback_data: "gender:male" },
      { text: "👩 زن", callback_data: "gender:female" },
    ],
  ],
};

export const prefGenderButtons: ReplyMarkup = {
  inline_keyboard: [
    [
      { text: "👨 مرد", callback_data: "prefgender:male" },
      { text: "👩 زن", callback_data: "prefgender:female" },
      { text: "🌐 هر دو", callback_data: "prefgender:null" },
    ],
    [{ text: "❌ حذف همه فیلترها", callback_data: "prefgender:clear" }],
  ],
};

export function joinButtons(missing: { link: string; title: string }[]): ReplyMarkup {
  const rows: InlineButton[][] = missing.map((m) => [
    { text: `📢 عضویت در ${m.title}`, url: m.link },
  ]);
  rows.push([{ text: "✅ بررسی عضویت", callback_data: "checkjoin" }]);
  return { inline_keyboard: rows };
}

export function quotaButtons(): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: "🛒 خرید اکانت ماهانه", callback_data: "buy:sub" }],
      [{ text: "💰 خرید توکن", callback_data: "buy:tokens" }],
      [{ text: "👥 دعوت دوستان", callback_data: "showinvite" }],
    ],
  };
}

export function buyButtons(hasPay: boolean): ReplyMarkup {
  if (!hasPay) {
    return {
      inline_keyboard: [[{ text: "👥 دعوت دوستان (سهمیه رایگان)", callback_data: "showinvite" }]],
    };
  }
  return {
    inline_keyboard: [
      [{ text: "💳 اکانت ماهانه — گفتگوی نامحدود", callback_data: "buy:sub" }],
      [{ text: "💰 خرید بسته توکن", callback_data: "buy:tokens" }],
    ],
  };
}

export function buyTokenConfirm(price: number, amount: number): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: `✅ پرداخت ${price.toLocaleString("fa-IR")} تومان (${amount} توکن)`, callback_data: "pay:tokens" }],
    ],
  };
}

export function buySubConfirm(price: number): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: `✅ پرداخت ${price.toLocaleString("fa-IR")} تومان (۱ ماه)`, callback_data: "pay:sub" }],
    ],
  };
}
