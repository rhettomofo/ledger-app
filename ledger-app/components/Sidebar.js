"use client";

import { LayoutGrid, Wallet, Receipt, PiggyBank, UploadCloud, Target, Landmark } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "accounts", label: "Accounts", icon: Wallet },
  { id: "transactions", label: "Transactions", icon: Receipt },
  { id: "budgets", label: "Budgets", icon: PiggyBank },
  { id: "goals", label: "Savings Goals", icon: Target },
  { id: "assets", label: "Assets & Debts", icon: Landmark },
  { id: "import", label: "Import CSV", icon: UploadCloud },
];

export default function Sidebar({ tab, setTab }) {
  const { user, signOut } = useAuth();
  const initial = (user?.email || "?")[0].toUpperCase();
  const profileActive = tab === "account";

  return (
    <aside style={{ width: 220, flexShrink: 0, background: "var(--forest-dark)", display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <div style={{ padding: "20px 20px 8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="font-display" style={{ width: 32, height: 32, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 18, background: "var(--gold)", color: "var(--forest-dark)" }}>
            L
          </div>
          <span className="font-display" style={{ fontSize: 20, color: "#fff" }}>Ledger</span>
        </div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 4, padding: "8px 12px 24px" }}>
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = tab === n.id;
          return (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 6,
                fontSize: 14, fontWeight: 500, border: "none", textAlign: "left",
                background: active ? "var(--forest)" : "transparent",
                color: active ? "#fff" : "rgba(255,255,255,0.62)",
              }}
            >
              <Icon size={16} strokeWidth={2} />
              {n.label}
            </button>
          );
        })}
      </nav>

      {/* Profile / account control, pinned to the bottom of the sidebar */}
      <div style={{ marginTop: "auto", padding: 12, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
        <button
          onClick={() => setTab("account")}
          style={{
            display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 10px", borderRadius: 6,
            border: "none", textAlign: "left", cursor: "pointer",
            background: profileActive ? "var(--forest)" : "transparent",
          }}
        >
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--gold)", color: "var(--forest-dark)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 13, flexShrink: 0 }}>
            {initial}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: profileActive ? "#fff" : "rgba(255,255,255,0.85)" }}>Profile</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user?.email}</div>
          </div>
        </button>
        <button
          onClick={signOut}
          style={{ width: "100%", marginTop: 6, padding: "6px 10px", borderRadius: 6, fontSize: 12, fontWeight: 500, border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "rgba(255,255,255,0.6)" }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
