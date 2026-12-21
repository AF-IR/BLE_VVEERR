import type { NextPage } from "next";
import { useCallback, useEffect, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

const TABS = [
  { id: "stats", label: "📊 آمار" },
  { id: "users", label: "👥 کاربران" },
  { id: "channels", label: "📢 کانال‌های اسپانسر" },
  { id: "settings", label: "⚙️ تنظیمات" },
  { id: "broadcast", label: "📣 پیام همگانی" },
  { id: "payments", label: "💳 پرداخت‌ها" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const Admin: NextPage = () => {
  const [token, setToken] = useState<string>("");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<TabId>("stats");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("admin_token");
    if (saved) setToken(saved);
  }, []);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(path, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(init?.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
      if (res.status === 401) {
        setToken("");
        localStorage.removeItem("admin_token");
        throw new Error(data.error || "نشست منقضی شده");
      }
      if (!data.ok) throw new Error(data.error || "خطا در درخواست");
      return data;
    },
    [token],
  );

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "خطا در ورود");
      setToken(data.token);
      localStorage.setItem("admin_token", data.token);
    } catch (err) {
      setLoginError((err as Error).message);
    }
  }

  function flash(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(""), 4000);
  }

  if (!token) {
    return (
      <main style={P.main}>
        <form onSubmit={doLogin} style={P.card}>
          <h1 style={P.title}>🔐 پنل مدیریت ربات</h1>
          <input style={P.input} placeholder="نام کاربری ادمین" value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" />
          <input style={P.input} placeholder="رمز عبور" type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
          {loginError && <div style={P.error}>{loginError}</div>}
          <button style={P.button} type="submit">ورود</button>
          <p style={P.hint}>نام کاربری و رمز از متغیرهای محیطی ADMIN_USERNAME و ADMIN_PASSWORD خوانده می‌شود.</p>
        </form>
        <style jsx global>{`*{box-sizing:border-box}body{margin:0}`}</style>
      </main>
    );
  }

  return (
    <main style={P.main2}>
      {message && <div style={P.flash}>{message}</div>}
      <header style={P.header}>
        <h1 style={P.title}>🤖 پنل مدیریت ربات چت ناشناس</h1>
        <button style={P.ghost} onClick={() => { setToken(""); localStorage.removeItem("admin_token"); }}>خروج</button>
      </header>
      <nav style={P.tabs}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={tab === t.id ? P.tabActive : P.tab}>
            {t.label}
          </button>
        ))}
      </nav>
      <div style={P.content}>
        {tab === "stats" && <StatsTab api={api} />}
        {tab === "users" && <UsersTab api={api} flash={flash} />}
        {tab === "channels" && <ChannelsTab api={api} flash={flash} />}
        {tab === "settings" && <SettingsTab api={api} flash={flash} />}
        {tab === "broadcast" && <BroadcastTab api={api} flash={flash} />}
        {tab === "payments" && <PaymentsTab api={api} />}
      </div>
      <style jsx global>{`*{box-sizing:border-box}body{margin:0}`}</style>
    </main>
  );
};

/* ---------------- Tabs ---------------- */

