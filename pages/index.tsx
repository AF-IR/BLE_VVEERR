import type { NextPage } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";

const Home: NextPage = () => {
  const [health, setHealth] = useState<string>("");
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealth(d.ok ? "✅ سرویس فعال است" : "⚠️ مشکل در سرویس"))
      .catch(() => setHealth("⚠️ مشکل در سرویس"));
  }, []);

  return (
    <main style={styles.main}>
      <div style={styles.card}>
        <h1 style={styles.title}>🤖 ربات چت ناشناس بله</h1>
        <p style={styles.sub}>
          ربات حرفه‌ای چت ناشناس با پرداخت کیف پول بله، دعوت دوستان، سهمیه روزانه
          و پنل مدیریت کامل — میزبانی‌شده روی Vercel
        </p>
        <ul style={styles.list}>
          <li>💬 گفتگوی ناشناس با انتخاب فیلتر جنسیت و سن</li>
          <li>📅 ۳ گفتگوی رایگان روزانه + سهمیه هدیه برای دعوت دوستان</li>
          <li>💳 خرید اکانت ماهانه و توکن با کیف پول بله</li>
          <li>📢 عضویت اجباری در کانال‌های اسپانسر</li>
        </ul>
        <div style={styles.status}>{health || "در حال بررسی وضعیت..."}</div>
        <Link href="/admin" style={styles.button}>
          🔐 ورود به پنل مدیریت
        </Link>
      </div>
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
      `}</style>
    </main>
  );
};

const styles: Record<string, React.CSSProperties> = {
  main: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f2a4d 0%, #1d4e89 100%)",
    padding: 20,
    fontFamily: "Vazirmatn, Tahoma, sans-serif",
  },
  card: {
    background: "#fff",
    borderRadius: 16,
    padding: "36px 32px",
    maxWidth: 520,
    width: "100%",
    boxShadow: "0 20px 60px rgba(0,0,0,.35)",
    textAlign: "center",
    color: "#1f2937",
  },
  title: { margin: "0 0 10px", fontSize: 26 },
  sub: { color: "#5b6472", fontSize: 15, lineHeight: 1.9, margin: "0 0 18px" },
  list: { textAlign: "right", color: "#374151", fontSize: 14.5, lineHeight: 2.2, margin: "0 0 18px" },
  status: { fontSize: 13, color: "#5b6472", marginBottom: 16 },
  button: {
    display: "inline-block",
    background: "#1d4e89",
    color: "#fff",
    textDecoration: "none",
    padding: "12px 28px",
    borderRadius: 10,
    fontWeight: 700,
    fontSize: 15,
  },
};

export default Home;
