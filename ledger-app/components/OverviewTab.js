"use client";

import { fmtMoney, monthKey } from "@/lib/constants";

export default function OverviewTab({ accounts, transactions, budgets, categoryColors, netWorth }) {
  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentTx = transactions.filter((t) => monthKey(t.date) === currentMonthKey);

  const spentThisMonth = currentTx
    .filter((t) => Number(t.amount) < 0)
    .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const incomeThisMonth = currentTx
    .filter((t) => Number(t.amount) > 0)
    .reduce((s, t) => s + Number(t.amount), 0);

  const spendByCategory = {};
  currentTx.forEach((t) => {
    if (Number(t.amount) >= 0) return;
    spendByCategory[t.category] = (spendByCategory[t.category] || 0) + Math.abs(Number(t.amount));
  });

  const overBudget = budgets.filter((b) => (spendByCategory[b.category] || 0) > Number(b.monthly_limit));

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Overview</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 24 }}>This month</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 20 }}>
        <StatCard label="Net worth" value={fmtMoney(netWorth)} tone="gold" />
        <StatCard label="Total balance" value={fmtMoney(totalBalance)} />
        <StatCard label="Spent this month" value={fmtMoney(spentThisMonth)} tone="stamp" />
        <StatCard label="Income this month" value={fmtMoney(incomeThisMonth)} tone="gold" />
      </div>

      {overBudget.length > 0 && (
        <div className="card" style={{ background: "var(--stamp-bg)", color: "var(--stamp)", marginBottom: 20, border: "none" }}>
          Over budget in: {overBudget.map((b) => b.category).join(", ")}
        </div>
      )}

      <div className="card">
        <h3 className="font-display" style={{ fontSize: 16, marginTop: 0 }}>Where it went this month</h3>
        {Object.keys(spendByCategory).length === 0 ? (
          <p style={{ color: "var(--ink-faint)", fontSize: 14 }}>No spending recorded yet this month.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(spendByCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, amt]) => (
                <div key={cat} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 9, background: categoryColors[cat] || "#93A398", flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{cat}</span>
                  <span className="font-mono" style={{ color: "var(--ink-muted)" }}>{fmtMoney(amt)}</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const color = tone === "stamp" ? "var(--stamp)" : tone === "gold" ? "var(--gold)" : "var(--ink)";
  return (
    <div className="card">
      <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 6 }}>{label}</div>
      <div className="font-mono" style={{ fontSize: 22, fontWeight: 500, color }}>{value}</div>
    </div>
  );
}