function StatsTab({ api }: { api: (p: string, i?: RequestInit) => Promise<any> }) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/admin/stats").then(setData).catch((e) => setErr(e.message));
  }, [api]);

  const setWebhook = async () => {
    const s = prompt("برای تنظیم وب‌هوک، آدرس زیر را در مرورگر باز کنید:\n\n<دامنه>/api/setwebhook?<مقدار WEBHOOK_SECRET>\n\n(این عملیات از مرورگر ممکن نیست چون secret env است)");
    void s;
  };

  if (err) return <p style={P.error}>{err}</p>;
  if (!data) return <p>در حال بارگذاری...</p>;
  const s = data.stats;
  return (
    <div>
      <div style={P.grid}>
        <Box label="کل کاربران" value={s.totalUsers} />
        <Box label="فعال امروز" value={s.activeToday} />
        <Box label="در صف" value={s.queued} />
        <Box label="در گفتگو" value={s.inChat * 2} />
        <Box label="مجموع توکن‌ها" value={s.totalTokens} />
        <Box label="اکانت‌های فعال" value={s.activeSubs} />
        <Box label="مسدود شده" value={s.blocked} />
      </div>
      <h3>💳 پرداخت‌های اخیر</h3>
      {data.payments.length === 0 ? (
        <p style={P.muted}>هنوز پرداختی ثبت نشده است.</p>
      ) : (
        <table style={P.table}>
          <thead><tr><th>کاربر</th><th>نوع</th><th>مبلغ (تومان)</th><th>تاریخ</th></tr></thead>
          <tbody>
            {data.payments.map((p: any) => (
              <tr key={p.id}>
                <td>{p.userId}</td>
                <td>{p.type === "subscription" ? "اکانت ماهانه" : "توکن"}</td>
                <td>{p.amountToman?.toLocaleString("fa-IR")}</td>
                <td>{new Date(p.createdAt).toLocaleString("fa-IR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button style={P.ghost} onClick={setWebhook}>ℹ️ راهنمای تنظیم وب‌هوک</button>
    </div>
  );
}

function Box({ label, value }: { label: string; value: any }) {
  return (
    <div style={P.box}>
      <div style={P.boxValue}>{String(value ?? "—")}</div>
      <div style={P.boxLabel}>{label}</div>
    </div>
  );
}

function UsersTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api(`/api/admin/users?q=${encodeURIComponent(q)}`);
      setUsers(d.users);
    } catch (e) { setErr((e as Error).message); }
  }, [api, q]);

  useEffect(() => { load(); }, [load]);

  async function act(userId: number, action: string, value?: number) {
    try {
      await api("/api/admin/users", { method: "POST", body: JSON.stringify({ userId, action, value }) });
      flash("✅ انجام شد");
      load();
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  return (
    <div>
      <input style={P.input} placeholder="جستجو: شناسه، نام کاربری، کد دعوت..." value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p style={P.error}>{err}</p>}
      <table style={P.table}>
        <thead>
          <tr><th>شناسه</th><th>نام</th><th>توکن</th><th>دعوت</th><th>اکانت</th><th>عملیات</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={u.blocked ? { opacity: 0.5 } : undefined}>
              <td dir="ltr">{u.id}</td>
              <td>{u.profile.name || "—"} {u.blocked ? "⛔" : ""}</td>
              <td>{u.tokens}</td>
              <td>{u.invites}</td>
              <td>{u.planUntil > Date.now() ? "✅" : "—"}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                <button style={P.mini} onClick={() => act(u.id, "addTokens", 500)}>+۵۰۰ توکن</button>
                <button style={P.mini} onClick={() => act(u.id, "addPlan", 30)}>+۳۰ روز</button>
                <button style={P.mini} onClick={() => act(u.id, "resetQuota")}>ریست سهمیه</button>
                <button style={P.mini} onClick={() => act(u.id, u.blocked ? "unblock" : "block")}>
                  {u.blocked ? "رفع مسدودی" : "مسدود"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChannelsTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [channels, setChannels] = useState<any[]>([]);
  const [form, setForm] = useState({ chatId: "", title: "", link: "" });

  const load = useCallback(async () => {
    const d = await api("/api/admin/channels");
    setChannels(d.channels);
  }, [api]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      const d = await api("/api/admin/channels", { method: "POST", body: JSON.stringify(form) });
      setChannels(d.channels);
      setForm({ chatId: "", title: "", link: "" });
      flash("✅ کانال اضافه شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  async function del(chatId: string) {
    if (!confirm(`حذف کانال ${chatId}؟`)) return;
    try {
      const d = await api(`/api/admin/channels?chatId=${encodeURIComponent(chatId)}`, { method: "DELETE" });
      setChannels(d.channels);
      flash("✅ حذف شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  return (
    <div>
      <p style={P.muted}>کاربران باید پیش از شروع گفتگو در همه کانال‌های فعال عضو باشند. ربات باید ادمین کانال‌ها باشد تا بتواند عضویت را بررسی کند.</p>
      <form onSubmit={add} style={P.formRow}>
        <input style={P.input} placeholder="شناسه کانال (@username یا -100...)" value={form.chatId} onChange={(e) => setForm({ ...form, chatId: e.target.value })} dir="ltr" />
        <input style={P.input} placeholder="عنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input style={P.input} placeholder="لینک عضویت (https://ble.ir/...)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} dir="ltr" />
        <button style={P.button}>افزودن</button>
      </form>
      <table style={P.table}>
        <thead><tr><th>عنوان</th><th>شناسه</th><th>لینک</th><th>حذف</th></tr></thead>
        <tbody>
          {channels.map((c) => (
            <tr key={c.chatId}>
              <td>{c.title} {c.active ? "✅" : "⛔"}</td>
              <td dir="ltr">{c.chatId}</td>
              <td><a href={c.link} target="_blank" rel="noreferrer" dir="ltr">{c.link}</a></td>
              <td><button style={P.mini} onClick={() => del(c.chatId)}>🗑️</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SETTING_LABELS: Record<string, string> = {
  tokensPerChat: "توکن هر گفتگو",
  filterMultiplier: "ضریب توکن با فیلتر",
  freeDaily: "گفتگوی رایگان روزانه",
  inviteBonusStep: "هر N دعوت",
  inviteBonusQuota: "= N سهمیه اضافه",
  monthlyPriceToman: "قیمت اکانت ماهانه (تومان)",
  tokenPackPriceToman: "قیمت بسته توکن (تومان)",
  tokenPackAmount: "تعداد توکن بسته",
  tomanToRial: "تومان به ریال",
  botName: "نام نمایشی ربات",
};

function SettingsTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [settings, setSettings] = useState<any>(null);
  useEffect(() => { api("/api/admin/settings").then((d) => setSettings(d.settings)); }, [api]);

  async function save() {
    try {
      await api("/api/admin/settings", { method: "PUT", body: JSON.stringify(settings) });
      flash("✅ تنظیمات ذخیره شد");
    } catch (e) { flash("❌ " + (e as Error).message); }
  }

  if (!settings) return <p>در حال بارگذاری...</p>;
  return (
    <div>
      {Object.entries(settings).map(([k, v]) => (
        <div key={k} style={{ marginBottom: 10 }}>
          <label style={P.label}>{SETTING_LABELS[k] || k}</label>
          <input style={P.input} value={String(v)} dir={typeof v === "number" ? "ltr" : "rtl"}
            onChange={(e) => setSettings({ ...settings, [k]: typeof v === "number" ? Number(e.target.value) : e.target.value })} />
        </div>
      ))}
      <button style={P.button} onClick={save}>💾 ذخیره تنظیمات</button>
    </div>
  );
}

function BroadcastTab({ api, flash }: { api: (p: string, i?: RequestInit) => Promise<any>; flash: (m: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const d = await api("/api/admin/broadcast", { method: "POST", body: JSON.stringify({ text }) });
      flash(`✅ ارسال به ${d.sent} کاربر (${d.failed} ناموفق)`);
      setText("");
    } catch (e) { flash("❌ " + (e as Error).message); }
    setBusy(false);
  }
  return (
    <div>
      <p style={P.muted}>پیام به همه کاربران غیرمسدود ارسال می‌شود (حداکثر ۵۰۰ نفر در هر درخواست — محدودیت سرورلس).</p>
      <textarea style={{ ...P.input, height: 140 }} placeholder="متن پیام (HTML مجاز است: <b>متن</b>)" value={text} onChange={(e) => setText(e.target.value)} />
      <button style={P.button} onClick={send} disabled={busy}>{busy ? "در حال ارسال..." : "📣 ارسال همگانی"}</button>
    </div>
  );
}

function PaymentsTab({ api }: { api: (p: string, i?: RequestInit) => Promise<any> }) {
  const [payments, setPayments] = useState<any[]>([]);
  useEffect(() => {
    api("/api/admin/payments?limit=200").then((d) => setPayments(d.payments));
  }, [api]);
  if (payments.length === 0) return <p style={P.muted}>پرداختی ثبت نشده است.</p>;
  return (
    <table style={P.table}>
      <thead><tr><th>کاربر</th><th>نوع</th><th>ریال</th><th>تومان</th><th>payload</th><th>تاریخ</th></tr></thead>
      <tbody>
        {payments.map((p) => (
          <tr key={p.id}>
            <td dir="ltr">{p.userId}</td>
            <td>{p.type === "subscription" ? "اکانت ماهانه" : p.type === "tokens" ? "توکن" : "دستی"}</td>
            <td dir="ltr">{p.amountRial}</td>
            <td dir="ltr">{p.amountToman}</td>
            <td dir="ltr">{p.payload}</td>
            <td>{new Date(p.createdAt).toLocaleString("fa-IR")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------------- styles ---------------- */

const P: Record<string, React.CSSProperties> = {
  main: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#0f2a4d,#1d4e89)", fontFamily: "Vazirmatn, Tahoma, sans-serif", padding: 20 },
  main2: { minHeight: "100vh", background: "#f4f6fa", fontFamily: "Vazirmatn, Tahoma, sans-serif", padding: "0 0 60px" },
  card: { background: "#fff", borderRadius: 16, padding: 32, maxWidth: 400, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,.35)", display: "flex", flexDirection: "column", gap: 12 },
  title: { margin: "0 0 8px", fontSize: 20, color: "#143a68", textAlign: "center" },
  input: { width: "100%", padding: "11px 14px", borderRadius: 10, border: "1px solid #d5dce6", fontSize: 14.5, fontFamily: "inherit" },
  button: { background: "#1d4e89", color: "#fff", border: "none", padding: "12px 22px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontSize: 14.5 },
  ghost: { background: "transparent", border: "1px solid #c9d3e0", color: "#374151", padding: "8px 16px", borderRadius: 10, cursor: "pointer", fontSize: 13.5 },
  hint: { fontSize: 12, color: "#5b6472", margin: 0, lineHeight: 1.8 },
  error: { background: "#fdf0ef", color: "#9e3030", border: "1px solid #eab8b4", borderRadius: 8, padding: "8px 12px", fontSize: 13 },
  flash: { position: "fixed", bottom: 20, right: 20, background: "#143a68", color: "#fff", padding: "12px 20px", borderRadius: 10, zIndex: 99, fontSize: 14, boxShadow: "0 8px 30px rgba(0,0,0,.3)" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 28px", background: "#fff", borderBottom: "1px solid #e3e8ef" },
  tabs: { display: "flex", flexWrap: "wrap", gap: 8, padding: "14px 28px 0" },
  tab: { background: "#fff", border: "1px solid #d5dce6", borderRadius: 10, padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontFamily: "inherit" },
  tabActive: { background: "#1d4e89", border: "1px solid #1d4e89", color: "#fff", borderRadius: 10, padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontFamily: "inherit" },
  content: { margin: "18px 28px", background: "#fff", border: "1px solid #e3e8ef", borderRadius: 14, padding: 24, minHeight: 400 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 12, marginBottom: 24 },
  box: { background: "#f4f6fa", borderRadius: 12, padding: "14px 10px", textAlign: "center", border: "1px solid #e3e8ef" },
  boxValue: { fontSize: 22, fontWeight: 700, color: "#143a68" },
  boxLabel: { fontSize: 12.5, color: "#5b6472", marginTop: 4 },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13.5, marginTop: 10 },
  mini: { background: "#e7eef7", color: "#1d4e89", border: "1px solid #c3d3e6", borderRadius: 7, padding: "4px 10px", margin: "2px", cursor: "pointer", fontSize: 12, fontFamily: "inherit" },
  muted: { color: "#5b6472", fontSize: 13, lineHeight: 1.9 },
  label: { display: "block", fontSize: 13, color: "#374151", marginBottom: 4 },
  formRow: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 },
};

export default Admin;
