"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/lib/AuthContext";

export default function AccountTab({ settings, onUpdateSetting }) {
  const { user } = useAuth();
  const [section, setSection] = useState("profile"); // "profile" | "settings"

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Profile</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 20 }}>Manage your login and preferences</p>

      <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "1px solid var(--line)" }}>
        {[{ id: "profile", label: "Profile" }, { id: "settings", label: "Settings" }].map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            style={{
              padding: "8px 16px", fontSize: 14, fontWeight: 500, border: "none", background: "none", cursor: "pointer",
              color: section === s.id ? "var(--forest)" : "var(--ink-muted)",
              borderBottom: section === s.id ? "2px solid var(--forest)" : "2px solid transparent",
              marginBottom: -1,
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === "profile" && <ProfileSection user={user} />}
      {section === "settings" && <SettingsSection settings={settings} onUpdateSetting={onUpdateSetting} />}
    </div>
  );
}

function ProfileSection({ user }) {
  const [name, setName] = useState(user?.user_metadata?.full_name || "");
  const [nameStatus, setNameStatus] = useState(null);
  const [nameBusy, setNameBusy] = useState(false);

  const [email, setEmail] = useState(user?.email || "");
  const [emailStatus, setEmailStatus] = useState(null);
  const [emailBusy, setEmailBusy] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwStatus, setPwStatus] = useState(null);
  const [pwBusy, setPwBusy] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    setNameStatus(null);
    setNameBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    setNameBusy(false);
    setNameStatus(error ? { type: "error", text: error.message } : { type: "success", text: "Name updated." });
  };

  const saveEmail = async (e) => {
    e.preventDefault();
    setEmailStatus(null);
    if (email.trim() === user?.email) return;
    setEmailBusy(true);
    const { error } = await supabase.auth.updateUser({ email: email.trim() });
    setEmailBusy(false);
    setEmailStatus(
      error
        ? { type: "error", text: error.message }
        : { type: "success", text: "Check both your old and new email inboxes to confirm this change." }
    );
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwStatus(null);
    if (newPassword.length < 6) { setPwStatus({ type: "error", text: "Password must be at least 6 characters." }); return; }
    if (newPassword !== confirmPassword) { setPwStatus({ type: "error", text: "Passwords don't match." }); return; }
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwBusy(false);
    if (error) setPwStatus({ type: "error", text: error.message });
    else { setPwStatus({ type: "success", text: "Password updated." }); setNewPassword(""); setConfirmPassword(""); }
  };

  return (
    <>
      <form onSubmit={saveName} className="card" style={{ maxWidth: 420, marginBottom: 16 }}>
        <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 12 }}>Name</h3>
        <input
          className="input"
          style={{ display: "block", width: "100%", marginBottom: 10 }}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
        />
        {nameStatus && <p style={{ fontSize: 13, margin: "0 0 10px", color: nameStatus.type === "error" ? "var(--stamp)" : "var(--forest)" }}>{nameStatus.text}</p>}
        <button className="btn-primary" type="submit" disabled={nameBusy}>{nameBusy ? "Saving…" : "Save name"}</button>
      </form>

      <form onSubmit={saveEmail} className="card" style={{ maxWidth: 420, marginBottom: 16 }}>
        <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 12 }}>Email</h3>
        <input
          className="input"
          type="email"
          style={{ display: "block", width: "100%", marginBottom: 10 }}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 0, marginBottom: 10 }}>
          Changing this sends a confirmation link to the new address — the change won&apos;t take effect until you click it.
        </p>
        {emailStatus && <p style={{ fontSize: 13, margin: "0 0 10px", color: emailStatus.type === "error" ? "var(--stamp)" : "var(--forest)" }}>{emailStatus.text}</p>}
        <button className="btn-primary" type="submit" disabled={emailBusy || email.trim() === user?.email}>{emailBusy ? "Saving…" : "Save email"}</button>
      </form>

      <form onSubmit={savePassword} className="card" style={{ maxWidth: 420 }}>
        <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 12 }}>Change password</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 500 }}>
            New password
            <input
              className="input" type="password" minLength={6} required
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>
          <label style={{ fontSize: 13, fontWeight: 500 }}>
            Confirm new password
            <input
              className="input" type="password" minLength={6} required
              value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>
          {pwStatus && <p style={{ fontSize: 13, margin: 0, color: pwStatus.type === "error" ? "var(--stamp)" : "var(--forest)" }}>{pwStatus.text}</p>}
          <button className="btn-primary" type="submit" disabled={pwBusy} style={{ alignSelf: "flex-start" }}>
            {pwBusy ? "Updating…" : "Update password"}
          </button>
        </div>
      </form>
    </>
  );
}

function SettingsSection({ settings, onUpdateSetting }) {
  const enabled = settings?.suggest_bulk_categorize !== false;

  return (
    <div className="card" style={{ maxWidth: 480 }}>
      <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 4 }}>Categorization</h3>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginTop: 12 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Suggest applying category changes to similar transactions</div>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4, marginBottom: 0 }}>
            When you recategorize a transaction, offer to apply the same category to other transactions
            that look like they&apos;re from the same vendor.
          </p>
        </div>
        <label style={{ position: "relative", display: "inline-block", width: 40, height: 22, flexShrink: 0 }}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onUpdateSetting("suggest_bulk_categorize", e.target.checked)}
            style={{ opacity: 0, width: 0, height: 0 }}
          />
          <span
            style={{
              position: "absolute", inset: 0, borderRadius: 22, cursor: "pointer",
              background: enabled ? "var(--forest)" : "var(--bar)", transition: "background 150ms ease",
            }}
          >
            <span
              style={{
                position: "absolute", top: 2, left: enabled ? 20 : 2, width: 18, height: 18, borderRadius: "50%",
                background: "#fff", transition: "left 150ms ease", boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
              }}
            />
          </span>
        </label>
      </div>
    </div>
  );
}
