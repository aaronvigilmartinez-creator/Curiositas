import { useState } from "react";
import { supabase } from "../services/supabaseClient";

export default function SecurityProbe() {
    const [status, setStatus] = useState("Ready to verify...");
    const [claims, setClaims] = useState(null);
    const [busy, setBusy] = useState(false);

    async function refreshAndCheckClaims() {
        setBusy(true);
        setStatus("Refreshing authentication token...");
        setClaims(null);

        try {
            const { data: refreshData, error: refreshError } =
                await supabase.auth.refreshSession();

            if (refreshError) {
                throw refreshError;
            }

            if (!refreshData.session) {
                throw new Error("No authenticated session is available.");
            }

            setStatus("Verifying new JWT claims...");

            const { data, error } = await supabase.auth.getClaims();

            if (error) {
                throw error;
            }

            setClaims({
                appRole: data?.claims?.app_role ?? "missing",
                aal: data?.claims?.aal ?? "missing",
            });

            setStatus("Claims verified.");
        } catch (error) {
            setStatus(`Error: ${error?.message || "Unknown error"}`);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div
            style={{
                position: "fixed",
                right: "20px",
                bottom: "20px",
                zIndex: 9999,
                padding: "16px 18px",
                borderRadius: "12px",
                background: "rgba(10, 15, 25, 0.94)",
                color: "#ffffff",
                fontFamily: "system-ui, sans-serif",
                fontSize: "13px",
                lineHeight: 1.5,
                boxShadow: "0 8px 30px rgba(0, 0, 0, 0.35)",
                minWidth: "270px",
            }}
        >
            <div
                style={{
                    fontWeight: 700,
                    marginBottom: "8px",
                    letterSpacing: "0.04em",
                }}
            >
                CURIO SĒCURITĀS
            </div>

            <div style={{ marginBottom: "12px" }}>
                {status}
            </div>

            {claims && (
                <div style={{ marginBottom: "12px" }}>
                    <div>
                        <strong>app_role:</strong> {claims.appRole}
                    </div>

                    <div>
                        <strong>aal:</strong> {claims.aal}
                    </div>
                </div>
            )}

            <button
                type="button"
                onClick={refreshAndCheckClaims}
                disabled={busy}
                style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: busy
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(255,255,255,0.14)",
                    color: "#ffffff",
                    cursor: busy ? "wait" : "pointer",
                    fontSize: "12px",
                }}
            >
                {busy ? "Verifying..." : "Refresh JWT & Recheck"}
            </button>
        </div>
    );
}