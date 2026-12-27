import { useState } from "react";
import { useAuth } from "./AuthContext";
import MfaPanel from "./MfaPanel";

// Set to true when Curiositas is ready for other Explorers.
// Sign-ups must also be turned on in Supabase.
const SIGN_UPS_OPEN = false;

export default function AuthPanel() {
  const {
    user,
    profile,
    loading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setBusy(true);
    setMessage("");
    setError("");

    try {
      if (mode === "signin") {
        const { error: signInError } = await signIn(email, password);

        if (signInError) {
          throw signInError;
        }

        setMessage("Welcome back, Explorer.");
      } else {
        const { data, error: signUpError } = await signUp(
          email,
          password,
          displayName
        );

        if (signUpError) {
          throw signUpError;
        }

        if (data?.session) {
          setMessage("Your Explorer identity has been created.");
        } else {
          setMessage(
            "Your Explorer identity has been created. Check your email to confirm your account."
          );
        }

        setDisplayName("");
        setPassword("");
      }
    } catch (submitError) {
      setError(submitError?.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setMessage("");
    setError("");

    const { error: signOutError } = await signOut();

    if (signOutError) {
      setError(signOutError.message);
    }

    setBusy(false);
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.label}>EXPLORER IDENTITY</div>
          <div style={styles.muted}>Loading identity…</div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.label}>EXPLORER IDENTITY</div>

          <div style={styles.identity}>
            <div style={styles.name}>
              {profile?.display_name || "Explorer"}
            </div>

            <div style={styles.email}>{user?.email}</div>

            <div style={styles.role}>
              {profile?.role || "explorer"}
            </div>
          </div>

          {message && <div style={styles.success}>{message}</div>}
          {error && <div style={styles.error}>{error}</div>}

          <div style={styles.divider}></div>

          <MfaPanel />

          <div style={styles.divider}></div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy}
            style={styles.secondaryButton}
          >
            {busy ? "Signing out…" : "Sign Out"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.label}>EXPLORER IDENTITY</div>

        <h2 style={styles.title}>
          {mode === "signin"
            ? "Welcome back."
            : "Begin your journey."}
        </h2>

        <p style={styles.description}>
          {mode === "signin"
            ? "Sign in to continue your personal exploration."
            : "Create your Explorer identity and begin building your Universe."}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label style={styles.field}>
              <span style={styles.fieldLabel}>Display Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(event) =>
                  setDisplayName(event.target.value)
                }
                placeholder="How should Curiositas know you?"
                required
                autoComplete="name"
                style={styles.input}
              />
            </label>
          )}

          <label style={styles.field}>
            <span style={styles.fieldLabel}>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="explorer@example.com"
              required
              autoComplete="email"
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <span style={styles.fieldLabel}>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              required
              autoComplete={
                mode === "signin"
                  ? "current-password"
                  : "new-password"
              }
              style={styles.input}
            />
          </label>

          {message && <div style={styles.success}>{message}</div>}
          {error && <div style={styles.error}>{error}</div>}

          <button
            type="submit"
            disabled={busy}
            style={styles.primaryButton}
          >
            {busy
              ? "Please wait…"
              : mode === "signin"
                ? "Sign In"
                : "Create Explorer Identity"}
          </button>
        </form>

        {SIGN_UPS_OPEN && (
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMessage("");
              setError("");
            }}
            style={styles.linkButton}
          >
            {mode === "signin"
              ? "Create a new Explorer identity"
              : "Already have an Explorer identity? Sign in"}
          </button>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: "100%",
    padding: "24px",
    boxSizing: "border-box",
  },

  card: {
    width: "100%",
    maxWidth: "620px",
    margin: "0 auto",
    padding: "28px",
    boxSizing: "border-box",
    borderRadius: "18px",
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(8,12,25,0.94)",
    color: "#ffffff",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
  },

  label: {
    fontSize: "11px",
    letterSpacing: "0.16em",
    opacity: 0.6,
    marginBottom: "12px",
  },

  title: {
    color: "#ffffff",
    margin: "0 0 10px",
    fontSize: "28px",
    fontWeight: 600,
  },

  description: {
    margin: "0 0 24px",
    lineHeight: 1.6,
    opacity: 0.78,
  },

  identity: {
    padding: "16px",
    marginBottom: "18px",
    borderRadius: "12px",
    background: "rgba(255,255,255,0.05)",
  },

  name: {
    fontSize: "22px",
    fontWeight: 600,
    marginBottom: "6px",
  },

  email: {
    fontSize: "14px",
    opacity: 0.7,
    marginBottom: "10px",
  },

  role: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "999px",
    background: "rgba(255,255,255,0.1)",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "0.12em",
  },

  field: {
    display: "block",
    marginBottom: "16px",
  },

  fieldLabel: {
    display: "block",
    marginBottom: "7px",
    fontSize: "12px",
    opacity: 0.7,
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    borderRadius: "9px",
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.05)",
    color: "#ffffff",
    outline: "none",
    fontSize: "15px",
  },

  primaryButton: {
    width: "100%",
    padding: "13px 16px",
    border: "0",
    borderRadius: "9px",
    background: "#ffffff",
    color: "#0a0d18",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
  },

  secondaryButton: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "9px",
    border: "1px solid rgba(255,255,255,0.16)",
    background: "transparent",
    color: "#ffffff",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },

  linkButton: {
    display: "block",
    width: "100%",
    marginTop: "16px",
    padding: "8px",
    border: "0",
    background: "transparent",
    color: "#ffffff",
    opacity: 0.7,
    fontSize: "12px",
    cursor: "pointer",
  },

  success: {
    marginBottom: "14px",
    padding: "11px 13px",
    borderRadius: "8px",
    background: "rgba(80,180,120,0.12)",
    border: "1px solid rgba(80,180,120,0.2)",
    color: "#9ff0bc",
    fontSize: "13px",
  },

  error: {
    marginBottom: "14px",
    padding: "11px 13px",
    borderRadius: "8px",
    background: "rgba(180,50,50,0.15)",
    border: "1px solid rgba(255,100,100,0.2)",
    color: "#ffb4b4",
    fontSize: "13px",
  },

  muted: {
    opacity: 0.65,
    fontSize: "14px",
  },

  divider: {
    height: "1px",
    margin: "24px 0",
    background: "rgba(255,255,255,0.08)",
  },
};