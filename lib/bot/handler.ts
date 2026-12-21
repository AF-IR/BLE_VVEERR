/** روتر اصلی ربات — تمام آپدیت‌های بله اینجا پردازش می‌شوند */
import { bale, normalize } from "../bale";
import type { ReplyMarkup } from "../bale";
import { store } from "../store";
import { K, type BaleUpdate, type BotUser } from "../types";
import { texts, genderLabel, statusLimit } from "./texts";
import {
  genderButtons,
  joinButtons,
  mainKeyboard,
  prefGenderButtons,
  quotaButtons,
} from "./keyboards";
import {
  chatCost,
  chargeForChat,
  leaveQueue,
  profileComplete,
  tryMatch,
} from "./matching";
import {
  confirmPurchase,
  handlePreCheckout,
  handleSuccessfulPayment,
  sendInvoiceFor,
  showBuyMenu,
} from "./pay";

/** لینک پایه دپ‌لینک بله (می‌توانید با BOT_LINK_BASE تغییر دهید) */
const BOT_LINK_BASE = process.env.BOT_LINK_BASE || "https://ble.ir";
let botUsername: string | null = null;

async function getBotUsername(): Promise<string> {
  if (!botUsername) {
    const me = await bale.getMe();
    botUsername = me.username || "";
  }
  return botUsername;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function faDate(ms: number): string {
  return new Date(ms).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

async function send(chatId: number, text: string, markup?: ReplyMarkup) {
  try {
    await bale.sendMessage(chatId, text, markup ? { reply_markup: markup } : undefined);
  } catch (e) {
    console.error("sendMessage failed", chatId, e);
  }
}

// ------------------------------------------------------------------ flows

async function ensureJoined(user: BotUser): Promise<boolean> {
  const { ok, missing } = await store.hasJoinedChannels(user.id);
  if (ok) return true;
  await send(
    user.id,
    texts.mustJoinChannels,
    joinButtons(missing.map((m) => ({ link: m.link, title: m.title }))),
  );
  return false;
}

async function startProfileFlow(user: BotUser): Promise<void> {
  user.state = "profile:name";
  await store.saveUser(user);
  await send(user.id, texts.askName);
}

async function flowNext(user: BotUser): Promise<void> {
  if (!(await ensureJoined(user))) return;
  if (!profileComplete(user)) {
    await startProfileFlow(user);
    return;
  }
  const partner = await store.getPartner(user.id);
  if (partner) {
    await send(user.id, texts.matched, mainKeyboard(true));
    return;
  }
  const settings = await store.getSettings();
  const charge = await chargeForChat(user, settings);
  if (!charge.ok) {
    const q = await store.quotaInfo(user, settings);
    await send(
      user.id,
      texts.quotaExhausted({
        tokens: user.tokens,
        needed: charge.cost,
        monthly: settings.monthlyPriceToman,
      }),
      quotaButtons(),
    );
    void q;
    return;
  }
  if (charge.mode === "free") await send(user.id, texts.chatStartedFree);
  if (charge.mode === "tokens")
    await send(user.id, texts.chatStartedTokens(charge.cost));
  await tryMatch(user, settings);
}

async function flowEnd(user: BotUser): Promise<void> {
  // در صف انتظار است؟
  const inQueue = await kvHgetQueue(user.id);
  if (inQueue) {
    await leaveQueue(user.id);
    await send(user.id, texts.queuedLeft, mainKeyboard(false));
    return;
  }
  const partner = await store.endChat(user.id);
  if (!partner) {
    await send(user.id, texts.notInChat, mainKeyboard(false));
    return;
  }
  await send(user.id, texts.chatEnded, mainKeyboard(false));
  await send(partner, texts.partnerLeft, mainKeyboard(false));
}

// کوچک: دسترسی مستقیم به صف
async function kvHgetQueue(userId: number): Promise<boolean> {
  const { kv } = await import("../kv");
  return !!(await kv.hget(K.queue, String(userId)));
}

// ------------------------------------------------------------ commands

async function cmdStart(user: BotUser, chatId: number, refArg?: string, username?: string) {
  const settings = await store.getSettings();
  if (!profileComplete(user)) {
    await send(chatId, texts.welcome(false), undefined);
    await startProfileFlow(user);
    return;
  }
  user.state = "none";
  await store.saveUser(user);
  await send(chatId, texts.welcome(true), mainKeyboard(false));
  void settings;
}

async function cmdProfile(user: BotUser, chatId: number) {
  const p = user.profile;
  const lines = [texts.profile(p)];
  lines.push("");
  lines.push(`🔑 کد دعوت شما: <code>${user.refCode}</code>`);
  await send(chatId, lines.join("\n"), mainKeyboard(false));
}

async function cmdPrefs(user: BotUser, chatId: number) {
  user.state = "prefs:gender";
  user.pendingPrefGender = null;
  await store.saveUser(user);
  await send(chatId, texts.prefsAskGender, prefGenderButtons);
}

async function cmdTokens(user: BotUser, chatId: number) {
  const settings = await store.getSettings();
  const q = await store.quotaInfo(user, settings);
  await send(
    chatId,
    texts.status({
      tokens: user.tokens,
      used: q.used,
      limit: statusLimit(settings, q.inviteBonus, q.planActive),
      invites: user.invites,
      planUntil: q.planActive ? `تا ${faDate(user.planUntil)}` : "ندارد",
      inviteBonus: q.inviteBonus,
    }),
    mainKeyboard(false),
  );
}

async function cmdInvite(user: BotUser, chatId: number) {
  const settings = await store.getSettings();
  const username = await getBotUsername();
  const link = `${BOT_LINK_BASE}/${username}?start=${user.refCode}`;
  const q = await store.quotaInfo(user, settings);
  await send(
    chatId,
    texts.inviteInfo({
      link,
      invites: user.invites,
      bonus: q.inviteBonus,
      step: settings.inviteBonusStep,
      quota: settings.inviteBonusQuota,
    }),
    mainKeyboard(false),
  );
}

async function cmdBuy(user: BotUser, chatId: number) {
  await showBuyMenu(user);
}

// ---------------------------------------------------------- callbacks

async function handleCallback(user: BotUser, chatId: number, data: string, cbId: string) {
  const ack = (t?: string, alert = false) =>
    bale.answerCallbackQuery(cbId, t, alert).catch(() => undefined);

  if (data.startsWith("gender:")) {
    const g = data.split(":")[1] === "male" ? "male" : "female";
    user.profile.gender = g;
    user.state = "none";
    await store.saveUser(user);
    await ack("✅");
    await send(chatId, texts.profileComplete + "\n\n" + texts.profile(user.profile), mainKeyboard(false));
    return;
  }

  if (data.startsWith("prefgender:")) {
    const v = data.split(":")[1];
    if (v === "clear") {
      user.prefs = {};
      user.state = "none";
      user.pendingPrefGender = undefined;
      await store.saveUser(user);
      await ack();
      await send(chatId, texts.prefsCleared, mainKeyboard(false));
      return;
    }
    user.pendingPrefGender = v === "male" ? "male" : v === "female" ? "female" : null;
    if (user.pendingPrefGender === null) {
      user.prefs.gender = null;
      user.state = "none";
      await store.saveUser(user);
      await ack();
      await send(chatId, texts.prefsSaved, mainKeyboard(false));
    } else {
      user.state = "prefs:ageMin";
      await store.saveUser(user);
      await ack();
      await send(chatId, texts.prefsAskAgeMin);
    }
    return;
  }

  if (data === "checkjoin") {
    await ack("در حال بررسی...", false);
    if (await ensureJoined(user)) {
      await send(chatId, texts.joinedOk, mainKeyboard(false));
    }
    return;
  }

  if (data === "buy:sub") {
    await ack();
    await confirmPurchase(user, "sub");
    return;
  }
  if (data === "buy:tokens") {
    await ack();
    await confirmPurchase(user, "tokens");
    return;
  }
  if (data === "pay:sub") {
    await ack();
    await sendInvoiceFor(user, "sub");
    return;
  }
  if (data === "pay:tokens") {
    await ack();
    await sendInvoiceFor(user, "tokens");
    return;
  }
  if (data === "showinvite") {
    await ack();
    await cmdInvite(user, chatId);
    return;
  }
  await ack();
}

// ------------------------------------------------------------ messages

const BUTTON_MAP: Record<string, string> = {
  "🔍 گفتگوی جدید": "/next",
  "⛔ پایان گفتگو": "/end",
  "👤 پروفایل": "/profile",
  "🎯 فیلتر مخاطب": "/prefs",
  "💰 موجودی": "/tokens",
  "🛒 خرید": "/buy",
  "👥 دعوت": "/invite",
};

async function handleMessage(user: BotUser, chatId: number, rawText: string, update: BaleUpdate) {
  const message = update.message;
  if (message?.successful_payment) {
    await handleSuccessfulPayment(user.id, message.successful_payment);
    return;
  }
  let text = BUTTON_MAP[rawText] ?? rawText;

  if (user.blocked) {
    await send(chatId, texts.blocked);
    return;
  }

  // ماشین حالت پروفایل
  if (user.state === "profile:name") {
    if (text === "/Cancel" || text === "/cancel" || text === "/start") {
      user.state = "none";
      await store.saveUser(user);
      await send(chatId, texts.cancelled, mainKeyboard(false));
      if (text === "/start") await cmdStart(user, chatId);
      return;
    }
    user.profile.name = escapeHtml(text.slice(0, 30));
    user.state = "profile:age";
    await store.saveUser(user);
    await send(chatId, texts.askAge);
    return;
  }
  if (user.state === "profile:age") {
    const age = Number(text.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
    if (!Number.isFinite(age) || age < 10 || age > 90) {
      await send(chatId, texts.invalidAge);
      return;
    }
    user.profile.age = Math.round(age);
    user.state = "profile:gender";
    await store.saveUser(user);
    await send(chatId, texts.askGender, genderButtons);
    return;
  }
  if (user.state === "profile:gender") {
    // فقط با دکمه اینلاین تکمیل می‌شود
    await send(chatId, texts.askGender, genderButtons);
    return;
  }

  // ماشین حالت فیلتر سن
  if (user.state === "prefs:ageMin") {
    if (/بدون|هیچ|clear|null/i.test(text)) {
      user.prefs.ageMin = null;
      user.state = "none";
      await store.saveUser(user);
      await send(chatId, texts.prefsSaved, mainKeyboard(false));
      return;
    }
    const n = Number(text.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
    if (!Number.isFinite(n) || n < 10 || n > 90) {
      await send(chatId, texts.invalidNumber);
      return;
    }
    user.prefs.ageMin = Math.round(n);
    user.state = "prefs:ageMax";
    await store.saveUser(user);
    await send(chatId, texts.prefsAskAgeMax);
    return;
  }
  if (user.state === "prefs:ageMax") {
    const n = Number(text.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
    if (!Number.isFinite(n) || n < 10 || n > 90) {
      await send(chatId, texts.invalidNumber);
      return;
    }
    user.prefs.ageMax = Math.round(n);
    user.state = "none";
    await store.saveUser(user);
    await send(chatId, texts.prefsSaved, mainKeyboard(false));
    return;
  }

  // دستورات
  if (text.startsWith("/")) {
    const [cmd, arg] = text.split(/\s+/, 2);
    switch (cmd) {
      case "/start": {
        const fresh = await store.ensureUser(user.id, user.username, arg);
        user.state = "none";
        await store.saveUser(user);
        await cmdStart(fresh, chatId, arg, user.username);
        return;
      }
      case "/next":
        await flowNext(user);
        return;
      case "/end":
        await flowEnd(user);
        return;
      case "/profile":
        await cmdProfile(user, chatId);
        return;
      case "/prefs":
        await cmdPrefs(user, chatId);
        return;
      case "/tokens":
      case "/status":
        await cmdTokens(user, chatId);
        return;
      case "/invite":
        await cmdInvite(user, chatId);
        return;
      case "/buy":
        await cmdBuy(user, chatId);
        return;
      case "/help":
        await send(chatId, texts.help, mainKeyboard(!!(await store.getPartner(user.id))));
        return;
      case "/cancel":
        await flowEnd(user);
        return;
      default:
        await send(chatId, texts.unknown, mainKeyboard(!!(await store.getPartner(user.id))));
        return;
    }
  }

  // رله پیام در گفتگوی فعال
  const partner = await store.getPartner(user.id);
  if (partner) {
    await send(partner, escapeHtml(text));
    return;
  }
  await send(chatId, texts.help, mainKeyboard(false));
}

// ------------------------------------------------------------ entry

export async function handleUpdate(update: BaleUpdate): Promise<void> {
  const n = normalize(update);
  if (!n) return;

  if (n.kind === "pre_checkout") {
    await handlePreCheckout(n.query);
    return;
  }

  const user = await store.ensureUser(n.from.id, n.from.username);
  if (n.kind === "callback") {
    await bale.answerCallbackQuery(n.callbackId).catch(() => undefined);
    await handleCallback(user, n.chatId, n.text, n.callbackId);
    return;
  }

  await handleMessage(user, n.chatId, n.text, update);
}

/** آمار کمکی برای پنل */
export { chatCost, genderLabel };
