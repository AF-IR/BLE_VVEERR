/** پرداخت با کیف پول بله (sendInvoice) + fallback دستی */
import { config } from "../config";
import { bale } from "../bale";
import { store } from "../store";
import type { BotUser, PreCheckoutQuery, SuccessfulPayment } from "../types";
import { texts } from "./texts";
import { buyButtons, buySubConfirm, buyTokenConfirm } from "./keyboards";

function faDate(ms: number): string {
  return new Date(ms).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
}

export async function showBuyMenu(user: BotUser): Promise<void> {
  const settings = await store.getSettings();
  await bale.sendMessage(user.id, texts.buyMenu, {
    reply_markup: buyButtons(!!config.payToken),
  });
}

export async function confirmPurchase(user: BotUser, kind: "sub" | "tokens"): Promise<void> {
  const settings = await store.getSettings();
  if (kind === "sub") {
    await bale.sendMessage(user.id, texts.buyMenu, {
      reply_markup: buySubConfirm(settings.monthlyPriceToman),
    });
  } else {
    await bale.sendMessage(user.id, texts.buyMenu, {
      reply_markup: buyTokenConfirm(settings.tokenPackPriceToman, settings.tokenPackAmount),
    });
  }
}

/** ارسال فاکتور واقعی با کیف پول بله */
export async function sendInvoiceFor(user: BotUser, kind: "sub" | "tokens"): Promise<void> {
  const settings = await store.getSettings();
  if (!config.payToken) {
    await bale.sendMessage(user.id, texts.buyManual);
    return;
  }
  if (kind === "sub") {
    await bale.sendInvoice(user.id, {
      title: "اکانت ماهانه چت ناشناس",
      description: "گفتگوی نامحدود به مدت ۳۰ روز",
      payload: "sub:30",
      amountRial: settings.monthlyPriceToman * settings.tomanToRial,
    });
  } else {
    await bale.sendInvoice(user.id, {
      title: `بسته ${settings.tokenPackAmount} توکن`,
      description: "افزایش موجودی توکن برای گفتگوهای بیشتر",
      payload: `tokens:${settings.tokenPackAmount}`,
      amountRial: settings.tokenPackPriceToman * settings.tomanToRial,
    });
  }
  await bale.sendMessage(user.id, texts.invoiceSent);
}

/** پاسخ به pre_checkout_query */
export async function handlePreCheckout(q: PreCheckoutQuery): Promise<void> {
  const payload = q.invoice_payload || "";
  if (!/^(sub:\d+|tokens:\d+)$/.test(payload)) {
    await bale.answerPreCheckoutQuery(false, q.id, "پرداخت نامعتبر است.");
    return;
  }
  await bale.answerPreCheckoutQuery(true, q.id);
}

/** ثبت پرداخت موفق و اعطای سرویس */
export async function handleSuccessfulPayment(
  userId: number,
  payment: SuccessfulPayment,
): Promise<void> {
  const settings = await store.getSettings();
  const user = await store.getUser(userId);
  if (!user) return;
  const payload = payment.invoice_payload || "";
  const toman = Math.round(payment.total_amount / settings.tomanToRial);

  let what = "";
  if (payload.startsWith("sub:")) {
    const days = Number(payload.split(":")[1]) || 30;
    const base = user.planUntil > Date.now() ? user.planUntil : Date.now();
    user.planUntil = base + days * 24 * 60 * 60 * 1000;
    await store.saveUser(user);
    what = texts.subActivated(faDate(user.planUntil));
  } else if (payload.startsWith("tokens:")) {
    const amount = Number(payload.split(":")[1]) || 0;
    user.tokens += amount;
    await store.saveUser(user);
    what = texts.tokensAdded(amount);
  } else {
    return;
  }

  await store.logPayment({
    id: `${Date.now()}-${userId}`,
    userId,
    type: payload.startsWith("sub:") ? "subscription" : "tokens",
    amountRial: payment.total_amount,
    amountToman: toman,
    payload,
    createdAt: Date.now(),
    note: payment.provider_payment_charge_id,
  });

  await bale.sendMessage(userId, texts.paymentSuccess({ what }));
}
