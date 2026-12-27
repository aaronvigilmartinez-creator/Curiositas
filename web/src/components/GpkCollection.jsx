import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { getGpkCards } from "../services/gpkService";
import { supabase } from "../services/supabaseClient";
import {
  addObjectToMyUniverse,
  getMyUniverse,
} from "../services/universeService";

export default function GpkCollection() {
  const { user } = useAuth();
  const [cards, setCards] = useState([]);
  const [museumContext, setMuseumContext] = useState({
    museum: null,
    gallery: null,
    exhibit: null,
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [contextLoading, setContextLoading] = useState(true);
  const [error, setError] = useState(null);
  const [universeObjectIds, setUniverseObjectIds] = useState(new Set());
  const [addingObjectId, setAddingObjectId] = useState(null);

  useEffect(() => {
    async function loadCollection() {
      try {
        const data = await getGpkCards();
        setCards(data);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadCollection();
  }, []);

  useEffect(() => {
    async function loadMuseumContext() {
      try {
        const { data: museum, error: museumError } = await supabase
          .from("museums")
          .select("*")
          .eq("slug", "garbage-pail-kids-museum")
          .single();

        if (museumError) throw museumError;

        const { data: gallery, error: galleryError } = await supabase
          .from("galleries")
          .select("*")
          .eq("museum_id", museum.id)
          .eq("slug", "canonical-collection")
          .single();

        if (galleryError) throw galleryError;

        const { data: exhibit, error: exhibitError } = await supabase
          .from("exhibits")
          .select("*")
          .eq("museum_id", museum.id)
          .eq("gallery_id", gallery.id)
          .eq("slug", "gpk-canonical-catalog")
          .single();

        if (exhibitError) throw exhibitError;

        setMuseumContext({
          museum,
          gallery,
          exhibit,
        });
      } catch (err) {
        console.error("Unable to load Museum context:", err);
      } finally {
        setContextLoading(false);
      }
    }

    loadMuseumContext();
  }, []);

  useEffect(() => {
    async function loadUniverseHoldings() {
      if (!user) {
        setUniverseObjectIds(new Set());
        return;
      }

      try {
        const universe = await getMyUniverse();
        const objectIds = new Set();

        for (const galaxy of universe?.galaxies || []) {
          for (const holding of galaxy.holdings || []) {
            if (holding.artifact_id) {
              objectIds.add(holding.artifact_id);
            }
          }
        }

        setUniverseObjectIds(objectIds);
      } catch (err) {
        console.error("Unable to load Universe holdings:", err);
      }
    }

    loadUniverseHoldings();
  }, [user]);

  const handleAddToUniverse = async (artifactId) => {
    if (!user || addingObjectId) {
      return;
    }

    setAddingObjectId(artifactId);

    try {
      await addObjectToMyUniverse(artifactId);
      setUniverseObjectIds((current) => {
        const next = new Set(current);
        next.add(artifactId);
        return next;
      });
    } catch (err) {
      console.error("Unable to add Object to Universe:", err);
      setError(err?.message || "Unable to add Object to your Universe.");
    } finally {
      setAddingObjectId(null);
    }
  };

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return cards.filter((card) =>
      [
        card.title,
        card.subtitle,
        card.series,
        card.set_name,
        card.card_number,
        card.variant,
        card.artist,
        card.subject,
        card.release_year,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [cards, search]);

  if (loading) {
    return (
      <main className="gpk-collection">
        <h1>Garbage Pail Kids</h1>
        <p>Loading canonical collection...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="gpk-collection">
        <h1>Garbage Pail Kids</h1>
        <p>Unable to load collection.</p>
        <pre>{error}</pre>
      </main>
    );
  }

  return (
    <main
      className="gpk-collection"
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "0 40px",
      }}
    >
      {/* =====================================================
          MUSEUM CONTEXT
          ===================================================== */}

      {!contextLoading && museumContext.museum && (
        <section
          style={{
            marginBottom: "40px",
            padding: "28px",
            borderRadius: "20px",
            background:
              "linear-gradient(135deg, rgba(248,246,255,0.95), rgba(255,255,255,0.95))",
            border: "1px solid rgba(80, 70, 100, 0.12)",
            boxShadow: "0 10px 35px rgba(50, 40, 70, 0.06)",
          }}
        >
          <div
            style={{
              fontSize: "12px",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#756b82",
              marginBottom: "10px",
            }}
          >
            Museum
          </div>

          <h2
            style={{
              margin: 0,
              fontSize: "30px",
              letterSpacing: "-0.04em",
            }}
          >
            {museumContext.museum.name}
          </h2>

          <p
            style={{
              marginTop: "8px",
              color: "#756b82",
              lineHeight: 1.5,
            }}
          >
            {museumContext.museum.description}
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginTop: "20px",
            }}
          >
            <ContextPill
              label="Gallery"
              value={museumContext.gallery?.name}
            />

            <ContextPill
              label="Exhibit"
              value={museumContext.exhibit?.name}
            />

            <ContextPill
              label="Objects"
              value={cards.length.toLocaleString()}
            />
          </div>
        </section>
      )}

      {/* =====================================================
          COLLECTION HEADER
          ===================================================== */}

      <header style={{ marginBottom: "34px" }}>
        <p
          style={{
            fontSize: "13px",
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "#756b82",
            marginBottom: "10px",
          }}
        >
          Curiositas Collection
        </p>

        <h1
          style={{
            margin: 0,
            fontSize: "clamp(42px, 6vw, 72px)",
            lineHeight: 0.98,
            letterSpacing: "-0.06em",
          }}
        >
          Garbage Pail Kids
        </h1>

        <p
          style={{
            color: "#6e6678",
            fontSize: "19px",
            lineHeight: 1.5,
            maxWidth: "700px",
            marginTop: "18px",
          }}
        >
          Canonical catalog of{" "}
          <strong>{cards.length.toLocaleString()}</strong>{" "}
          artifacts within the Curiositas Universe.
        </p>
      </header>

      {/* =====================================================
          SEARCH
          ===================================================== */}

      <section
        style={{
          marginBottom: "30px",
          padding: "22px",
          borderRadius: "16px",
          background: "rgba(255,255,255,0.82)",
          border: "1px solid rgba(80, 70, 100, 0.1)",
        }}
      >
        <label
          htmlFor="gpk-search"
          style={{
            display: "block",
            fontSize: "13px",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#756b82",
            marginBottom: "10px",
          }}
        >
          Search the collection
        </label>

        <input
          id="gpk-search"
          type="search"
          placeholder="Search by name, card number, series, set, artist..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "14px 16px",
            borderRadius: "10px",
            border: "1px solid rgba(80, 70, 100, 0.18)",
            fontSize: "16px",
            outline: "none",
          }}
        />
      </section>

      {/* =====================================================
          RESULTS
          ===================================================== */}

      <section>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "20px",
            marginBottom: "22px",
          }}
        >
          <p
            style={{
              color: "#756b82",
              margin: 0,
            }}
          >
            Showing{" "}
            <strong>
              {filteredCards.length.toLocaleString()}
            </strong>{" "}
            of {cards.length.toLocaleString()} artifacts
          </p>

          <div
            style={{
              fontSize: "12px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#81778b",
            }}
          >
            Canonical Objects
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "18px",
          }}
        >
          {filteredCards.map((card) => (
            <article
              key={card.id}
              style={{
                padding: "24px",
                borderRadius: "18px",
                background: "rgba(255,255,255,0.92)",
                border:
                  "1px solid rgba(80, 70, 100, 0.12)",
                boxShadow:
                  "0 8px 28px rgba(50, 40, 70, 0.05)",
              }}
            >
              {/* Canonical coordinate */}

              <p
                style={{
                  margin: 0,
                  fontSize: "12px",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#81778b",
                }}
              >
                {card.series || "Unknown Series"}
                {card.card_number
                  ? ` • ${card.card_number}`
                  : ""}
              </p>

              {/* Object */}

              <h2
                style={{
                  margin: "10px 0 0",
                  fontSize: "22px",
                  letterSpacing: "-0.025em",
                }}
              >
                {card.title || "Untitled Artifact"}
              </h2>

              {card.subtitle && (
                <p
                  style={{
                    color: "#756b82",
                    marginTop: "8px",
                  }}
                >
                  {card.subtitle}
                </p>
              )}

              {/* Object Metadata */}

              <dl
                style={{
                  marginTop: "20px",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                {card.release_year && (
                  <Metadata
                    label="Year"
                    value={card.release_year}
                  />
                )}

                {card.set_name && (
                  <Metadata
                    label="Set"
                    value={card.set_name}
                  />
                )}

                {card.variant && (
                  <Metadata
                    label="Variant"
                    value={card.variant}
                  />
                )}

                <Metadata
                  label="Status"
                  value={
                    card.canonical_status ||
                    "Undocumented"
                  }
                />
              </dl>

              {/* Curiositas Context */}

              <div
                style={{
                  marginTop: "20px",
                  paddingTop: "18px",
                  borderTop:
                    "1px solid rgba(80, 70, 100, 0.1)",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "#81778b",
                    marginBottom: "8px",
                  }}
                >
                  Curiositas Context
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: "14px",
                    color: "#6e6678",
                    lineHeight: 1.5,
                  }}
                >
                  Museum:{" "}
                  {museumContext.museum?.name ||
                    "Garbage Pail Kids Museum"}
                </p>

                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "14px",
                    color: "#6e6678",
                    lineHeight: 1.5,
                  }}
                >
                  Gallery:{" "}
                  {museumContext.gallery?.name ||
                    "Canonical Collection"}
                </p>

                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "14px",
                    color: "#6e6678",
                    lineHeight: 1.5,
                  }}
                >
                  Exhibit:{" "}
                  {museumContext.exhibit?.name ||
                    "The GPK Canonical Catalog"}
                </p>
              </div>

              {user && (
                <div
                  style={{
                    marginTop: "20px",
                    paddingTop: "18px",
                    borderTop:
                      "1px solid rgba(80, 70, 100, 0.1)",
                    display: "flex",
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleAddToUniverse(card.id)}
                    disabled={
                      universeObjectIds.has(card.id) ||
                      addingObjectId === card.id
                    }
                    aria-label={
                      universeObjectIds.has(card.id)
                        ? "Object already in My Universe"
                        : "Add Object to My Universe"
                    }
                    title={
                      universeObjectIds.has(card.id)
                        ? "Already in My Universe"
                        : "Add to My Universe"
                    }
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "999px",
                      border:
                        "1px solid rgba(80, 70, 100, 0.16)",
                      background:
                        universeObjectIds.has(card.id)
                          ? "rgba(80, 70, 100, 0.08)"
                          : "#ffffff",
                      color: "#4f465a",
                      fontSize: "24px",
                      lineHeight: 1,
                      cursor:
                        universeObjectIds.has(card.id)
                          ? "default"
                          : "pointer",
                      opacity:
                        addingObjectId === card.id ? 0.55 : 1,
                    }}
                  >
                    {universeObjectIds.has(card.id) ? "✓" : "+"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>

        {filteredCards.length === 0 && (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              color: "#756b82",
            }}
          >
            No artifacts match your search.
          </div>
        )}
      </section>
    </main>
  );
}

/* ============================================================
   Supporting UI
   ============================================================ */

function ContextPill({ label, value }) {
  return (
    <div
      style={{
        padding: "9px 13px",
        borderRadius: "999px",
        background: "rgba(117, 107, 130, 0.08)",
        border:
          "1px solid rgba(117, 107, 130, 0.12)",
      }}
    >
      <span
        style={{
          fontSize: "11px",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "#81778b",
        }}
      >
        {label}
      </span>

      <span
        style={{
          marginLeft: "7px",
          fontSize: "13px",
          fontWeight: 600,
          color: "#4f465a",
        }}
      >
        {value || "—"}
      </span>
    </div>
  );
}

function Metadata({ label, value }) {
  return (
    <div>
      <dt
        style={{
          fontSize: "11px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#81778b",
          marginBottom: "3px",
        }}
      >
        {label}
      </dt>

      <dd
        style={{
          margin: 0,
          fontSize: "14px",
          color: "#4f465a",
        }}
      >
        {value}
      </dd>
    </div>
  );
}