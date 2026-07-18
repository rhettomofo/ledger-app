"use client";

import { useState } from "react";
import { fmtMoney, ACCOUNT_TYPES } from "@/lib/constants";

export default function AccountsTab({ accounts, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", type: ACCOUNT_TYPES[0], balance: "" });
  const [confirmId, setConfirmId] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    const val = parseFloat(form.balance);
    if (!form.name.trim() || Number.isNaN(val)) return;
    onAdd({ name: form.name.trim(), type: form.type, balance: val });
    setForm({ name: "", type: ACCOUNT_TYPES[0], balance: "" });
    setShowForm(false);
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
            Balance
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.balance} onChange={(e) => setForm((f) => ({ ...f, balance: e.target.value }))} placeholder="0.00" required />
          </label>
          <button className="btn-primary" type="submit">Save</button>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
        {accounts.map((a) => (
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
            <div className="font-mono" style={{ fontSize: 20, marginTop: 10, color: Number(a.balance) < 0 ? "var(--stamp)" : "var(--ink)" }}>
              {fmtMoney(a.balance)}
            </div>
          </div>
        ))}
        {accounts.length === 0 && <p style={{ color: "var(--ink-faint)" }}>No accounts yet — add one above.</p>}
      </div>
    </div>
  );
}
