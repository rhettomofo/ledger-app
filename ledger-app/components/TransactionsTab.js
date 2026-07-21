"use client";

import { useState } from "react";
import { fmtMoney } from "@/lib/constants";

export default function TransactionsTab({ transactions, accounts, categoryNames, categoryColors, onAdd, onAddTransfer, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    description: "",
    category: categoryNames[0] || "Other",
    amount: "",
    type: "expense",
    account: accounts[0]?.name || "",
  });
  const [transferForm, setTransferForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    fromAccount: accounts[0]?.name || "",
    toAccount: accounts[1]?.name || accounts[0]?.name || "",
    amount: "",
    note: "",
  });

  const filtered = transactions.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return t.description.toLowerCase().includes(q) || String(t.amount).includes(q);
  });

  const submit = (e) => {
    e.preventDefault();
    const val = Math.abs(parseFloat(form.amount));
    if (!form.description.trim() || Number.isNaN(val)) return;
    onAdd({
      date: form.date,
      description: form.description.trim(),
      category: form.type === "income" ? "Income" : form.category,
      amount: form.type === "income" ? val : -val,
      account: form.account,
    });
    setForm((f) => ({ ...f, description: "", amount: "" }));
    setShowForm(false);
  };

  const submitTransfer = (e) => {
    e.preventDefault();
    const val = parseFloat(transferForm.amount);
    if (Number.isNaN(val) || val <= 0) return;
    if (transferForm.fromAccount === transferForm.toAccount) return;
    onAddTransfer({
      fromAccount: transferForm.fromAccount,
      toAccount: transferForm.toAccount,
      amount: val,
      date: transferForm.date,
      note: transferForm.note,
    });
    setTransferForm((f) => ({ ...f, amount: "", note: "" }));
    setShowTransferForm(false);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Transactions</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>{transactions.length} entries on record</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => { setShowTransferForm((s) => !s); setShowForm(false); }}
            style={{ padding: "10px 16px", borderRadius: 6, fontSize: 14, fontWeight: 500, border: "1px solid var(--line)", background: "var(--paper-raised)", color: "var(--forest)" }}
          >
            {showTransferForm ? "Cancel" : "⇄ Add transfer"}
          </button>
          <button className="btn-primary" onClick={() => { setShowForm((s) => !s); setShowTransferForm(false); }}>
            {showForm ? "Cancel" : "+ Add transaction"}
          </button>
        </div>
      </div>

      {showTransferForm && (
        <form onSubmit={submitTransfer} className="card" style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ fontSize: 13 }}>
            From account
            <select className="input" style={{ display: "block", marginTop: 4 }} value={transferForm.fromAccount} onChange={(e) => setTransferForm((f) => ({ ...f, fromAccount: e.target.value }))}>
              {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 13 }}>
            To account
            <select className="input" style={{ display: "block", marginTop: 4 }} value={transferForm.toAccount} onChange={(e) => setTransferForm((f) => ({ ...f, toAccount: e.target.value }))}>
              {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 13 }}>
            Amount
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={transferForm.amount} onChange={(e) => setTransferForm((f) => ({ ...f, amount: e.target.value }))} required />
          </label>
          <label style={{ fontSize: 13 }}>
            Date
            <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={transferForm.date} onChange={(e) => setTransferForm((f) => ({ ...f, date: e.target.value }))} />
          </label>
          <label style={{ fontSize: 13 }}>
            Note (optional)
            <input className="input" style={{ display: "block", marginTop: 4 }} value={transferForm.note} onChange={(e) => setTransferForm((f) => ({ ...f, note: e.target.value }))} placeholder="Transfer" />
          </label>
          <button className="btn-primary" type="submit">Save transfer</button>
          {transferForm.fromAccount === transferForm.toAccount && (
            <p style={{ fontSize: 12, color: "var(--stamp)", width: "100%", margin: 0 }}>Pick two different accounts.</p>
          )}
          <p style={{ fontSize: 12, color: "var(--ink-muted)", width: "100%", margin: 0 }}>
            Use this for things like paying a credit card from checking. It won&apos;t count as spending or income —
            it&apos;s just your own money moving between your own accounts.
          </p>
        </form>
      )}

      {showForm && (
        <form onSubmit={submit} className="card" style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ fontSize: 13 }}>
            Type
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label style={{ fontSize: 13 }}>
            Description
            <input className="input" style={{ display: "block", marginTop: 4 }} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
          </label>
          <label style={{ fontSize: 13 }}>
            Amount
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required />
          </label>
          <label style={{ fontSize: 13 }}>
            Date
            <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </label>
          {form.type === "expense" && (
            <label style={{ fontSize: 13 }}>
              Category
              <select className="input" style={{ display: "block", marginTop: 4 }} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {categoryNames.filter((c) => c !== "Income").map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          )}
          <label style={{ fontSize: 13 }}>
            Account
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.account} onChange={(e) => setForm((f) => ({ ...f, account: e.target.value }))}>
              {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
            </select>
          </label>
          <button className="btn-primary" type="submit">Save</button>
        </form>
      )}

      <input
        className="input"
        placeholder="Search description or amount..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: "100%", maxWidth: 320, marginBottom: 12 }}
      />

      <div className="card perforated-top" style={{ padding: 0, overflowX: "auto" }}>
       <div className="greenbar-faint">
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ background: "var(--forest-dark)", color: "#fff", textAlign: "left" }}>
              <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Date</th>
              <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Description</th>
              <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Category</th>
              <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Account</th>
              <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase", textAlign: "right" }}>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 200).map((t) => (
              <tr key={t.id} style={{ borderTop: "1px solid var(--line)", background: t.is_transfer ? "var(--bar)" : "transparent" }}>
                <td className="font-mono" style={{ padding: "8px 12px", fontSize: 12, color: "var(--ink-muted)" }}>{t.date}</td>
                <td style={{ padding: "8px 12px" }}>{t.description}</td>
                <td style={{ padding: "8px 12px" }}>
                  {t.is_transfer ? (
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: "var(--forest)" + "22", color: "var(--forest)", fontWeight: 500 }}>
                      ⇄ Transfer
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: (categoryColors[t.category] || "#93A398") + "22", color: categoryColors[t.category] || "#93A398" }}>
                      {t.category}
                    </span>
                  )}
                </td>
                <td style={{ padding: "8px 12px", fontSize: 12, color: "var(--ink-muted)" }}>{t.account}</td>
                <td className="font-mono" style={{ padding: "8px 12px", textAlign: "right", color: Number(t.amount) < 0 ? "var(--ink)" : "var(--gold)" }}>
                  {fmtMoney(t.amount, { forceSign: true })}
                </td>
                <td style={{ padding: "8px 12px", textAlign: "right" }}>
                  <button onClick={() => onDelete(t.id)} style={{ background: "none", border: "none", color: "var(--stamp)", fontSize: 12 }}>✕</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 24, textAlign: "center", color: "var(--ink-faint)" }}>No transactions match.</td></tr>
            )}
          </tbody>
        </table>
       </div>
      </div>
    </div>
  );
}
