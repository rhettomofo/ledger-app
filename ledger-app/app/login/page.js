"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/lib/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState("signin"); // "signin" | "signup" | "forgot"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setInfo("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.replace("/");
    } else if (mode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else setInfo("Account created. Check your email to confirm, then sign in.");
    } else if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined,
      });
      if (error) setError(error.message);
      else setInfo("Check your email for a link to reset your password.");
    }
    setBusy(false);
  };

  const titles = {
    signin: "Sign in to your account",
    signup: "Create an account",
    forgot: "Reset your password",
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="card" style={{ width: "100%", maxWidth: 380 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <div
            className="font-display"
            style={{ width: 32, height: 32, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 18, background: "var(--gold)", color: "var(--forest-dark)" }}
          >
            L
          </div>
          <span className="font-display" style={{ fontSize: 22 }}>Ledger</span>
        </div>
        <p style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 0, marginBottom: 20 }}>
          {titles[mode]}
        </p>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 500 }}>
            Email
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: 4 }}
            />
          </label>

          {mode !== "forgot" && (
            <label style={{ fontSize: 13, fontWeight: 500 }}>
              Password
              <input
                className="input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ display: "block", width: "100%", marginTop: 4 }}
              />
            </label>
          )}

          {error && <p style={{ color: "var(--stamp)", fontSize: 13, margin: 0 }}>{error}</p>}
          {info && <p style={{ color: "var(--forest)", fontSize: 13, margin: 0 }}>{info}</p>}

          <button className="btn-primary" type="submit" disabled={busy} style={{ marginTop: 6 }}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Sign up" : "Send reset link"}
          </button>
        </form>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 14 }}>
          {mode === "signin" && (
            <>
              <button onClick={() => switchMode("signup")} style={{ background: "none", border: "none", color: "var(--forest)", fontSize: 13, padding: 0, textDecoration: "underline", textAlign: "left" }}>
                Need an account? Sign up
              </button>
              <button onClick={() => switchMode("forgot")} style={{ background: "none", border: "none", color: "var(--ink-muted)", fontSize: 13, padding: 0, textDecoration: "underline", textAlign: "left" }}>
                Forgot your password?
              </button>
            </>
          )}
          {mode === "signup" && (
            <button onClick={() => switchMode("signin")} style={{ background: "none", border: "none", color: "var(--forest)", fontSize: 13, padding: 0, textDecoration: "underline", textAlign: "left" }}>
              Already have an account? Sign in
            </button>
          )}
          {mode === "forgot" && (
            <button onClick={() => switchMode("signin")} style={{ background: "none", border: "none", color: "var(--forest)", fontSize: 13, padding: 0, textDecoration: "underline", textAlign: "left" }}>
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
