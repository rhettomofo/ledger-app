"use client";

import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell,
} from "recharts";
import { fmtMoney, monthKey, NEW_CATEGORY_COLOR_CHOICES } from "@/lib/constants";

export default function BudgetsTab({ transactions, budgets, categoryNames, categoryColors, categories, onSetLimit, onSelectMonthCategory, onAddCategory, onUpdateCategoryColor, onRenameCategory }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(NEW_CATEGORY_COLOR_CHOICES[0]);
  const [editingMeta, setEditingMeta] = useState(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(NEW_CATEGORY_COLOR_CHOICES[0]);

  const nonTransfer = transactions.filter((t) => !t.is_transfer);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentTx = nonTransfer.filter((t) => monthKey(t.date) === currentMonthKey);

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

  const isCustomCategory = (cat) => categories.some((c) => c.name === cat);
  const startEditMeta = (cat) => {
    setEditingMeta(cat);
    setEditName(cat);
    setEditColor(categoryColors[cat] || NEW_CATEGORY_COLOR_CHOICES[0]);
  };
  const saveEditMeta = (cat) => {
    const custom = categories.find((c) => c.name === cat);
    if (custom && editName.trim() && editName.trim() !== cat) {
      onRenameCategory(custom, editName.trim(), editColor);
    } else {
      onUpdateCategoryColor(cat, editColor);
    }
    setEditingMeta(null);
  };

  const categoryTrend = (cat) => {
    const monthKeys = Array.from(new Set(nonTransfer.map((t) => monthKey(t.date)))).sort().slice(-6);
    return monthKeys.map((mk) => {
      const spend = nonTransfer
        .filter((t) => monthKey(t.date) === mk && t.category === cat && Number(t.amount) < 0)
        .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
      const label = new Date(mk + "-01T00:00:00").toLocaleDateString("en-US", { month: "short" });
      return { key: mk, month: label, spent: Math.round(spend) };
    });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4, gap: 12, flexWrap: "wrap" }}>
        <h1 className="font-display" style={{ fontSize: 24, margin: 0 }}>Budgets</h1>
        <button className="btn-primary" onClick={() => setShowNewCategory((s) => !s)}>
          {showNewCategory ? "Cancel" : "+ New category"}
        </button>
      </div>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 4, marginBottom: 20 }}>
        Click a limit to edit it, click the spent amount to see this month&apos;s transactions in that category, or view a category&apos;s trend over time
      </p>

      {showNewCategory && (
        <div className="card" style={{ marginBottom: 20, maxWidth: 360 }}>
          <label style={{ fontSize: 13, display: "block", marginBottom: 10 }}>
            Category name
            <input
              autoFocus
              className="input"
              style={{ display: "block", width: "100%", marginTop: 4 }}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="e.g. Pet Care"
            />
          </label>
          <span style={{ fontSize: 13, fontWeight: 500, display: "block", marginBottom: 6 }}>Color</span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {NEW_CATEGORY_COLOR_CHOICES.map((c) => (
              <button
                key={c}
                onClick={() => setNewCatColor(c)}
                style={{
                  width: 22, height: 22, borderRadius: "50%", background: c,
                  border: newCatColor === c ? "2px solid var(--ink)" : "2px solid transparent",
                  boxShadow: newCatColor === c ? "0 0 0 2px var(--paper-raised)" : "none",
                }}
                aria-label={c}
              />
            ))}
          </div>
          <button
            className="btn-primary"
            onClick={() => {
              if (!newCatName.trim()) return;
              onAddCategory(newCatName.trim(), newCatColor);
              setNewCatName("");
              setShowNewCategory(false);
            }}
          >
            Create category
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
        {categoriesWithBudgets.map((cat) => {
          const spent = spendByCategory[cat] || 0;
          const limit = budgetMap[cat] || 0;
          const pct = limit > 0 ? Math.min(150, (spent / limit) * 100) : (spent > 0 ? 100 : 0);
          const over = limit > 0 ? spent > limit : spent > 0;
          const expanded = expandedCategory === cat;
          const trend = expanded ? categoryTrend(cat) : null;

          return (
            <div key={cat} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 9, background: categoryColors[cat] || "#93A398" }} />
                  <span style={{ fontWeight: 500, fontSize: 14 }}>{cat}</span>
                  <button
                    onClick={() => startEditMeta(cat)}
                    style={{ background: "none", border: "none", color: "var(--ink-faint)", fontSize: 11, padding: 0, textDecoration: "underline" }}
                  >
                    Edit
                  </button>
                </div>
                <div className="font-mono" style={{ fontSize: 13 }}>
                  <button
                    onClick={() => onSelectMonthCategory(currentMonthKey, { category: cat })}
                    style={{ background: "none", border: "none", padding: 0, fontFamily: "inherit", fontSize: "inherit", color: over ? "var(--stamp)" : "var(--ink)", textDecoration: "underline dotted", cursor: "pointer" }}
                  >
                    {fmtMoney(spent)}
                  </button>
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

              {editingMeta === cat && (
                <div style={{ background: "var(--paper)", borderRadius: 6, padding: 10, marginBottom: 10 }}>
                  <label style={{ fontSize: 12, display: "block", marginBottom: 8 }}>
                    Name
                    <input
                      className="input"
                      style={{ display: "block", width: "100%", marginTop: 3 }}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      disabled={!isCustomCategory(cat)}
                    />
                    {!isCustomCategory(cat) && (
                      <span style={{ fontSize: 10, color: "var(--ink-faint)" }}>
                        Built-in categories can&apos;t be renamed, but you can change the color.
                      </span>
                    )}
                  </label>
                  <span style={{ fontSize: 12, fontWeight: 500, display: "block", marginBottom: 6 }}>Color</span>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
                    {NEW_CATEGORY_COLOR_CHOICES.map((c) => (
                      <button
                        key={c}
                        onClick={() => setEditColor(c)}
                        style={{
                          width: 18, height: 18, borderRadius: "50%", background: c,
                          border: editColor === c ? "2px solid var(--ink)" : "2px solid transparent",
                          boxShadow: editColor === c ? "0 0 0 2px var(--paper-raised)" : "none",
                        }}
                        aria-label={c}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => saveEditMeta(cat)} className="btn-primary" style={{ padding: "5px 10px", fontSize: 12 }}>Save</button>
                    <button onClick={() => setEditingMeta(null)} style={{ background: "none", border: "none", color: "var(--ink-muted)", fontSize: 12 }}>Cancel</button>
                  </div>
                </div>
              )}
              <div style={{ height: 10, borderRadius: 20, background: "var(--bar)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, pct)}%`, background: over ? "var(--stamp)" : pct > 75 ? "var(--gold)" : "var(--forest)" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "var(--ink-faint)" }}>
                <span>{Math.round(pct)}% used</span>
                <span>{fmtMoney(Math.max(0, limit - spent))} left</span>
              </div>

              <button
                onClick={() => setExpandedCategory(expanded ? null : cat)}
                style={{ background: "none", border: "none", color: "var(--forest)", fontSize: 12, fontWeight: 500, marginTop: 8, padding: 0 }}
              >
                {expanded ? "Hide trend" : "View trend"}
              </button>

              {expanded && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ height: 150, cursor: "pointer" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                        <XAxis dataKey="month" interval={0} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} axisLine={{ stroke: "var(--line)" }} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `$${v}`} />
                        <Tooltip formatter={(v) => fmtMoney(v)} contentStyle={{ fontFamily: "IBM Plex Mono", fontSize: 12, border: "1px solid var(--line)", borderRadius: 6 }} />
                        {limit > 0 && (
                          <ReferenceLine y={limit} stroke="var(--stamp)" strokeDasharray="4 4" label={{ value: "Limit", fontSize: 10, fill: "var(--stamp)", position: "insideTopRight" }} />
                        )}
                        <Bar
                          dataKey="spent"
                          radius={[3, 3, 0, 0]}
                          style={{ cursor: "pointer" }}
                          onClick={(data, index, event) => {
                            event?.stopPropagation?.();
                            const row = data.payload || data;
                            onSelectMonthCategory(row.key, { category: cat });
                          }}
                        >
                          {trend.map((d, i) => (
                            <Cell key={i} fill={limit > 0 && d.spent > limit ? "var(--stamp)" : categoryColors[cat] || "var(--forest)"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p style={{ fontSize: 10, color: "var(--ink-faint)", marginTop: 2 }}>Click a month to see those transactions</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
