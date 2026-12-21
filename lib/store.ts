/**
 * لایه ذخیره‌سازی روی Upstash Redis — کاربران، تنظیمات، کانال‌ها، پرداخت‌ها
 */
import { kv } from "./kv";
import { DEFAULT_SETTINGS } from "./config";
import { K, type AppSettings, type BotUser, type PaymentLog, type SponsorChannel } from "./types";

function today(): string {
  // تاریخ میلادی به وقت تهران
  return new Date(Date.now() + 3.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function randomCode(len = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export const store = {
  // ---------- کاربر ----------
  async getUser(id: number): Promise<BotUser | null> {
    return kv.getJson<BotUser>(K.user(id));
  },

  async saveUser(user: BotUser): Promise<void> {
    user.lastSeen = Date.now();
    await kv.set(K.user(user.id), user);
  },

  async ensureUser(
    id: number,
    username?: string,
    refCodeFromLink?: string,
  ): Promise<BotUser> {
    let user = await store.getUser(id);
    if (!user) {
      let refCode = randomCode();
      // تضمین یکتا بودن کد دعوت
      while (await kv.get(K.ref(refCode))) refCode = randomCode();
      user = {
        id,
        username,
        state: "none",
        profile: {},
        prefs: {},
        tokens: 0,
        invites: 0,
        refCode,
        referredBy: undefined,
        planUntil: 0,
        lastSeen: Date.now(),
        blocked: false,
      };
      await kv.set(K.user(id), user);
      await kv.set(K.ref(refCode), id);
      // ثبت معرف: هر ۲ دعوت موفق، ۲ سهمیه روزانه اضافه (پایدار)
      if (refCodeFromLink) {
        const referrerId = await kv.get<number>(K.ref(refCodeFromLink));
        if (referrerId && referrerId !== id) {
          const referrer = await store.getUser(referrerId);
          if (referrer) {
            referrer.invites += 1;
            referrer.tokens += 0;
            await store.saveUser(referrer);
          }
          user.referredBy = refCodeFromLink;
          await store.saveUser(user);
        }
      }
    }
    return user;
  },

  async allUserIds(): Promise<number[]> {
    const keys = await kv.keys("user:*");
    return keys.map((k) => Number(k.split(":")[1])).filter((n) => !Number.isNaN(n));
  },

  async allUsers(): Promise<BotUser[]> {
    const ids = await store.allUserIds();
    const users = await Promise.all(ids.map((id) => store.getUser(id)));
    return users.filter((u): u is BotUser => !!u);
  },

  // ---------- تنظیمات ----------
  async getSettings(): Promise<AppSettings> {
    const saved = await kv.getJson<Partial<AppSettings>>(K.settings);
    return { ...DEFAULT_SETTINGS, ...(saved || {}) };
  },

  async saveSettings(s: AppSettings): Promise<void> {
    await kv.set(K.settings, s);
  },

  // ---------- کانال‌های اسپانسر ----------
  async getChannels(): Promise<SponsorChannel[]> {
    return (await kv.getJson<SponsorChannel[]>(K.channels)) || [];
  },

  async saveChannels(list: SponsorChannel[]): Promise<void> {
    await kv.set(K.channels, list);
  },

  async addChannel(ch: SponsorChannel): Promise<void> {
    const list = await store.getChannels();
    const i = list.findIndex((c) => c.chatId === ch.chatId);
    if (i >= 0) list[i] = ch;
    else list.push(ch);
    await store.saveChannels(list);
  },

  async removeChannel(chatId: string): Promise<void> {
    const list = await store.getChannels();
    await store.saveChannels(list.filter((c) => c.chatId !== chatId));
  },

  /** آیا کاربر در همه کانال‌های فعال عضو است؟ */
  async hasJoinedChannels(userId: number): Promise<{ ok: boolean; missing: SponsorChannel[] }> {
    const { bale } = await import("./bale");
    const channels = (await store.getChannels()).filter((c) => c.active);
    const missing: SponsorChannel[] = [];
    for (const ch of channels) {
      try {
        const res = await bale.getChatMember(ch.chatId, userId);
        if (!["creator", "administrator", "member"].includes(res.status)) {
          missing.push(ch);
        }
      } catch {
        // اگر ربات به کانال دسترسی ندارد، کاربر را بلاک نکن
        continue;
      }
    }
    return { ok: missing.length === 0, missing };
  },

  // ---------- سهمیه روزانه ----------
  async quotaInfo(user: BotUser, settings: AppSettings) {
    const used = (await kv.get<number>(K.daily(user.id, today()))) || 0;
    const inviteBonus =
      Math.floor(user.invites / settings.inviteBonusStep) *
      settings.inviteBonusQuota;
    const planActive = user.planUntil > Date.now();
    const limit = settings.freeDaily + inviteBonus;
    return { used, limit, inviteBonus, planActive, remaining: planActive ? Infinity : Math.max(0, limit - used) };
  },

  async consumeQuota(userId: number): Promise<number> {
    return kv.incr(K.daily(userId, today()), 60 * 60 * 48);
  },

  async resetQuota(userId: number): Promise<void> {
    await kv.del(K.daily(userId, today()));
  },

  // ---------- چت فعال ----------
  async getPartner(userId: number): Promise<number | null> {
    return kv.get<number>(K.chat(userId));
  },

  async startChat(a: number, b: number): Promise<void> {
    await kv.set(K.chat(a), b);
    await kv.set(K.chat(b), a);
  },

  async endChat(a: number): Promise<number | null> {
    const partner = await kv.get<number>(K.chat(a));
    if (partner) await kv.del(K.chat(a), K.chat(partner));
    return partner ?? null;
  },

  // ---------- پرداخت ----------
  async logPayment(p: PaymentLog): Promise<void> {
    await kv.set(`${K.payments}:${p.id}`, p);
  },

  async recentPayments(limit = 50): Promise<PaymentLog[]> {
    const keys = await kv.keys(`${K.payments}:*`);
    const logs = await Promise.all(keys.map((k) => kv.getJson<PaymentLog>(k)));
    return (logs.filter((l): l is PaymentLog => !!l))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  },
};
