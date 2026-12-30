import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../services/supabaseClient";

// Tries the code against each authenticator on the account, so a backup one works too.
async function verify(code) {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  let problem = new Error("No authenticator was found on this account.");
  for (const factor of data.totp) {
    const { error: wrong } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (!wrong) return;
    problem = /invalid/i.test(wrong.message)
      ? new Error("That code did not work. Wait for the next one and try again.")
      : wrong;
  }
  throw problem;
}

export default function CodeStep({ onDone }) {
  const { signOut } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await verify(code);
      await onDone();
    } catch (e) {
      setError(e.message);
      setCode("");
      setBusy(false);
    }
  }

  return (
    <form className="ca-signin ca-form" onSubmit={submit}>
      <h1>Enter your code</h1>
      <p className="ca-muted">Open your authenticator app and type the 6-digit code for Curiositas.</p>
      <div className="ca-field">
        <label htmlFor="ca-code">6-digit code</label>
        <input id="ca-code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
      </div>
      {error && <p role="alert" className="ca-error">{error}</p>}
      <div className="ca-actions">
        <button className="ca-primary" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Continue"}</button>
        <button type="button" className="ca-link" disabled={busy} onClick={signOut}>Sign out</button>
      </div>
    </form>
  );
}
