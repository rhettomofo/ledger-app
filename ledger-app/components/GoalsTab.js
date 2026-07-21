"use client";

import { useState } from "react";
import { Target, Home, Car, Sparkles, Landmark } from "lucide-react";
import { fmtMoney, GOAL_ICON_NAMES } from "@/lib/constants";

const ICONS = { Target, Home, Car, Sparkles, Landmark };

function monthsUntil(dateStr) {
  if (!dateStr) return 0;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(0, months);
}

export default function GoalsTab({ goals, onAdd, onContribute, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [contributingId, setContributingId] = useState(null);
  const [amountDraft, setAmountDraft] = useState("");
  const [form, setForm] = useState({ name: "", icon: "Target", target: "", current: "0", target_date: "" });

  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0);
  const totalCurrent = goals.reduce((s, g) => s + Number(g.current), 0);

  const submitGoal = (e) => {
    e.preventDefault();
    const target = parseFloat(form.target);
    const current = parseFloat(form.current || "0");
    if (!form.name.trim() || Number.isNaN(target) || target <= 0) return;
    onAdd({
      name: form.name.trim(),
      icon: form.icon,
      target,
      current: Number.isNaN(current) ? 0 : current,
      target_date: form.target_date || null,
    });
    setForm({ name: "", icon: "Target", target: "", current: "0", target_date: "" });
    setShowForm(false);
  };

  const submitContribution = (id) => {
    const val = parseFloat(amountDraft);
    if (!Number.isNaN(val) && val !== 0) onContribute(id, val);
    setContributingId(null);
    setAmountDraft("");
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Savings Goals</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>
            {fmtMoney(totalCurrent)} saved toward {fmtMoney(totalTarget)} across {goals.length} goal{goals.length === 1 ? "" : "s"}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ New goal"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submitGoal} className="card" style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ fontSize: 13 }}>
            Goal name
            <input className="input" style={{ display: "block", marginTop: 4 }} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Emergency Fund" required />
          </label>
          <label style={{ fontSize: 13 }}>
            Icon
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}>
              {GOAL_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 13 }}>
            Target amount
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))} required />
          </label>
          <label style={{ fontSize: 13 }}>
            Already saved
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} />
          </label>
          <label style={{ fontSize: 13 }}>
            Target date
            <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={form.target_date} onChange={(e) => setForm((f) => ({ ...f, target_date: e.target.value }))} />
          </label>
          <button className="btn-primary" type="submit">Create goal</button>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
        {goals.map((g) => {
          const Icon = ICONS[g.icon] || Target;
          const target = Number(g.target);
          const current = Number(g.current);
          const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
          const remaining = Math.max(0, target - current);
          const monthsLeft = monthsUntil(g.target_date);
          const monthlyNeeded = monthsLeft > 0 ? remaining / monthsLeft : remaining;
          const reached = current >= target;

          return (
            <div key={g.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--gold-bg)", color: "var(--gold)", flexShrink: 0 }}>
                    <Icon size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{g.name}</div>
                    {g.target_date && (
                      <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                        Target {new Date(g.target_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                      </div>
                    )}
                  </div>
                </div>
                <button onClick={() => onDelete(g.id)} style={{ background: "none", border: "none", color: "var(--stamp)", fontSize: 12 }}>✕</button>
              </div>

              <div style={{ height: 10, borderRadius: 20, background: "var(--bar)", overflow: "hidden", marginBottom: 6 }}>
                <div style={{ height: "100%", width: `${pct}%`, background: reached ? "var(--gold)" : "var(--forest)" }} />
              </div>
              <div className="font-mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 10 }}>
                <span style={{ fontWeight: 500 }}>{fmtMoney(current)}</span>
                <span style={{ color: "var(--ink-faint)" }}>of {fmtMoney(target)}</span>
              </div>

              {reached ? (
                <div style={{ fontSize: 12, padding: "6px 10px", borderRadius: 6, textAlign: "center", fontWeight: 500, background: "var(--gold-bg)", color: "var(--gold)", marginBottom: 10 }}>
                  Goal reached — nice work
                </div>
              ) : g.target_date ? (
                <div style={{ fontSize: 11, color: "var(--ink-muted)", marginBottom: 10 }}>
                  {monthsLeft > 0 ? `${fmtMoney(monthlyNeeded)}/mo to hit your target date` : "Target date has passed"}
                </div>
              ) : (
                <div style={{ marginBottom: 10 }} />
              )}

              {contributingId === g.id ? (
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    autoFocus
                    className="input"
                    style={{ flex: 1 }}
                    type="number"
                    value={amountDraft}
                    onChange={(e) => setAmountDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && submitContribution(g.id)}
                    placeholder="Amount"
                  />
                  <button onClick={() => submitContribution(g.id)} className="btn-primary" style={{ padding: "8px 12px" }}>Add</button>
                  <button onClick={() => { setContributingId(null); setAmountDraft(""); }} style={{ background: "none", border: "none", color: "var(--ink-muted)" }}>✕</button>
                </div>
              ) : (
                <button
                  onClick={() => setContributingId(g.id)}
                  style={{ width: "100%", padding: "8px 0", borderRadius: 6, fontSize: 13, fontWeight: 500, border: "none", background: "var(--bar)", color: "var(--forest)" }}
                >
                  + Add funds
                </button>
              )}
            </div>
          );
        })}
        {goals.length === 0 && <p style={{ color: "var(--ink-faint)" }}>No savings goals yet — create one above.</p>}
      </div>
    </div>
  );
}
