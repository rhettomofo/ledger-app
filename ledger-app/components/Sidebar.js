"use client";

import { LayoutGrid, Wallet, Receipt, PiggyBank, UploadCloud, User, Target, Landmark } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "accounts", label: "Accounts", icon: Wallet },
  { id: "transactions", label: "Transactions", icon: Receipt },
  { id: "budgets", label: "Budgets", icon: PiggyBank },
  { id: "goals", label: "Savings Goals", icon: Target },
  { id: "assets", label: "Assets & Debts", icon: Landmark },
  { id: "import", label: "Import CSV", icon: UploadCloud },
  { id: "account", label: "Profile", icon: User },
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

      <div style={{ marginTop: "auto", padding: 16 }}>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.1)", marginBottom: 10 }}>
          Every dollar, entered by hand or wire.
        </div>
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
