"use client";

import { useState } from "react";
import { fmtMoney, monthKey } from "@/lib/constants";

export default function BudgetsTab({ transactions, budgets, categoryNames, categoryColors, onSetLimit }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentTx = transactions.filter((t) => monthKey(t.date) === currentMonthKey && !t.is_transfer);

  const spendByCategory = {};
  currentTx.forEach((t) => {
    if (Number(t.amount) >= 0) return;
    spendByCategory[t.category] = (spendByCategory[t.category] || 0) + Math.abs(Number(t.amount));
  });

  const budgetMap = Object.fromEntries(budgets.map((b) => [b.category, Number(b.monthly_limit)]));
  const categoriesWithBudgets = categoryNames.filter((c) => c !== "Income");

  const startEdit = (cat) => { setEditing(cat); setDraft(String(budgetMap[cat] || 0)); };
  const commit = (cat) => {
    const val = parseFloat(draft);
    if (!Number.isNaN(val) && val >= 0) onSetLimit(cat, val);
    setEditing(null);
  };

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Budgets</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 20 }}>Monthly limits by category — click a limit to edit</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {categoriesWithBudgets.map((cat) => {
          const spent = spendByCategory[cat] || 0;
          const limit = budgetMap[cat] || 0;
          const pct = limit > 0 ? Math.min(150, (spent / limit) * 100) : 0;
          const over = limit > 0 && spent > limit;

          return (
            <div key={cat} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 9, background: categoryColors[cat] || "#93A398" }} />
                  <span style={{ fontWeight: 500, fontSize: 14 }}>{cat}</span>
                </div>
                <div className="font-mono" style={{ fontSize: 13 }}>
                  <span style={{ color: over ? "var(--stamp)" : "var(--ink)" }}>{fmtMoney(spent)}</span>
                  <span style={{ color: "var(--ink-faint)" }}> / </span>
                  {editing === cat ? (
                    <input
                      autoFocus
                      className="font-mono"
                      style={{ width: 60, border: "1px solid var(--forest)", borderRadius: 4, textAlign: "right" }}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => commit(cat)}
                      onKeyDown={(e) => e.key === "Enter" && commit(cat)}
                    />
                  ) : (
                    <button onClick={() => startEdit(cat)} style={{ background: "none", border: "none", textDecoration: "underline dotted", color: "var(--ink-muted)", fontFamily: "inherit" }}>
                      {fmtMoney(limit)}
                    </button>
                  )}
                </div>
              </div>
              <div style={{ height: 10, borderRadius: 20, background: "var(--bar)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, pct)}%`, background: over ? "var(--stamp)" : pct > 75 ? "var(--gold)" : "var(--forest)" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "var(--ink-faint)" }}>
                <span>{Math.round(pct)}% used</span>
                <span>{fmtMoney(Math.max(0, limit - spent))} left</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
