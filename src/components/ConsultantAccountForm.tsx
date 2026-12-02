"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Mode = "setup" | "forgot" | "verify" | "reset";
const TITLES: Record<Mode, string> = {
  setup: "Set your email",
  forgot: "Forgot your password?",
  verify: "Verify your email",
  reset: "Choose a new password",
};

export default function ConsultantAccountForm({ mode }: { mode: Mode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode !== "reset" && mode !== "verify") return;
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
    window.history.replaceState(null, "", window.location.pathname);
    setToken(value);
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (mode === "reset" && password !== confirmation) { setError("Passwords do not match."); return; }
    if ((mode === "verify" || mode === "reset") && !token) { setError("This link is invalid or has expired. Please request a new one."); return; }
    const url = {
      setup: "/api/therapist/setup-email",
      forgot: "/api/auth/forgot-consultant-password",
      verify: "/api/auth/verify-consultant-email",
      reset: "/api/auth/reset-consultant-password",
    }[mode];
    const payload = mode === "setup" ? { email, password } : mode === "forgot" ? { email } : mode === "verify" ? { token } : { token, password };
    setBusy(true);
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setMessage(data.message);
      setPassword(""); setConfirmation("");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  const field = "mt-1 w-full rounded-lg border border-ocean/25 bg-white px-3 py-3 text-base text-ocean-deep focus:outline-none focus:ring-2 focus:ring-ocean";
  return (
    <main data-panel className="flex min-h-[70vh] items-center justify-center bg-panel-ivory px-4 py-10 font-dmsans">
      <div className="surface-raised w-full max-w-md rounded-panel p-6 sm:p-10">
        <h1 className="mb-3 font-cormorant text-4xl font-semibold text-ocean-deep">{TITLES[mode]}</h1>
        {mode === "setup" && <p className="mb-5 text-sm text-ink-muted">Enter your own email and current password. We’ll send a verification link; after verifying, sign in with your new email.</p>}
        {mode === "forgot" && <p className="mb-5 text-sm text-ink-muted">Enter the email you use to sign in. If an eligible account exists, we’ll send a reset link.</p>}
        {mode === "verify" && <p className="mb-5 text-sm text-ink-muted">Confirm that you own the email address you provided.</p>}
        {mode === "reset" && <p className="mb-5 text-sm text-ink-muted">Enter a new password of at least 10 characters.</p>}
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {message ? <p role="status" className="mb-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p> : (
          <form onSubmit={submit} className="space-y-4">
            {(mode === "setup" || mode === "forgot") && <label className="block text-sm font-semibold text-ocean-deep">Email address<input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>}
            {(mode === "setup" || mode === "reset") && <label className="block text-sm font-semibold text-ocean-deep">{mode === "setup" ? "Current password" : "New password"}<input className={field} type="password" autoComplete={mode === "setup" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} minLength={mode === "reset" ? 10 : 1} maxLength={100} required /></label>}
            {mode === "reset" && <label className="block text-sm font-semibold text-ocean-deep">Confirm new password<input className={field} type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} minLength={10} maxLength={100} required /></label>}
            <button disabled={busy} className="w-full rounded-full bg-ocean px-5 py-3 font-bold text-white disabled:opacity-50" type="submit">{busy ? "Please wait..." : mode === "verify" ? "Verify email" : mode === "reset" ? "Reset password" : "Send link"}</button>
          </form>
        )}
        <Link href="/therapist/login" className="mt-6 inline-block text-sm font-semibold text-ocean underline">Back to consultant login</Link>
      </div>
    </main>
  );
}
