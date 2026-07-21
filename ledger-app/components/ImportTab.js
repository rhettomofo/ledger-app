"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";
import { fmtMoney, guessCategory, findLikelyDuplicate, findField, COLUMN_ALIASES, BANK_CATEGORY_MAP, findCategoryFromRules, findTransferMatch } from "@/lib/constants";

export default function ImportTab({ transactions, accounts, categoryNames, categoryColors, onImport, onImportTransferRow, onLearnRule, merchantRules }) {
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [targetAccount, setTargetAccount] = useState(accounts[0]?.name || "");
  const [flipSigns, setFlipSigns] = useState(false);
  const [busy, setBusy] = useState(false);
  const [usedIndicatorColumn, setUsedIndicatorColumn] = useState(false);
  const inputRef = useRef(null);

  const handleFile = (file) => {
    setError("");
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          let usedIndicator = false;

          const parsed = results.data.map((r, i) => {
            const dateRaw = findField(r, COLUMN_ALIASES.date);
            const desc = findField(r, COLUMN_ALIASES.description);
            const amtRaw = findField(r, COLUMN_ALIASES.amount);
            const indicatorRaw = findField(r, COLUMN_ALIASES.indicator);
            const bankCategoryRaw = findField(r, COLUMN_ALIASES.category);

            if (!dateRaw || !desc || amtRaw === undefined) {
              throw new Error(`Row ${i + 2} is missing a required column (need a date, description, and amount).`);
            }
            const d = new Date(dateRaw);
            if (Number.isNaN(d.getTime())) throw new Error(`Row ${i + 2} has an unreadable date: "${dateRaw}"`);

            let amount = parseFloat(String(amtRaw).replace(/[^0-9.-]/g, ""));
            if (Number.isNaN(amount)) throw new Error(`Row ${i + 2} has an unreadable amount: "${amtRaw}"`);

            if (indicatorRaw && /credit/i.test(indicatorRaw)) {
              amount = Math.abs(amount);
              usedIndicator = true;
            } else if (indicatorRaw && /debit/i.test(indicatorRaw)) {
              amount = -Math.abs(amount);
              usedIndicator = true;
            } else if (flipSigns) {
              amount = -amount;
            }

            let category = null;
            let fromMemory = false;
            const remembered = findCategoryFromRules(desc, merchantRules);
            if (remembered && categoryNames.includes(remembered)) {
              category = remembered;
              fromMemory = true;
            }
            if (!category && bankCategoryRaw && bankCategoryRaw.trim().toLowerCase() !== "uncategorized") {
              const mapped = BANK_CATEGORY_MAP[bankCategoryRaw.trim().toLowerCase()];
              if (mapped && categoryNames.includes(mapped)) category = mapped;
            }
            if (!category) category = guessCategory(desc);

            return {
              date: d.toISOString().slice(0, 10),
              description: desc,
              amount,
              category,
              fromMemory,
              account: targetAccount,
              otherAccount: "",
            };
          });

          const withDupeFlags = parsed.map((row, idx) => {
            const matchInExisting = findLikelyDuplicate(row, transactions);
            const matchInBatch = matchInExisting ? null : findLikelyDuplicate(row, parsed.filter((_, j) => j !== idx));
            const match = matchInExisting || matchInBatch;
            return {
              ...row,
              isDuplicate: !!match,
              duplicateOf: match ? { date: match.date, description: match.description } : null,
              excluded: false,
            };
          });

          setRows(withDupeFlags);
          setFileName(file.name);
          setUsedIndicatorColumn(usedIndicator);
        } catch (e) {
          setError(e.message);
          setRows(null);
        }
      },
      error: (err) => setError(err.message),
    });
  };

  const updateRowCategory = (idx, cat) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, category: cat, fromMemory: false } : r)));
  const updateRowOtherAccount = (idx, acc) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, otherAccount: acc } : r)));
  const removeRow = (idx) => setRows((prev) => prev.filter((_, i) => i !== idx));
  const toggleExclude = (idx) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, excluded: !r.excluded } : r)));
  const excludeAllFlagged = () => setRows((prev) => prev.map((r) => (r.isDuplicate ? { ...r, excluded: true } : r)));

  const duplicateCount = rows ? rows.filter((r) => r.isDuplicate).length : 0;
  const includedCount = rows ? rows.filter((r) => !r.excluded).length : 0;

  const confirmImport = async () => {
    setBusy(true);
    const included = rows.filter((r) => !r.excluded);
    const transferRows = included.filter((r) => r.category === "Transfer");
    const normalRows = included.filter((r) => r.category !== "Transfer");

    const missingAccount = transferRows.find((r) => !r.otherAccount);
    if (missingAccount) {
      setError(`Pick the other account for the transfer row "${missingAccount.description}" before importing.`);
      setBusy(false);
      return;
    }

    let hadError = false;
    if (normalRows.length > 0) {
      const toImport = normalRows.map(({ isDuplicate, duplicateOf, excluded, otherAccount, fromMemory, ...r }) => r);
      const { error } = await onImport(toImport);
      if (error) hadError = true;
      else if (onLearnRule) {
        const worthLearning = normalRows.filter((r) => !r.fromMemory && r.category !== "Other");
        await Promise.all(worthLearning.map((r) => onLearnRule(r.description, r.category)));
      }
    }
    for (const r of transferRows) {
      const match = findTransferMatch({ id: null, date: r.date, amount: r.amount, account: r.account }, transactions);
      await onImportTransferRow(
        { date: r.date, description: r.description, category: "Transfer", amount: r.amount, account: r.account, otherAccount: r.otherAccount },
        match
      );
    }

    setBusy(false);
    if (!hadError) {
      setRows(null);
      setFileName("");
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const sampleCsv = `Date,Description,Amount,Category
2026-07-14,Family Foods Warehouse,-142.30,Groceries
2026-07-13,Pizza Corner,-31.75,Dining
2026-07-12,Shell Fuel,-48.00,Transport
`;

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Import CSV</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 20 }}>
        Bring in transactions exported from your bank or credit card. Categories you&apos;ve corrected before are remembered and applied automatically.
      </p>

      {error && (
        <div className="card" style={{ background: "var(--stamp-bg)", color: "var(--stamp)", marginBottom: 16, border: "none" }}>
          {error}
        </div>
      )}

      {!rows && (
        <>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "flex-end" }}>
            <label style={{ fontSize: 13 }}>
              Import into account
              <select className="input" style={{ display: "block", marginTop: 4 }} value={targetAccount} onChange={(e) => setTargetAccount(e.target.value)}>
                {accounts.map((a) => <option key={a.id}>{a.name}</option>)}
              </select>
            </label>
            <label className="card" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, padding: "8px 12px" }}>
              <input type="checkbox" checked={flipSigns} onChange={(e) => setFlipSigns(e.target.checked)} />
              This file shows charges as positive amounts (typical for credit cards)
            </label>
          </div>

          <div
            className="card"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
            style={{ border: "2px dashed var(--line)", padding: 40, textAlign: "center" }}
          >
            <p style={{ fontSize: 14, fontWeight: 500, margin: "0 0 6px" }}>Drag a .csv file here, or</p>
            <button onClick={() => inputRef.current?.click()} style={{ background: "none", border: "none", color: "var(--forest)", textDecoration: "underline", fontSize: 14 }}>
              browse your files
            </button>
            <input ref={inputRef} type="file" accept=".csv" style={{ display: "none" }} onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])} />
            <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 16, maxWidth: 380, marginLeft: "auto", marginRight: "auto" }}>
              Expected columns: <span className="font-mono">Date, Description, Amount</span>, and an optional <span className="font-mono">Category</span>.
            </p>
            <details style={{ marginTop: 12, fontSize: 12, color: "var(--ink-muted)" }}>
              <summary style={{ cursor: "pointer", color: "var(--gold)" }}>View a sample CSV</summary>
              <pre style={{ textAlign: "left", background: "var(--paper)", padding: 10, borderRadius: 6, marginTop: 8, fontSize: 11, overflowX: "auto" }}>{sampleCsv}</pre>
            </details>
          </div>
        </>
      )}

      {rows && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, flexWrap: "wrap", gap: 8 }}>
            <p style={{ fontSize: 14, margin: 0 }}>
              <strong>{fileName}</strong> — {rows.length} row{rows.length === 1 ? "" : "s"} parsed for <strong>{targetAccount}</strong>
            </p>
            <button onClick={() => { setRows(null); setFileName(""); setUsedIndicatorColumn(false); }} style={{ background: "none", border: "none", fontSize: 12, color: "var(--ink-muted)", textDecoration: "underline" }}>
              Cancel
            </button>
          </div>
          {usedIndicatorColumn && (
            <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 0, marginBottom: 12 }}>
              Detected a Credit/Debit column in this file and used it to set amounts automatically — the checkbox above wasn't needed.
            </p>
          )}
          {!usedIndicatorColumn && <div style={{ marginBottom: 12 }} />}

          {duplicateCount > 0 && (
            <div className="card" style={{ background: "var(--stamp-bg)", color: "var(--stamp)", marginBottom: 12, border: "none", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontSize: 13 }}>
                {duplicateCount} row{duplicateCount === 1 ? "" : "s"} look{duplicateCount === 1 ? "s" : ""} like they're already on record.
              </span>
              <button onClick={excludeAllFlagged} className="btn-danger">Exclude all flagged</button>
            </div>
          )}

          <div className="card" style={{ padding: 0, overflowX: "auto", marginBottom: 16 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 640 }}>
              <thead>
                <tr style={{ background: "var(--forest-dark)", color: "#fff", textAlign: "left" }}>
                  <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Date</th>
                  <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Description</th>
                  <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase" }}>Category</th>
                  <th style={{ padding: "8px 12px", fontSize: 11, textTransform: "uppercase", textAlign: "right" }}>Amount</th>
                  <th></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} style={{ borderTop: "1px solid var(--line)", background: r.excluded ? "var(--stamp-bg)" : "transparent", opacity: r.excluded ? 0.6 : 1 }}>
                    <td className="font-mono" style={{ padding: "8px 12px", fontSize: 12, color: "var(--ink-muted)" }}>{r.date}</td>
                    <td style={{ padding: "8px 12px" }}>
                      <div style={{ textDecoration: r.excluded ? "line-through" : "none" }}>{r.description}</div>
                      {r.isDuplicate && (
                        <div style={{ fontSize: 11, color: "var(--stamp)", marginTop: 2 }}>
                          Possible duplicate of {r.duplicateOf.date} · {r.duplicateOf.description}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      <select
                        className="badge"
                        style={{ border: "none", background: (r.category === "Transfer" ? "var(--forest)" : (categoryColors[r.category] || "#93A398")) + "22", color: r.category === "Transfer" ? "var(--forest)" : (categoryColors[r.category] || "#93A398") }}
                        value={r.category}
                        onChange={(e) => updateRowCategory(i, e.target.value)}
                      >
                        {[...categoryNames, "Transfer"].map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      {r.fromMemory && (
                        <div style={{ fontSize: 10, color: "var(--gold)", marginTop: 2 }}>remembered</div>
                      )}
                      {r.category === "Transfer" && (
                        <select
                          className="input"
                          style={{ display: "block", marginTop: 4, fontSize: 11, padding: "2px 6px" }}
                          value={r.otherAccount}
                          onChange={(e) => updateRowOtherAccount(i, e.target.value)}
                        >
                          <option value="">With which account?</option>
                          {accounts.filter((a) => a.name !== r.account).map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="font-mono" style={{ padding: "8px 12px", textAlign: "right", color: r.amount < 0 ? "var(--ink)" : "var(--gold)" }}>
                      {fmtMoney(r.amount, { forceSign: true })}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>
                      {r.isDuplicate && (
                        <button
                          onClick={() => toggleExclude(i)}
                          style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, border: "none", fontWeight: 500, background: r.excluded ? "var(--bar)" : "var(--stamp)", color: r.excluded ? "var(--forest)" : "#fff" }}
                        >
                          {r.excluded ? "Excluded" : "Exclude"}
                        </button>
                      )}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>
                      <button onClick={() => removeRow(i)} style={{ background: "none", border: "none", color: "var(--stamp)", fontSize: 12 }}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button className="btn-primary" onClick={confirmImport} disabled={includedCount === 0 || busy}>
            {busy ? "Importing…" : `Confirm import (${includedCount}${includedCount !== rows.length ? ` of ${rows.length}` : ""})`}
          </button>
        </div>
      )}
    </div>
  );
}
