"use client";

import { useEffect, useState } from "react";
import { fmtMoney, NEW_CATEGORY_COLOR_CHOICES, findTransferMatch, findMatchingTransactions } from "@/lib/constants";

function firstOfThisMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function toISO(d) {
  return d.toISOString().slice(0, 10);
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISO(d);
}

const DATE_PRESETS = {
  thisMonth: { label: "This month", range: () => [firstOfThisMonth(), todayStr()] },
  lastMonth: {
    label: "Last month",
    range: () => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const to = new Date(now.getFullYear(), now.getMonth(), 0);
      return [toISO(from), toISO(to)];
    },
  },
  last30: { label: "Last 30 days", range: () => [daysAgo(30), todayStr()] },
  last90: { label: "Last 90 days", range: () => [daysAgo(90), todayStr()] },
  thisYear: {
    label: "This year",
    range: () => [toISO(new Date(new Date().getFullYear(), 0, 1)), todayStr()],
  },
  allTime: { label: "All time", range: () => ["", ""] },
  custom: { label: "Custom range", range: null },
};

export default function TransactionsTab({
  transactions, accounts, categoryNames, categoryColors,
  onAdd, onAddTransfer, onDelete, onUpdateCategory, onConvertToTransfer, onLinkTransfer, onAddCategory,
  onBulkUpdateCategory, settings,
  monthJump, onMonthJumpConsumed,
  idFilter, onIdFilterConsumed, onShowMatches,
}) {
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  // accounts is already ordered oldest-first, so accounts[0] is whichever
  // account was created first — used as the default filter.
  const [accountFilter, setAccountFilter] = useState(monthJump ? "All" : (accounts[0]?.name || "All"));
  const [categoryFilter, setCategoryFilter] = useState(monthJump?.category || "All");
  const [typeFilter, setTypeFilter] = useState(monthJump?.type || "All");
  const [datePreset, setDatePreset] = useState(monthJump ? "custom" : "thisMonth");
  const [dateFrom, setDateFrom] = useState(monthJump ? monthJump.from : firstOfThisMonth());
  const [dateTo, setDateTo] = useState(monthJump ? monthJump.to : todayStr());

  // If we arrived here via "click a month" on Overview, apply it once, then
  // tell the parent it's been used — so a plain nav-click into Transactions
  // later on doesn't get stuck reapplying an old jump.
  useEffect(() => {
    if (monthJump && onMonthJumpConsumed) onMonthJumpConsumed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An active idFilter (from "Show transactions" on a bulk-recategorize
  // prompt) overrides every other filter while it's on screen. Clear it
  // in the parent when leaving this tab, so coming back later starts
  // fresh instead of silently re-showing an old, possibly stale list.
  useEffect(() => {
    return () => { if (idFilter && onIdFilterConsumed) onIdFilterConsumed(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    description: "",
    category: categoryNames[0] || "Other",
    otherAccount: "",
    amount: "",
    type: "expense",
    account: accounts[0]?.name || "",
  });

  const otherAccountsForForm = accounts.filter((a) => a.name !== form.account);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(NEW_CATEGORY_COLOR_CHOICES[0]);

  const applyPreset = (key) => {
    setDatePreset(key);
    const [from, to] = DATE_PRESETS[key].range();
    setDateFrom(from);
    setDateTo(to);
  };
  const editDateFrom = (value) => { setDateFrom(value); setDatePreset("custom"); };
  const editDateTo = (value) => { setDateTo(value); setDatePreset("custom"); };

  const filtered = idFilter
    ? transactions.filter((t) => idFilter.ids.includes(t.id))
    : transactions.filter((t) => {
        const q = query.trim().toLowerCase();
        const matchesQuery = !q || t.description.toLowerCase().includes(q) || String(t.amount).includes(q);
        const matchesAccount = accountFilter === "All" || t.account === accountFilter;
        const matchesCategory = categoryFilter === "All" || t.category === categoryFilter;
        const matchesType =
          typeFilter === "All" ? true :
          typeFilter === "income" ? (!t.is_transfer && Number(t.amount) > 0) :
          (!t.is_transfer && Number(t.amount) < 0);
        const matchesFrom = !dateFrom || t.date >= dateFrom;
        const matchesTo = !dateTo || t.date <= dateTo;
        return matchesQuery && matchesAccount && matchesCategory && matchesType && matchesFrom && matchesTo;
      });

  const submit = (e) => {
    e.preventDefault();
    const val = Math.abs(parseFloat(form.amount));
    if (Number.isNaN(val)) return;

    if (form.category === "Transfer") {
      if (!form.otherAccount || form.otherAccount === form.account) return;
      onAddTransfer({
        account: form.account,
        otherAccount: form.otherAccount,
        amount: form.type === "expense" ? -val : val,
        date: form.date,
        note: form.description,
      });
    } else {
      if (!form.description.trim()) return;
      onAdd({
        date: form.date,
        description: form.description.trim(),
        category: form.type === "income" ? "Income" : form.category,
        amount: form.type === "income" ? val : -val,
        account: form.account,
      });
    }
    setForm((f) => ({ ...f, description: "", amount: "", otherAccount: "" }));
    setShowForm(false);
  };

  const categoryOptionsFor = (type) => {
    const base = type === "income" ? ["Income"] : categoryNames.filter((c) => c !== "Income");
    return [...base, "Transfer"];
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Transactions</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>
            Showing {filtered.length} of {transactions.length} entries
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ Add transaction"}
        </button>
      </div>

      {idFilter && (
        <div className="card" style={{ background: "var(--gold-bg)", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13 }}>
            Showing only the {idFilter.ids.length} transaction{idFilter.ids.length === 1 ? "" : "s"} {idFilter.label} — every other filter is ignored while this is on.
          </span>
          <button onClick={() => onIdFilterConsumed()} style={{ fontSize: 12, background: "none", border: "1px solid var(--line)", borderRadius: 4, padding: "4px 10px", color: "var(--ink-muted)" }}>
            Clear
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="card" style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ fontSize: 13 }}>
            Type
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, category: e.target.value === "income" ? "Income" : (categoryNames[0] || "Other") }))}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>

          {form.category !== "Transfer" && (
            <label style={{ fontSize: 13 }}>
              Description
              <input className="input" style={{ display: "block", marginTop: 4 }} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
            </label>
          )}

          <label style={{ fontSize: 13 }}>
            Amount
            <input className="input" style={{ display: "block", marginTop: 4 }} type="number" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required />
          </label>
          <label style={{ fontSize: 13 }}>
            Date
            <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </label>
          <label style={{ fontSize: 13 }}>
            Category
            <select
              className="input"
              style={{ display: "block", marginTop: 4 }}
              value={form.category}
              onChange={(e) => {
                if (e.target.value === "__new__") { setShowNewCategory(true); return; }
                setForm((f) => ({ ...f, category: e.target.value }));
              }}
            >
              {categoryOptionsFor(form.type).map((c) => <option key={c}>{c}</option>)}
              <option value="__new__">+ New category…</option>
            </select>
          </label>

          {showNewCategory && (
            <div className="card" style={{ width: "100%", padding: 12 }}>
              <label style={{ fontSize: 13, display: "block", marginBottom: 8 }}>
                New category name
                <input
                  autoFocus
                  className="input"
                  style={{ display: "block", width: "100%", marginTop: 4 }}
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Pet Care"
                />
              </label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                {NEW_CATEGORY_COLOR_CHOICES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCatColor(c)}
                    style={{
                      width: 20, height: 20, borderRadius: "50%", background: c,
                      border: newCatColor === c ? "2px solid var(--ink)" : "2px solid transparent",
                      boxShadow: newCatColor === c ? "0 0 0 2px var(--paper-raised)" : "none",
                    }}
                    aria-label={c}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: "6px 12px", fontSize: 13 }}
                  onClick={() => {
                    if (!newCatName.trim()) return;
                    onAddCategory(newCatName.trim(), newCatColor);
                    setForm((f) => ({ ...f, category: newCatName.trim() }));
                    setNewCatName("");
                    setShowNewCategory(false);
                  }}
                >
                  Create category
                </button>
                <button type="button" onClick={() => setShowNewCategory(false)} style={{ background: "none", border: "none", color: "var(--ink-muted)", fontSize: 13 }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <label style={{ fontSize: 13 }}>
            Account
            <select className="input" style={{ display: "block", marginTop: 4 }} value={form.account} onChange={(e) => setForm((f) => ({ ...f, account: e.target.value, otherAccount: "" }))}>
              {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
            </select>
          </label>

          {form.category === "Transfer" && (
            <label style={{ fontSize: 13 }}>
              {form.type === "expense" ? "To account" : "From account"}
              <select className="input" style={{ display: "block", marginTop: 4 }} value={form.otherAccount} onChange={(e) => setForm((f) => ({ ...f, otherAccount: e.target.value }))} required>
                <option value="" disabled>Choose an account…</option>
                {otherAccountsForForm.map((a) => <option key={a.id}>{a.name}</option>)}
              </select>
            </label>
          )}

          <button className="btn-primary" type="submit">Save</button>

          {form.category === "Transfer" && otherAccountsForForm.length === 0 && (
            <p style={{ fontSize: 12, color: "var(--stamp)", width: "100%", margin: 0 }}>
              You need at least one other account to record a transfer — add one on the Accounts tab first.
            </p>
          )}
          {form.category === "Transfer" && (
            <p style={{ fontSize: 12, color: "var(--ink-muted)", width: "100%", margin: 0 }}>
              This won&apos;t count as spending or income — it&apos;s your own money moving between your own accounts.
            </p>
          )}
        </form>
      )}

      <div className="card" style={{ marginBottom: 12, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ fontSize: 13, flex: 1, minWidth: 200 }}>
          Search
          <input
            className="input"
            placeholder="Description or amount..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ display: "block", width: "100%", marginTop: 4 }}
          />
        </label>
        <label style={{ fontSize: 13 }}>
          Account
          <select className="input" style={{ display: "block", marginTop: 4 }} value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
            <option value="All">All accounts</option>
            {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          Category
          <select className="input" style={{ display: "block", marginTop: 4 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All categories</option>
            {[...categoryNames, "Transfer"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          Type
          <select className="input" style={{ display: "block", marginTop: 4 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">Income & expense</option>
            <option value="income">Income only</option>
            <option value="expense">Expense only</option>
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          Date range
          <select className="input" style={{ display: "block", marginTop: 4 }} value={datePreset} onChange={(e) => applyPreset(e.target.value)}>
            {Object.entries(DATE_PRESETS).filter(([k]) => k !== "custom").map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
            {datePreset === "custom" && <option value="custom">Custom range</option>}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          From
          <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={dateFrom} onChange={(e) => editDateFrom(e.target.value)} />
        </label>
        <label style={{ fontSize: 13 }}>
          To
          <input className="input" style={{ display: "block", marginTop: 4 }} type="date" value={dateTo} onChange={(e) => editDateTo(e.target.value)} />
        </label>
      </div>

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
              <TransactionRow
                key={t.id}
                t={t}
                accounts={accounts}
                categoryNames={categoryNames}
                categoryColors={categoryColors}
                onDelete={onDelete}
                onUpdateCategory={onUpdateCategory}
                onConvertToTransfer={onConvertToTransfer}
                onLinkTransfer={onLinkTransfer}
                onBulkUpdateCategory={onBulkUpdateCategory}
                onShowMatches={onShowMatches}
                settings={settings}
                allTransactions={transactions}
              />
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

function TransactionRow({ t, accounts, categoryNames, categoryColors, onDelete, onUpdateCategory, onConvertToTransfer, onLinkTransfer, onBulkUpdateCategory, onShowMatches, settings, allTransactions }) {
  const [editingCategory, setEditingCategory] = useState(false);
  const [pickingAccount, setPickingAccount] = useState(false);
  const [otherAccount, setOtherAccount] = useState("");
  const [suggestedMatch, setSuggestedMatch] = useState(null);
  const [bulkPrompt, setBulkPrompt] = useState(null);

  const otherAccounts = accounts.filter((a) => a.name !== t.account);

  const handleCategoryChange = (value) => {
    if (value === "Transfer") {
      setEditingCategory(false);
      const match = findTransferMatch(t, allTransactions);
      if (match) {
        setSuggestedMatch(match);
      } else {
        setPickingAccount(true);
        setOtherAccount(otherAccounts[0]?.name || "");
      }
    } else {
      onUpdateCategory(t.id, value);
      setEditingCategory(false);
      if (settings?.suggest_bulk_categorize) {
        const matches = findMatchingTransactions(t.description, allTransactions, t.id);
        if (matches.length > 0) setBulkPrompt({ category: value, matches });
      }
    }
  };

  const confirmBulkApply = () => {
    onBulkUpdateCategory(bulkPrompt.matches.map((m) => m.id), bulkPrompt.category);
    setBulkPrompt(null);
  };

  const confirmTransfer = () => {
    if (!otherAccount) return;
    onConvertToTransfer(t, otherAccount);
    setPickingAccount(false);
  };

  const confirmLinkMatch = () => {
    onLinkTransfer(t, suggestedMatch);
    setSuggestedMatch(null);
  };

  return (
    <>
    <tr style={{ borderTop: "1px solid var(--line)", background: t.is_transfer ? "var(--bar)" : "transparent" }}>
      <td className="font-mono" style={{ padding: "8px 12px", fontSize: 12, color: "var(--ink-muted)" }}>{t.date}</td>
      <td style={{ padding: "8px 12px" }}>{t.description}</td>
      <td style={{ padding: "8px 12px" }}>
        {t.is_transfer ? (
          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: "var(--forest)22", color: "var(--forest)", fontWeight: 500 }}>
            ⇄ Transfer
          </span>
        ) : suggestedMatch ? (
          <div style={{ fontSize: 11, maxWidth: 260 }}>
            <div style={{ color: "var(--ink-muted)", marginBottom: 4 }}>
              Found a match: <strong>{suggestedMatch.description}</strong> on {suggestedMatch.date} · {suggestedMatch.account} ({fmtMoney(suggestedMatch.amount, { forceSign: true })})
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={confirmLinkMatch} style={{ fontSize: 11, background: "var(--forest)", color: "#fff", border: "none", borderRadius: 4, padding: "3px 8px" }}>
                Link as transfer
              </button>
              <button
                onClick={() => { setSuggestedMatch(null); setPickingAccount(true); setOtherAccount(otherAccounts[0]?.name || ""); }}
                style={{ fontSize: 11, background: "none", border: "1px solid var(--line)", borderRadius: 4, padding: "3px 8px", color: "var(--ink-muted)" }}
              >
                Not a match
              </button>
            </div>
          </div>
        ) : pickingAccount ? (
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <select className="input" style={{ fontSize: 12, padding: "2px 6px" }} value={otherAccount} onChange={(e) => setOtherAccount(e.target.value)}>
              {otherAccounts.length === 0 && <option value="">No other accounts</option>}
              {otherAccounts.map((a) => <option key={a.id}>{a.name}</option>)}
            </select>
            <button onClick={confirmTransfer} disabled={!otherAccount} style={{ fontSize: 11, background: "var(--forest)", color: "#fff", border: "none", borderRadius: 4, padding: "2px 8px" }}>OK</button>
            <button onClick={() => setPickingAccount(false)} style={{ fontSize: 11, background: "none", border: "none", color: "var(--ink-muted)" }}>✕</button>
          </div>
        ) : editingCategory ? (
          <select
            autoFocus
            value={t.category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            onBlur={() => setEditingCategory(false)}
            style={{
              fontSize: 11,
              padding: "2px 20px 2px 8px",
              borderRadius: 20,
              border: "1px solid var(--line)",
              background: (categoryColors[t.category] || "#93A398") + "22",
              color: categoryColors[t.category] || "#93A398",
              fontWeight: 500,
              fontFamily: "inherit",
              lineHeight: "16px",
            }}
          >
            {[...categoryNames.filter((c) => c !== "Income" || t.category === "Income"), "Transfer"].map((c) => <option key={c}>{c}</option>)}
          </select>
        ) : (
          <button
            onClick={() => setEditingCategory(true)}
            style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: (categoryColors[t.category] || "#93A398") + "22", color: categoryColors[t.category] || "#93A398", border: "none", fontWeight: 500 }}
          >
            {t.category}
          </button>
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
    {bulkPrompt && (
      <tr style={{ background: "var(--gold-bg)" }}>
        <td colSpan={6} style={{ padding: "8px 12px", fontSize: 12 }}>
          {(() => {
            const counts = {};
            bulkPrompt.matches.forEach((m) => { counts[m.category] = (counts[m.category] || 0) + 1; });
            const summary = Object.entries(counts).map(([c, n]) => `${c} (${n})`).join(", ");
            return (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span>
                  Found {bulkPrompt.matches.length} other transaction{bulkPrompt.matches.length === 1 ? "" : "s"} that look like the same vendor, currently: {summary}.
                  Apply <strong>{bulkPrompt.category}</strong> to all of them too?
                </span>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button onClick={confirmBulkApply} style={{ fontSize: 12, background: "var(--forest)", color: "#fff", border: "none", borderRadius: 4, padding: "4px 10px" }}>
                    Apply to all {bulkPrompt.matches.length}
                  </button>
                  <button
                    onClick={() => onShowMatches(bulkPrompt.matches.map((m) => m.id), `matched for "${t.description}"`)}
                    style={{ fontSize: 12, background: "none", border: "1px solid var(--line)", borderRadius: 4, padding: "4px 10px", color: "var(--forest)" }}
                  >
                    Show transactions
                  </button>
                  <button onClick={() => setBulkPrompt(null)} style={{ fontSize: 12, background: "none", border: "1px solid var(--line)", borderRadius: 4, padding: "4px 10px", color: "var(--ink-muted)" }}>
                    Skip
                  </button>
                </div>
              </div>
            );
          })()}
        </td>
      </tr>
    )}
    </>
  );
}
