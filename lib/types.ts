/** انواع داده مشترک — فرمت پیام‌های بله هماهنگ با Telegram Bot API است */

export interface BaleUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface BaleChat {
  id: number;
  type?: string;
}

export interface BaleMessage {
  message_id: number;
  from?: BaleUser;
  chat: BaleChat;
  date: number;
  text?: string;
  successful_payment?: SuccessfulPayment;
}

export interface SuccessfulPayment {
  currency: string;
  total_amount: number;
  invoice_payload: string;
  provider_payment_charge_id?: string;
}

export interface BaleCallbackQuery {
  id: string;
  from: BaleUser;
  data?: string;
}

export interface PreCheckoutQuery {
  id: string;
  from: BaleUser;
  currency: string;
  total_amount: number;
  invoice_payload: string;
}

export interface BaleUpdate {
  update_id: number;
  message?: BaleMessage;
  callback_query?: BaleCallbackQuery;
  pre_checkout_query?: PreCheckoutQuery;
}

export type UserState =
  | "none"
  | "profile:name"
  | "profile:age"
  | "profile:gender"
  | "prefs:gender"
  | "prefs:ageMin"
  | "prefs:ageMax";

export interface UserProfile {
  name?: string;
  age?: number;
  gender?: "male" | "female";
  city?: string;
}

export interface UserPrefs {
  /** null = بدون فیلتر */
  gender?: "male" | "female" | null;
  ageMin?: number | null;
  ageMax?: number | null;
}

export interface BotUser {
  id: number;
  username?: string;
  state: UserState;
  profile: UserProfile;
  prefs: UserPrefs;
  /** موجودی توکن */
  tokens: number;
  /** تعداد دعوت‌های موفق */
  invites: number;
  /** کد دعوت اختصاصی */
  refCode: string;
  /** کد دعوت معرف (اگر با لینک وارد شده) */
  referredBy?: string;
  /** انقضای اکانت ماهانه (epoch ms) — 0 یعنی ندارد */
  planUntil: number;
  /** تاریخ آخرین فعالیت (epoch ms) */
  lastSeen: number;
  /** مسدود شده توسط ادمین */
  blocked: boolean;
  /** زبان/فیلد کمکی برای حالت‌های ورودی */
  pendingPrefGender?: "male" | "female" | null;
}

export interface SponsorChannel {
  /** شناسه عددی یا @نام کاربری کانال */
  chatId: string;
  title: string;
  link: string;
  active: boolean;
}

export interface AppSettings {
  tokensPerChat: number;
  filterMultiplier: number;
  freeDaily: number;
  inviteBonusStep: number;
  inviteBonusQuota: number;
  monthlyPriceToman: number;
  tokenPackPriceToman: number;
  tokenPackAmount: number;
  tomanToRial: number;
  botName: string;
}

export interface PaymentLog {
  id: string;
  userId: number;
  type: "subscription" | "tokens" | "manual";
  amountRial: number;
  amountToman: number;
  payload: string;
  createdAt: number;
  note?: string;
}

/** کلیدهای KV */
export const K = {
  user: (id: number | string) => `user:${id}`,
  ref: (code: string) => `ref:${code}`,
  daily: (id: number | string, date: string) => `daily:${id}:${date}`,
  queue: "queue",
  chat: (id: number | string) => `chat:${id}`,
  channels: "channels",
  settings: "settings",
  payments: "payments",
};
