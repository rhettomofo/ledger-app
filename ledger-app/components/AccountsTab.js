"use client";

import { useState } from "react";
import { fmtMoney, ACCOUNT_TYPES, computeAccountBalance } from "@/lib/constants";

const today = () => new Date().toISOString().slice(0, 10);

export default function AccountsTab({ accounts, transactions, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", type: ACCOUNT_TYPES[0], balance: "", balance_as_of: today() });
  const [confirmId, setConfirmId] = useState(null);
  const [editingAsOf, setEditingAsOf] = useState(null);
  const [editingStart, setEditingStart] = useState(null);
  const [draft, setDraft] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const val = parseFloat(form.balance);
    if (!form.name.trim() || Number.isNaN(val)) return;
    onAdd({ name: form.name.trim(), type: form.type, balance: val, balance_as_of: form.balance_as_of || today() });
    setForm({ name: "", type: ACCOUNT_TYPES[0], balance: "", balance_as_of: today() });
    setShowForm(false);
  };

  const startEditStart = (a) => { setEditingStart(a.id); setDraft(String(a.balance)); };
  const commitStart = (id) => {
    const val = parseFloat(draft);
    if (!Number.isNaN(val)) onUpdate(id, { balance: val });
    setEditingStart(null);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Accounts</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>Your checking, savings, and card accounts</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ Add account"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card" style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ fontSize: 13 }}>
            Name
            <input className="input" style={{ display: "block", marginTop: 4 }} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Chase Checking •••1234" required />
          </label>
          <label style={{ fontSize: 13 }}>
            Type
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 13 }}>
            Starting balance
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.balance} onChange={(e) => setForm((f) => ({ ...f, balance: e.target.value }))} placeholder="0.00" required />
          </label>
          <label style={{ fontSize: 13 }}>
            As of
            <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={form.balance_as_of} onChange={(e) => setForm((f) => ({ ...f, balance_as_of: e.target.value }))} />
          </label>
          <button className="btn-primary" type="submit">Save</button>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", width: "100%", margin: 0 }}>
            Enter your balance as of a specific date (e.g. Jan 1). The app will automatically add up every transaction
            from that date forward to keep the balance current — you won&apos;t need to update it by hand again.
          </p>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {accounts.map((a) => {
          const liveBalance = computeAccountBalance(a, transactions);
          return (
            <div key={a.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <input
                    className="input"
                    style={{ border: "none", background: "transparent", padding: 0, fontWeight: 500, fontSize: 14 }}
                    defaultValue={a.name}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== a.name && onUpdate(a.id, { name: e.target.value.trim() })}
                  />
                  <select
                    className="input"
                    style={{ border: "none", background: "transparent", padding: 0, fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}
                    value={a.type}
                    onChange={(e) => onUpdate(a.id, { type: e.target.value })}
                  >
                    {ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                {confirmId === a.id ? (
                  <div style={{ display: "flex", gap: 4 }}>
                    <button className="btn-danger" onClick={() => { onDelete(a.id); setConfirmId(null); }}>Delete</button>
                    <button onClick={() => setConfirmId(null)} style={{ background: "none", border: "none", fontSize: 12, color: "var(--ink-muted)" }}>Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmId(a.id)} style={{ background: "none", border: "none", color: "var(--stamp)", fontSize: 12 }}>Delete</button>
                )}
              </div>

              <div style={{ fontSize: 11, color: "var(--ink-muted)", textTransform: "uppercase", fontWeight: 500, marginTop: 12 }}>Current balance</div>
              <div className="font-mono" style={{ fontSize: 22, marginTop: 2, color: liveBalance < 0 ? "var(--stamp)" : "var(--ink)" }}>
                {fmtMoney(liveBalance)}
              </div>

              <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line)", fontSize: 12, color: "var(--ink-muted)" }}>
                Starting balance{" "}
                {editingStart === a.id ? (
                  <input
                    autoFocus
                    className="input font-mono"
                    style={{ width: 90, padding: "2px 6px", display: "inline-block" }}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commitStart(a.id)}
                    onKeyDown={(e) => e.key === "Enter" && commitStart(a.id)}
                  />
                ) : (
                  <button onClick={() => startEditStart(a)} className="font-mono" style={{ background: "none", border: "none", textDecoration: "underline dotted", color: "var(--ink-muted)" }}>
                    {fmtMoney(a.balance)}
                  </button>
                )}
                {" as of "}
                {editingAsOf === a.id ? (
                  <input
                    autoFocus
                    type="date"
                    className="input"
                    style={{ padding: "2px 6px", display: "inline-block" }}
                    defaultValue={a.balance_as_of ? a.balance_as_of.slice(0, 10) : today()}
                    onBlur={(e) => { onUpdate(a.id, { balance_as_of: e.target.value }); setEditingAsOf(null); }}
                  />
                ) : (
                  <button onClick={() => setEditingAsOf(a.id)} style={{ background: "none", border: "none", textDecoration: "underline dotted", color: "var(--ink-muted)" }}>
                    {a.balance_as_of ? a.balance_as_of.slice(0, 10) : "—"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {accounts.length === 0 && <p style={{ color: "var(--ink-faint)" }}>No accounts yet — add one above.</p>}
      </div>
    </div>
  );
}
