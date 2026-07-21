"use client";

import { useState } from "react";
import {
  fmtMoney, ASSET_CATEGORIES, ASSET_CATEGORY_STYLE, LIABILITY_CATEGORIES, LIABILITY_CATEGORY_STYLE,
  CASH_LIKE_ACCOUNT_TYPES, DEBT_LIKE_ACCOUNT_TYPES, computeAccountBalance,
} from "@/lib/constants";

export default function AssetsTab({ accounts, transactions, assets, liabilities, onAddAsset, onUpdateAsset, onDeleteAsset, onAddLiability, onUpdateLiability, onDeleteLiability }) {
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [showLiabilityForm, setShowLiabilityForm] = useState(false);

  // Checking/savings/cash accounts show up here automatically, kept in
  // sync with their live running balance — no manual entry needed.
  const syncedAssets = accounts
    .filter((a) => CASH_LIKE_ACCOUNT_TYPES.includes(a.type))
    .map((a) => ({ id: `account-${a.id}`, name: a.name, category: a.type, value: computeAccountBalance(a, transactions), synced: true }));

  // Credit cards show up as debts the same way, using whatever they
  // currently owe (a positive balance there just means no debt to show).
  const syncedLiabilities = accounts
    .filter((a) => DEBT_LIKE_ACCOUNT_TYPES.includes(a.type))
    .map((a) => {
      const bal = computeAccountBalance(a, transactions);
      return { id: `account-${a.id}`, name: a.name, category: "Credit Card", value: Math.max(0, -bal), synced: true };
    });

  const allAssets = [...syncedAssets, ...assets];
  const allLiabilities = [...syncedLiabilities, ...liabilities];

  const totalAssets = allAssets.reduce((s, a) => s + Number(a.value), 0);
  const totalLiabilities = allLiabilities.reduce((s, l) => s + Number(l.value), 0);
  const netWorth = totalAssets - totalLiabilities;

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Assets & Debts</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 20 }}>
        What you own, what you owe, and the difference between them
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 8 }}>
        <StatCard label="Net worth" value={fmtMoney(netWorth)} tone="gold" />
        <StatCard label="Total assets" value={fmtMoney(totalAssets)} />
        <StatCard label="Total debts" value={fmtMoney(totalLiabilities)} tone="stamp" />
      </div>
      <p style={{ fontSize: 12, color: "var(--ink-faint)", marginBottom: 24 }}>
        Net worth = everything you own − everything you owe. Checking, savings, and cash accounts appear under Assets
        automatically, and credit cards appear under Debts automatically — both stay in sync with their live balance
        from the Accounts tab. Add anything else (a house, a car, a loan) below.
      </p>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h3 className="font-display" style={{ fontSize: 16, margin: 0 }}>Assets</h3>
        <button className="btn-primary" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => setShowAssetForm((s) => !s)}>
          {showAssetForm ? "Cancel" : "+ Add asset"}
        </button>
      </div>
      {showAssetForm && (
        <ValueForm
          categories={ASSET_CATEGORIES}
          nameLabel="Asset name"
          namePlaceholder="e.g. 2020 Subaru Outback"
          valueLabel="Current value"
          onSubmit={(v) => { onAddAsset(v); setShowAssetForm(false); }}
        />
      )}
      <ValueTable
        items={allAssets}
        categoryStyle={ASSET_CATEGORY_STYLE}
        onUpdate={onUpdateAsset}
        onDelete={onDeleteAsset}
        emptyText="No assets listed yet."
        nameHeader="Asset"
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "28px 0 10px" }}>
        <h3 className="font-display" style={{ fontSize: 16, margin: 0 }}>Debts</h3>
        <button className="btn-danger" onClick={() => setShowLiabilityForm((s) => !s)}>
          {showLiabilityForm ? "Cancel" : "+ Add debt"}
        </button>
      </div>
      {showLiabilityForm && (
        <ValueForm
          categories={LIABILITY_CATEGORIES}
          nameLabel="Debt name"
          namePlaceholder="e.g. Home Equity Line of Credit"
          valueLabel="Amount owed"
          onSubmit={(v) => { onAddLiability(v); setShowLiabilityForm(false); }}
        />
      )}
      <ValueTable
        items={allLiabilities}
        categoryStyle={LIABILITY_CATEGORY_STYLE}
        onUpdate={onUpdateLiability}
        onDelete={onDeleteLiability}
        emptyText="No debts listed. Nicely done, or add one to track."
        nameHeader="Debt"
      />
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const color = tone === "stamp" ? "var(--stamp)" : tone === "gold" ? "var(--gold)" : "var(--ink)";
  return (
    <div className="card">
      <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 6 }}>{label}</div>
      <div className="font-mono" style={{ fontSize: 20, fontWeight: 500, color }}>{value}</div>
    </div>
  );
}

