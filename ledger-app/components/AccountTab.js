"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/lib/AuthContext";

export default function AccountTab() {
  const { user, signOut } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState(null); // { type: "error" | "success", text }
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (newPassword.length < 6) {
      setStatus({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", text: "Passwords don't match." });
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({ type: "success", text: "Password updated." });
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Profile</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 24 }}>Manage your login</p>

      <div className="card" style={{ maxWidth: 420, marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 4 }}>
          Signed in as
        </div>
        <div style={{ fontSize: 15 }}>{user?.email}</div>
      </div>

      <div className="card" style={{ maxWidth: 420, marginBottom: 16 }}>
        <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 12 }}>Change password</h3>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 500 }}>
            New password
            <input
              className="input"
              type="password"
              minLength={6}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>
          <label style={{ fontSize: 13, fontWeight: 500 }}>
            Confirm new password
            <input
              className="input"
              type="password"
              minLength={6}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>

          {status && (
            <p style={{ fontSize: 13, margin: 0, color: status.type === "error" ? "var(--stamp)" : "var(--forest)" }}>
              {status.text}
            </p>
          )}

          <button className="btn-primary" type="submit" disabled={busy} style={{ alignSelf: "flex-start" }}>
            {busy ? "Updating…" : "Update password"}
          </button>
        </form>
      </div>

      <button
        onClick={signOut}
        className="btn-danger"
      >
        Sign out
      </button>
    </div>
  );
}
