/** منطق مچینگ و شروع گفتگو */
import { kv } from "../kv";
import { bale } from "../bale";
import { K, type AppSettings, type BotUser } from "../types";
import { texts, genderLabel } from "./texts";
import { mainKeyboard } from "./keyboards";
import { store } from "../store";

interface QueueEntry {
  ts: number;
  gender?: "male" | "female";
  age?: number;
}

/** آیا prefs کاربر a با پروفایل کاربر b سازگار است؟ */
function compatible(viewer: BotUser, other: BotUser): boolean {
  const g = viewer.prefs.gender;
  if (g && other.profile.gender && other.profile.gender !== g) return false;
  const min = viewer.prefs.ageMin ?? null;
  const max = viewer.prefs.ageMax ?? null;
  const age = other.profile.age;
  if (age != null) {
    if (min != null && age < min) return false;
    if (max != null && age > max) return false;
  }
  return true;
}

export function profileComplete(user: BotUser): boolean {
  return !!(user.profile.name && user.profile.age && user.profile.gender);
}

/** هزینه توکن این کاربر برای شروع یک گفتگو */
export function chatCost(user: BotUser, settings: AppSettings): number {
  const filtered =
    !!user.prefs.gender || user.prefs.ageMin != null || user.prefs.ageMax != null;
  return filtered
    ? settings.tokensPerChat * settings.filterMultiplier
    : settings.tokensPerChat;
}

export interface ChargeResult {
  ok: boolean;
  mode: "free" | "tokens" | "plan" | "denied";
  cost: number;
}

/** بررسی و کسر سهمیه/توکن برای یک گفتگوی جدید */
export async function chargeForChat(user: BotUser, settings: AppSettings): Promise<ChargeResult> {
  const q = await store.quotaInfo(user, settings);
  const cost = chatCost(user, settings);
  if (q.planActive) return { ok: true, mode: "plan", cost: 0 };
  if (q.remaining > 0) {
    await store.consumeQuota(user.id);
    return { ok: true, mode: "free", cost: 0 };
  }
  if (user.tokens >= cost) {
    user.tokens -= cost;
    await store.saveUser(user);
    return { ok: true, mode: "tokens", cost };
  }
  return { ok: false, mode: "denied", cost };
}

/** تلاش برای مچ کردن؛ اگر همتا نبود در صف می‌ماند */
export async function tryMatch(user: BotUser, settings: AppSettings): Promise<void> {
  const queue = await kv.hgetall<QueueEntry>(K.queue);
  // خودش در صف نباشد
  await kv.hdel(K.queue, String(user.id));

  // داوطلبان قدیمی‌تر اول
  const candidates = Object.entries(queue)
    .map(([id, e]) => ({ id: Number(id), ...e }))
    .filter((c) => c.id !== user.id)
    .sort((a, b) => a.ts - b.ts);

  for (const c of candidates) {
    if (c.id === user.id) continue;
    const partner = await store.getUser(c.id);
    if (!partner) {
      await kv.hdel(K.queue, String(c.id));
      continue;
    }
    // همتا نباید در گفتگوی فعال باشد
    if (await kv.get(K.chat(partner.id))) {
      await kv.hdel(K.queue, String(c.id));
      continue;
    }
    if (!compatible(user, partner) || !compatible(partner, user)) continue;

    // مچ شد
    await kv.hdel(K.queue, String(c.id));
    await store.startChat(user.id, partner.id);
    const filterNote = texts.filterActive(
      genderLabel(user.prefs.gender),
      `${user.prefs.ageMin ?? "—"} تا ${user.prefs.ageMax ?? "—"}`,
    );
    const matchedForUser =
      user.prefs.gender || user.prefs.ageMin != null || user.prefs.ageMax != null
        ? `${texts.matched}\n\n${filterNote}`
        : texts.matched;
    await bale.sendMessage(user.id, matchedForUser, { reply_markup: mainKeyboard(true) });
    await bale.sendMessage(partner.id, texts.matched, { reply_markup: mainKeyboard(true) });
    return;
  }

  // همتا نبود → صف
  await kv.hset(K.queue, String(user.id), {
    ts: Date.now(),
    gender: user.profile.gender,
    age: user.profile.age,
  });
  await bale.sendMessage(user.id, texts.queued, { reply_markup: mainKeyboard(false) });
}

/** خروج از صف انتظار */
export async function leaveQueue(userId: number): Promise<void> {
  await kv.hdel(K.queue, String(userId));
}
