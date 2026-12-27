import { useEffect, useState } from "react";
import { supabase } from "../services/supabaseClient";

export default function MfaPanel({ onComplete }) {
    const [status, setStatus] = useState("loading");
    const [factorId, setFactorId] = useState("");
    const [qrCode, setQrCode] = useState("");
    const [verifyCode, setVerifyCode] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let mounted = true;

        async function inspectFactors() {
            setError("");
            setMessage("");

            const {
                data: { user },
                error: userError,
            } = await supabase.auth.getUser();

            if (userError) {
                if (mounted) {
                    setError(userError.message);
                    setStatus("error");
                }
                return;
            }

            if (!user) {
                if (mounted) {
                    setError("You must be signed in to configure MFA.");
                    setStatus("error");
                }
                return;
            }

            const { data: aalData, error: aalError } =
                await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

            if (aalError) {
                if (mounted) {
                    setError(aalError.message);
                    setStatus("error");
                }
                return;
            }

            if (aalData?.currentLevel === "aal2") {
                if (mounted) {
                    setStatus("complete");
                    setMessage("Multi-factor authentication is already active.");
                }
                return;
            }

            const { data: factorsData, error: factorsError } =
                await supabase.auth.mfa.listFactors();

            if (factorsError) {
                if (mounted) {
                    setError(factorsError.message);
                    setStatus("error");
                }
                return;
            }

            const totpFactors = factorsData?.totp || [];

            const verifiedFactor = totpFactors.find(
                (factor) => factor.status === "verified"
            );

            if (verifiedFactor) {
                if (mounted) {
                    setStatus("ready-to-verify");
                    setFactorId(verifiedFactor.id);
                    setMessage(
                        "A verified authenticator is enrolled. Verify it to establish AAL2 for this session."
                    );
                }
                return;
            }

            const abandonedFactor = totpFactors.find(
                (factor) =>
                    factor.status === "unverified" &&
                    factor.friendly_name === "Curiositas Owner"
            );

            if (abandonedFactor) {
                const { error: unenrollError } =
                    await supabase.auth.mfa.unenroll({
                        factorId: abandonedFactor.id,
                    });

                if (unenrollError) {
                    if (mounted) {
                        setError(unenrollError.message);
                        setStatus("error");
                    }
                    return;
                }
            }

            if (mounted) {
                setStatus("ready");
            }
        }

        inspectFactors();

        return () => {
            mounted = false;
        };
    }, []);

    async function handleBeginEnrollment() {
        setBusy(true);
        setError("");
        setMessage("");

        try {
            const { data, error: enrollError } =
                await supabase.auth.mfa.enroll({
                    factorType: "totp",
                    friendlyName: "Curiositas Owner",
                });

            if (enrollError) {
                throw enrollError;
            }

            setFactorId(data.id);
            setQrCode(data.totp.qr_code);
            setVerifyCode("");
            setStatus("enrolling");
        } catch (enrollError) {
            setError(enrollError.message);
        } finally {
            setBusy(false);
        }
    }

    async function verifyFactor() {
        const code = verifyCode.replace(/\s/g, "");

        if (!/^\d{6}$/.test(code)) {
            setError("Enter the six-digit code from your authenticator app.");
            return;
        }

        if (!factorId) {
            setError("The MFA factor is missing. Please restart enrollment.");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("");

        try {
            const { data: challengeData, error: challengeError } =
                await supabase.auth.mfa.challenge({
                    factorId,
                });

            if (challengeError) {
                throw challengeError;
            }

            const { error: verifyError } =
                await supabase.auth.mfa.verify({
                    factorId,
                    challengeId: challengeData.id,
                    code,
                });

            if (verifyError) {
                throw verifyError;
            }

            await supabase.auth.refreshSession();

            const { data: aalData, error: aalError } =
                await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

            if (aalError) {
                throw aalError;
            }

            if (aalData?.currentLevel !== "aal2") {
                throw new Error(
                    "MFA verification completed, but the session did not reach AAL2."
                );
            }

            setStatus("complete");
            setVerifyCode("");
            setMessage(
                "MFA is active. This Curiositas session is now authenticated at AAL2."
            );

            if (onComplete) {
                onComplete();
            }
        } catch (verificationError) {
            setError(verificationError.message);
        } finally {
            setBusy(false);
        }
    }

    function handleVerify(event) {
        event.preventDefault();
        verifyFactor();
    }

    function getQrImageSource(value) {
        if (!value) {
            return "";
        }

        if (value.startsWith("data:")) {
            return value;
        }

        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value)}`;
    }

    if (status === "loading") {
        return (
            <section style={styles.panel}>
                <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

                <h2 style={styles.title}>Preparing MFA</h2>

                <p style={styles.text}>
                    Checking your authentication factors...
                </p>
            </section>
        );
    }

    if (status === "error") {
        return (
            <section style={styles.panel}>
                <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

                <h2 style={styles.title}>MFA Setup</h2>

                <div style={styles.error}>{error}</div>
            </section>
        );
    }

    if (status === "complete") {
        return (
            <section style={styles.panel}>
                <div style={styles.successIcon}>✓</div>

                <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

                <h2 style={styles.title}>MFA Active</h2>

                <p style={styles.text}>{message}</p>

                <div style={styles.aalBadge}>
                    <span style={styles.aalDot}></span>
                    AAL2 VERIFIED
                </div>
            </section>
        );
    }

    if (status === "ready-to-verify") {
        return (
            <section style={styles.panel}>
                <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

                <h2 style={styles.title}>Verify Your Authenticator</h2>

                <p style={styles.text}>{message}</p>

                <form onSubmit={handleVerify}>
                    <label
                        style={styles.label}
                        htmlFor="mfa-existing-code"
                    >
                        AUTHENTICATOR CODE
                    </label>

                    <input
                        id="mfa-existing-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(event) =>
                            setVerifyCode(
                                event.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 6)
                            )
                        }
                        placeholder="000000"
                        style={styles.input}
                        disabled={busy}
                    />

                    {error && <div style={styles.error}>{error}</div>}

                    <button
                        type="submit"
                        disabled={busy || verifyCode.length !== 6}
                        style={{
                            ...styles.button,
                            opacity:
                                busy || verifyCode.length !== 6
                                    ? 0.5
                                    : 1,
                        }}
                    >
                        {busy ? "VERIFYING..." : "VERIFY AUTHENTICATOR"}
                    </button>
                </form>
            </section>
        );
    }

    if (status === "enrolling") {
        return (
            <section style={styles.panel}>
                <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

                <h2 style={styles.title}>
                    Secure Your Explorer Identity
                </h2>

                <p style={styles.text}>
                    Scan this QR code with your authenticator app, then enter
                    the six-digit code it generates.
                </p>

                {qrCode && (
                    <div style={styles.qrContainer}>
                        <img
                            src={getQrImageSource(qrCode)}
                            alt="Curiositas MFA enrollment QR code"
                            style={styles.qrCode}
                        />
                    </div>
                )}

                <form onSubmit={handleVerify}>
                    <label style={styles.label} htmlFor="mfa-code">
                        AUTHENTICATOR CODE
                    </label>

                    <input
                        id="mfa-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(event) =>
                            setVerifyCode(
                                event.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 6)
                            )
                        }
                        placeholder="000000"
                        style={styles.input}
                        disabled={busy}
                    />

                    {error && <div style={styles.error}>{error}</div>}

                    <button
                        type="submit"
                        disabled={busy || verifyCode.length !== 6}
                        style={{
                            ...styles.button,
                            opacity:
                                busy || verifyCode.length !== 6
                                    ? 0.5
                                    : 1,
                        }}
                    >
                        {busy
                            ? "VERIFYING..."
                            : "VERIFY & ACTIVATE MFA"}
                    </button>
                </form>
            </section>
        );
    }

    return (
        <section style={styles.panel}>
            <div style={styles.eyebrow}>CURIO SĒCURITĀS</div>

            <h2 style={styles.title}>
                Secure Your Explorer Identity
            </h2>

            <p style={styles.text}>
                Add an authenticator app as a second factor for your
                Curiositas identity.
            </p>

            <div style={styles.steps}>
                <div style={styles.step}>
                    <span style={styles.stepNumber}>1</span>
                    <span>Click Begin MFA Enrollment below.</span>
                </div>

                <div style={styles.step}>
                    <span style={styles.stepNumber}>2</span>
                    <span>
                        Scan the Curiositas QR code with your authenticator
                        app.
                    </span>
                </div>

                <div style={styles.step}>
                    <span style={styles.stepNumber}>3</span>
                    <span>
                        Enter the six-digit code generated by your
                        authenticator.
                    </span>
                </div>
            </div>

            {error && <div style={styles.error}>{error}</div>}

            <button
                type="button"
                onClick={handleBeginEnrollment}
                disabled={busy}
                style={{
                    ...styles.button,
                    opacity: busy ? 0.5 : 1,
                }}
            >
                {busy ? "PREPARING..." : "BEGIN MFA ENROLLMENT"}
            </button>
        </section>
    );
}

const styles = {
    panel: {
        maxWidth: "560px",
        margin: "0 auto",
        padding: "28px",
        borderRadius: "18px",
        border: "1px solid rgba(255,255,255,0.14)",
        background:
            "linear-gradient(145deg, rgba(20,25,45,0.96), rgba(8,12,25,0.96))",
        color: "#ffffff",
        boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
    },

    eyebrow: {
        fontSize: "11px",
        letterSpacing: "0.18em",
        opacity: 0.65,
        marginBottom: "10px",
    },

    title: {
        color: "#ffffff",
        margin: "0 0 12px",
        fontSize: "26px",
        fontWeight: 600,
    },

    text: {
        margin: "0 0 20px",
        lineHeight: 1.6,
        opacity: 0.82,
    },

    steps: {
        display: "grid",
        gap: "12px",
        marginBottom: "22px",
    },

    step: {
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        fontSize: "14px",
        lineHeight: 1.5,
        opacity: 0.9,
    },

    stepNumber: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: "24px",
        height: "24px",
        borderRadius: "50%",
        background: "rgba(255,255,255,0.12)",
        fontSize: "12px",
        fontWeight: 700,
    },

    qrContainer: {
        display: "flex",
        justifyContent: "center",
        padding: "22px",
        marginBottom: "22px",
        borderRadius: "14px",
        background: "#ffffff",
    },

    qrCode: {
        display: "block",
        width: "220px",
        height: "220px",
    },

    label: {
        display: "block",
        marginBottom: "8px",
        fontSize: "11px",
        letterSpacing: "0.12em",
        opacity: 0.65,
    },

    input: {
        boxSizing: "border-box",
        width: "100%",
        padding: "14px 16px",
        borderRadius: "10px",
        border: "1px solid rgba(255,255,255,0.18)",
        background: "rgba(255,255,255,0.06)",
        color: "#ffffff",
        fontSize: "22px",
        letterSpacing: "0.35em",
        textAlign: "center",
        outline: "none",
    },

    button: {
        width: "100%",
        marginTop: "14px",
        padding: "14px 18px",
        border: "0",
        borderRadius: "10px",
        background: "#ffffff",
        color: "#0a0d18",
        fontSize: "13px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        cursor: "pointer",
    },

    error: {
        marginTop: "14px",
        padding: "12px 14px",
        borderRadius: "9px",
        background: "rgba(180,50,50,0.18)",
        border: "1px solid rgba(255,100,100,0.25)",
        color: "#ffb4b4",
        fontSize: "13px",
        lineHeight: 1.5,
    },

    successIcon: {
        width: "46px",
        height: "46px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "50%",
        marginBottom: "18px",
        background: "rgba(80,180,120,0.18)",
        color: "#8ff0b5",
        fontSize: "25px",
        fontWeight: 700,
    },

    aalBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 12px",
        borderRadius: "999px",
        background: "rgba(80,180,120,0.12)",
        border: "1px solid rgba(80,180,120,0.25)",
        color: "#9ff0bc",
        fontSize: "11px",
        fontWeight: 700,
        letterSpacing: "0.1em",
    },

    aalDot: {
        width: "7px",
        height: "7px",
        borderRadius: "50%",
        background: "#8ff0b5",
    },
};