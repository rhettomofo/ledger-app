"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Supabase's client detects the recovery token in the URL automatically
    // and fires this event once a temporary "recovery" session is ready.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    // In case the event already fired before this component mounted.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords don't match."); return; }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) setError(error.message);
    else {
      setSuccess(true);
      setTimeout(() => router.replace("/"), 1500);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="card" style={{ width: "100%", maxWidth: 380 }}>
        <h1 className="font-display" style={{ fontSize: 20, marginTop: 0, marginBottom: 4 }}>Set a new password</h1>

        {!ready && !success && (
          <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>
            Waiting to verify your reset link… If this doesn't update within a few seconds,
            the link may have expired — request a new one from the sign-in page.
          </p>
        )}

        {ready && !success && (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 500 }}>
              New password
              <input
                className="input"
                type="password"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            {error && <p style={{ color: "var(--stamp)", fontSize: 13, margin: 0 }}>{error}</p>}
            <button className="btn-primary" type="submit" disabled={busy}>
              {busy ? "Updating…" : "Update password"}
            </button>
          </form>
        )}

        {success && (
          <p style={{ fontSize: 14, color: "var(--forest)", marginTop: 12 }}>
            Password updated. Taking you to your dashboard…
          </p>
        )}
      </div>
    </div>
  );
}
