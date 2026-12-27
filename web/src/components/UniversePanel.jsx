import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { getMyUniverse } from "../services/universeService";

const panelStyle = {
    maxWidth: "1126px",
    margin: "32px auto",
    padding: "32px",
    borderRadius: "22px",
    border: "1px solid rgba(190, 165, 220, 0.2)",
    background: "linear-gradient(145deg, rgba(28, 20, 40, 0.96), rgba(12, 12, 18, 0.96))",
    color: "#f5f0fa",
    textAlign: "left",
    boxShadow: "0 24px 70px rgba(0, 0, 0, 0.35)",
};

const eyebrowStyle = {
    margin: "0 0 10px",
    color: "rgba(196, 178, 224, 0.72)",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
};

const titleStyle = {
    margin: 0,
    fontSize: "1.8rem",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
};

const galaxyStyle = {
    marginTop: "38px",
    padding: "24px",
    border: "1px solid rgba(190, 165, 220, 0.18)",
    borderRadius: "18px",
    background: "rgba(255, 255, 255, 0.035)",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.28)",
};

const galaxyNameStyle = {
    margin: 0,
    color: "#ffffff",
    fontSize: "25px",
    fontWeight: 500,
};

const galaxyDescriptionStyle = {
    margin: "7px 0 22px",
    color: "rgba(232, 225, 241, 0.6)",
    fontSize: "13px",
};

const objectGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
    gap: "14px",
};

const objectStyle = {
    padding: "18px",
    borderRadius: "14px",
    border: "1px solid rgba(190, 165, 220, 0.15)",
    background: "rgba(0, 0, 0, 0.2)",
};

const objectTitleStyle = {
    margin: "0 0 8px",
    color: "#ffffff",
    fontSize: "17px",
    fontWeight: 600,
};

const objectMetaStyle = {
    margin: "4px 0",
    color: "rgba(232, 225, 241, 0.65)",
    fontSize: "12px",
};

const statusStyle = {
    marginTop: "22px",
    color: "rgba(232, 225, 241, 0.7)",
    fontSize: "13px",
};

export default function UniversePanel() {
    const { user, loading: authLoading } = useAuth();
    const [universe, setUniverse] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const loadUniverse = useCallback(async () => {
        if (!user) {
            setUniverse(null);
            return;
        }

        setLoading(true);
        setError("");

        try {
            const data = await getMyUniverse();
            setUniverse(data);
        } catch (err) {
            console.error("Unable to load Universe:", err);
            setError(err?.message || "Unable to load your Universe.");
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!authLoading) {
            loadUniverse();
        }
    }, [authLoading, loadUniverse]);

    if (authLoading || loading) {
        return (
            <section style={panelStyle}>
                <p style={eyebrowStyle}>Personal Universe</p>
                <h2 style={titleStyle}>Opening the Universe...</h2>
            </section>
        );
    }

    if (!user) {
        return null;
    }

    if (error) {
        return (
            <section style={panelStyle}>
                <p style={eyebrowStyle}>Personal Universe</p>
                <h2 style={titleStyle}>Universe unavailable</h2>
                <p style={statusStyle}>{error}</p>
                <button type="button" onClick={loadUniverse}>
                    Try again
                </button>
            </section>
        );
    }

    if (!universe) {
        return (
            <section style={panelStyle}>
                <p style={eyebrowStyle}>Personal Universe</p>
                <h2 style={titleStyle}>No Universe found</h2>
                <p style={statusStyle}>
                    Your Explorer account does not have a Universe yet.
                </p>
            </section>
        );
    }

    return (
        <section style={panelStyle}>
            <p style={eyebrowStyle}>Explorer Universe</p>
            <h2 style={titleStyle}>{universe.name}</h2>

            {universe.description && (
                <p style={statusStyle}>{universe.description}</p>
            )}

            {(universe.galaxies || []).map((galaxy) => (
                <section key={galaxy.id} style={galaxyStyle}>
                    <h3 style={galaxyNameStyle}>{galaxy.name}</h3>

                    {galaxy.description && (
                        <p style={galaxyDescriptionStyle}>
                            {galaxy.description}
                        </p>
                    )}

                    {galaxy.holdings?.length ? (
                        <div style={objectGridStyle}>
                            {galaxy.holdings.map((holding) => {
                                const artifact = holding.artifact;

                                return (
                                    <article key={holding.id} style={objectStyle}>
                                        <h4 style={objectTitleStyle}>
                                            {artifact?.title || "Unknown Object"}
                                        </h4>

                                        {artifact?.series && (
                                            <p style={objectMetaStyle}>
                                                Series: {artifact.series}
                                            </p>
                                        )}

                                        {(artifact?.card_number || artifact?.variant) && (
                                            <p style={objectMetaStyle}>
                                                {artifact.card_number
                                                    ? `#${artifact.card_number}`
                                                    : ""}
                                                {artifact.card_number && artifact.variant
                                                    ? " - "
                                                    : ""}
                                                {artifact.variant
                                                    ? `Variant ${artifact.variant}`
                                                    : ""}
                                            </p>
                                        )}

                                        <p style={objectMetaStyle}>
                                            Your holding - Quantity {holding.quantity}
                                        </p>

                                        {artifact?.canonical_status && (
                                            <p style={objectMetaStyle}>
                                                Canonical status: {artifact.canonical_status}
                                            </p>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <p style={statusStyle}>
                            This Galaxy does not contain any personal holdings yet.
                        </p>
                    )}
                </section>
            ))}
        </section>
    );
}
