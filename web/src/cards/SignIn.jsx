import { useState } from "react";
import { supabase } from "../services/supabaseClient";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: problem } = await supabase.auth.signInWithPassword({ email, password });
    if (problem) setError(problem.message);
    setBusy(false);
  }

  return (
    <form className="ca-signin ca-form" onSubmit={submit}>
      <h1>My cards</h1>
      <p className="ca-muted">This archive is private. Sign in to see it.</p>
      <div className="ca-field">
        <label htmlFor="ca-email">Email</label>
        <input id="ca-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="ca-field">
        <label htmlFor="ca-password">Password</label>
        <input id="ca-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p role="alert" className="ca-error">{error}</p>}
      <button className="ca-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