function ValueForm({ categories, nameLabel, namePlaceholder, valueLabel, onSubmit }) {
  const [form, setForm] = useState({ name: "", category: categories[0], value: "" });

  const submit = (e) => {
    e.preventDefault();
    const val = parseFloat(form.value);
    if (!form.name.trim() || Number.isNaN(val)) return;
    onSubmit({ name: form.name.trim(), category: form.category, value: val });
  };

  return (
    <form onSubmit={submit} className="card" style={{ marginBottom: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
      <label style={{ fontSize: 13 }}>
        {nameLabel}
        <input className="input" style={{ display: "block", marginTop: 4 }} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={namePlaceholder} required />
      </label>
      <label style={{ fontSize: 13 }}>
        Category
        <select className="input" style={{ display: "block", marginTop: 4 }} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label style={{ fontSize: 13 }}>
        {valueLabel}
        <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} required />
      </label>
      <button className="btn-primary" type="submit">Save</button>
    </form>
  );
}

function ValueTable({ items, categoryStyle, onUpdate, onDelete, emptyText, nameHeader }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");

  const startEdit = (item) => { setEditingId(item.id); setDraft(String(item.value)); };
  const commit = (id) => {
    const val = parseFloat(draft);
    if (!Number.isNaN(val) && val >= 0) onUpdate(id, val);
    setEditingId(null);
  };

  return (
    <div className="card" style={{ padding: 0, overflowX: "auto", marginBottom: 8 }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 480 }}>
        <thead>
          <tr style={{ background: "var(--forest-dark)", color: "#fff", textAlign: "left" }}>
            <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>{nameHeader}</th>
            <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Category</th>
            <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase", textAlign: "right" }}>Value</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const color = categoryStyle[item.category] || "#93A398";
            return (
              <tr key={item.id} style={{ borderTop: "1px solid var(--line)" }}>
                <td style={{ padding: "8px 12px" }}>
                  {item.name}
                  {item.synced && (
                    <span style={{ fontSize: 10, marginLeft: 6, color: "var(--ink-faint)", fontStyle: "italic" }}>synced from Accounts</span>
                  )}
                </td>
                <td style={{ padding: "8px 12px" }}>
                  <span className="badge" style={{ background: color + "22", color }}>{item.category}</span>
                </td>
                <td className="font-mono" style={{ padding: "8px 12px", textAlign: "right", fontWeight: 500 }}>
                  {item.synced ? (
                    fmtMoney(item.value)
                  ) : editingId === item.id ? (
                    <input
                      autoFocus
                      className="input font-mono"
                      style={{ width: 100, textAlign: "right", padding: "2px 6px" }}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => commit(item.id)}
                      onKeyDown={(e) => e.key === "Enter" && commit(item.id)}
                    />
                  ) : (
                    <button onClick={() => startEdit(item)} style={{ background: "none", border: "none", textDecoration: "underline dotted", color: "var(--ink)", fontFamily: "inherit", fontWeight: 500 }}>
                      {fmtMoney(item.value)}
                    </button>
                  )}
                </td>
                <td style={{ padding: "8px 12px", textAlign: "right" }}>
                  {!item.synced && (
                    <button onClick={() => onDelete(item.id)} style={{ background: "none", border: "none", color: "var(--stamp)", fontSize: 12 }}>✕</button>
                  )}
                </td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr><td colSpan={4} style={{ padding: 20, textAlign: "center", color: "var(--ink-faint)" }}>{emptyText}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
