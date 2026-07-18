"use client";

import { useAuth } from "@/lib/AuthContext";

const NAV = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "transactions", label: "Transactions" },
  { id: "budgets", label: "Budgets" },
  { id: "account", label: "Account" },
];

export default function Sidebar({ tab, setTab }) {
  const { user, signOut } = useAuth();

  return (
    <aside style={{ width: 220, flexShrink: 0, background: "var(--forest-dark)", display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <div style={{ padding: "20px 20px 8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="font-display" style={{ width: 32, height: 32, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 18, background: "var(--gold)", color: "var(--forest-dark)" }}>
            L
          </div>
          <span className="font-display" style={{ fontSize: 20, color: "#fff" }}>Ledger</span>
        </div>
        <p style={{ fontSize: 11, marginTop: 8, color: "rgba(255,255,255,0.4)", wordBreak: "break-all" }}>{user?.email}</p>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 4, padding: "8px 12px 24px" }}>
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            style={{
              display: "flex", alignItems: "center", padding: "10px 12px", borderRadius: 6,
              fontSize: 14, fontWeight: 500, border: "none", textAlign: "left",
              background: tab === n.id ? "var(--forest)" : "transparent",
              color: tab === n.id ? "#fff" : "rgba(255,255,255,0.62)",
            }}
          >
            {n.label}
          </button>
        ))}
      </nav>

      <div style={{ marginTop: "auto", padding: 16 }}>
        <button
          onClick={signOut}
          style={{ width: "100%", padding: "8px 12px", borderRadius: 6, fontSize: 13, fontWeight: 500, border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "rgba(255,255,255,0.7)" }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
