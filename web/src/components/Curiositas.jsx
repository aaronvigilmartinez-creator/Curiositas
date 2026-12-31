import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import GpkCollection from "./GpkCollection";
import { useAuth } from "../auth/AuthContext";
import { recordUse, reportError } from "../services/siteService";
import { supabase } from "../services/supabaseClient";

async function fetchAllArtifactGalleryRows() {
  const pageSize = 1000;
  let allRows = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("artifact_galleries")
      .select("gallery_id")
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) {
      return {
        data: null,
        error,
      };
    }

    const rows = data || [];
    allRows = [...allRows, ...rows];

    if (rows.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return {
    data: allRows,
    error: null,
  };
}

export default function Curiositas() {
  const { isOwner } = useAuth();
  const [museums, setMuseums] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [exhibits, setExhibits] = useState([]);
  const [galleryArtifactCounts, setGalleryArtifactCounts] = useState({});
  const [museumArtifactCounts, setMuseumArtifactCounts] = useState({});
  const [selectedMuseum, setSelectedMuseum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadUniverse() {
      try {
        setLoading(true);
        setError(null);

        const [
          museumsResult,
          galleriesResult,
          exhibitsResult,
          galleryArtifactsResult,
        ] = await Promise.all([
          supabase
            .from("museums")
            .select("*")
            .order("name"),

          supabase
            .from("galleries")
            .select("*")
            .order("display_order")
            .order("name"),

          supabase
            .from("exhibits")
            .select("*")
            .order("display_order")
            .order("name"),

          fetchAllArtifactGalleryRows(),
        ]);

        if (museumsResult.error) {
          throw museumsResult.error;
        }

        if (galleriesResult.error) {
          throw galleriesResult.error;
        }

        if (exhibitsResult.error) {
          throw exhibitsResult.error;
        }

        if (galleryArtifactsResult.error) {
          throw galleryArtifactsResult.error;
        }

        const museumData = museumsResult.data || [];
        const galleryData = galleriesResult.data || [];
        const exhibitData = exhibitsResult.data || [];
        const artifactGalleryData =
          galleryArtifactsResult.data || [];

        const galleryCounts = {};

        artifactGalleryData.forEach((row) => {
          if (!row.gallery_id) return;

          galleryCounts[row.gallery_id] =
            (galleryCounts[row.gallery_id] || 0) + 1;
        });

        const museumCounts = {};

        galleryData.forEach((gallery) => {
          const count = galleryCounts[gallery.id] || 0;

          if (!gallery.museum_id) return;

          museumCounts[gallery.museum_id] =
            (museumCounts[gallery.museum_id] || 0) + count;
        });

        setMuseums(museumData);
        setGalleries(galleryData);
        setExhibits(exhibitData);
        setGalleryArtifactCounts(galleryCounts);
        setMuseumArtifactCounts(museumCounts);

        if (museumData.length > 0) {
          const familyMuseum =
            museumData.find(
              (museum) => museum.slug === "family-museum"
            ) || museumData[0];

          setSelectedMuseum(familyMuseum);
        }
      } catch (err) {
        console.error(
          "Curiositas Universe load failed:",
          err
        );
        reportError(`Museums did not load: ${err.message}`);

        setError(
          err.message ||
            "Unable to load the Curiositas Universe."
        );
      } finally {
        setLoading(false);
      }
    }

    loadUniverse();
  }, []);

  const selectedMuseumGalleries = useMemo(() => {
    if (!selectedMuseum) return [];

    return galleries.filter(
      (gallery) =>
        gallery.museum_id === selectedMuseum.id
    );
  }, [galleries, selectedMuseum]);

  const selectedMuseumExhibits = useMemo(() => {
    if (!selectedMuseum) return [];

    return exhibits.filter(
      (exhibit) =>
        exhibit.museum_id === selectedMuseum.id
    );
  }, [exhibits, selectedMuseum]);

  const totalArtifacts = Object.values(
    museumArtifactCounts
  ).reduce((sum, count) => sum + count, 0);

  if (loading) {
    return <LoadingScreen />;
  }

  if (error) {
    return <ErrorScreen error={error} />;
  }

  return (
    <div style={pageStyle}>
      {/* =========================================================
          OBSERVATORY
      ========================================================= */}

      <header style={observatoryStyle}>
        <div style={observatoryGlowStyle} />

        <div style={observatoryContentStyle}>
          <div style={eyebrowLightStyle}>
            Curiositas Observatory
          </div>

          <div style={satelliteStyle}>🛰️</div>

          <h1 style={heroTitleStyle}>Curiositas</h1>

          <p style={heroDescriptionStyle}>
            The primary interface into a personal universe of
            objects, relationships, discovery, and meaning.
          </p>

          <div style={mottoStyle}>
            Curiositas Supra Omnia
          </div>

          <a href="/exhibits/mona-loser/" style={{ ...myCardsLinkStyle, marginRight: "12px" }}>
            Enter the Mona Loser constellation
          </a>
          <Link to="/cards" style={myCardsLinkStyle}>
            My Universe
          </Link>
          {isOwner && (
            <Link to="/cards/site" style={{ ...myCardsLinkStyle, marginLeft: "12px" }}>
              Site
            </Link>
          )}
        </div>
      </header>

      {/* =========================================================
          EXPLORATION NAVIGATION
      ========================================================= */}

      <section style={whiteSectionStyle}>
        <div style={containerStyle}>
          <SectionIntro
            eyebrow="Observatory"
            title="Begin the Journey."
            description="Every exploration begins somewhere. Choose a direction."
          />

          <div style={navigationGridStyle}>
            <NavigationCard
              symbol="🌌"
              title="Universe"
              description="Explore the complete personal cosmos."
            />

            <NavigationCard
              symbol="🔭"
              title="Discover"
              description="Find Objects, Curios, relationships, and meaning."
            />

            <NavigationCard
              symbol="🏛️"
              title="Curate"
              description="Create Museums, Exhibits, and meaningful presentations."
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          UNIVERSE
      ========================================================= */}

      <section style={universeSectionStyle}>
        <div style={containerStyle}>
          <SectionIntro
            eyebrow="Personal Universe"
            title="The Universe is taking shape."
            description="Curiositas begins with one Explorer, one Object, and one story."
          />

          <div style={universeCardStyle}>
            <div style={universeLabelStyle}>
              GALAXIES
            </div>

            <div style={galaxyRowStyle}>
              <div style={galaxySymbolStyle}>🃏</div>

              <div>
                <div style={smallLabelStyle}>
                  PROTOSTAR
                </div>

                <h3 style={galaxyTitleStyle}>
                  Garbage Pail Kids
                </h3>

                <p style={galaxyDescriptionStyle}>
                  The first living collection of the
                  Curiositas Universe.
                </p>
              </div>

              <div style={statusPillStyle}>
                Exploring
              </div>
            </div>

            <div style={universeStatsStyle}>
              <MiniStat
                label="Museums"
                value={museums.length}
              />

              <MiniStat
                label="Galleries"
                value={galleries.length}
              />

              <MiniStat
                label="Exhibits"
                value={exhibits.length}
              />

              <MiniStat
                label="Connected Objects"
                value={totalArtifacts.toLocaleString()}
              />
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          MUSEUMS — DATABASE DRIVEN
      ========================================================= */}

      <section style={museumSectionStyle}>
        <div style={containerStyle}>
          <SectionIntro
            eyebrow="Universe → Museums"
            title="The Museums."
            description="Curated worlds within the Curiositas Universe. These are discovered from the Canon—not hard-coded into the Observatory."
          />

          <div style={museumGridStyle}>
            {museums.map((museum) => {
              const isSelected =
                selectedMuseum?.id === museum.id;

              const artifactCount =
                museumArtifactCounts[museum.id] || 0;

              const museumGalleries = galleries.filter(
                (gallery) =>
                  gallery.museum_id === museum.id
              );

              const museumExhibits = exhibits.filter(
                (exhibit) =>
                  exhibit.museum_id === museum.id
              );

              return (
                <button
                  key={museum.id}
                  onClick={() => {
                    setSelectedMuseum(museum);
                    recordUse(`museum/${museum.slug}`);
                  }}
                  style={{
                    ...museumCardStyle,
                    ...(isSelected
                      ? selectedMuseumCardStyle
                      : {}),
                  }}
                >
                  <div style={museumSymbolStyle}>
                    {museum.slug === "family-museum"
                      ? "👨‍👩‍👧‍👦"
                      : museum.slug ===
                        "garbage-pail-kids-museum"
                      ? "🃏"
                      : "🏛️"}
                  </div>

                  <div style={museumTypeStyle}>
                    {museum.museum_type || "Museum"}
                  </div>

                  <h3 style={museumTitleStyle}>
                    {museum.name}
                  </h3>

                  <p style={museumDescriptionStyle}>
                    {museum.description ||
                      "A curated world within the Curiositas Universe."}
                  </p>

                  <div style={museumMetricsStyle}>
                    <Metric
                      label="Galleries"
                      value={museumGalleries.length}
                    />

                    <Metric
                      label="Exhibits"
                      value={museumExhibits.length}
                    />

                    <Metric
                      label="Objects"
                      value={artifactCount.toLocaleString()}
                    />
                  </div>

                  <div style={exploreLabelStyle}>
                    {isSelected
                      ? "Viewing Museum"
                      : "Explore Museum →"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          SELECTED MUSEUM
      ========================================================= */}

      {selectedMuseum && (
        <section style={selectedMuseumSectionStyle}>
          <div style={containerStyle}>
            <div style={selectedMuseumHeaderStyle}>
              <div>
                <div style={eyebrowStyle}>
                  Museum
                </div>

                <h2 style={selectedMuseumTitleStyle}>
                  {selectedMuseum.name}
                </h2>

                <p style={selectedMuseumDescriptionStyle}>
                  {selectedMuseum.description}
                </p>
              </div>

              <div style={selectedMuseumCountStyle}>
                <strong>
                  {(
                    museumArtifactCounts[
                      selectedMuseum.id
                    ] || 0
                  ).toLocaleString()}
                </strong>

                <span>connected objects</span>
              </div>
            </div>

            {/* Galleries */}

            <div style={{ marginTop: "50px" }}>
              <SectionIntro
                eyebrow="Museum → Galleries"
                title="Galleries."
                description="The living rooms of the Museum—organized spaces where Objects acquire context."
              />

              {selectedMuseumGalleries.length === 0 ? (
                <EmptyState message="No galleries have been established yet." />
              ) : (
                <div style={galleryGridStyle}>
                  {selectedMuseumGalleries.map(
                    (gallery) => {
                      const galleryExhibits =
                        exhibits.filter(
                          (exhibit) =>
                            exhibit.gallery_id ===
                            gallery.id
                        );

                      const objectCount =
                        galleryArtifactCounts[
                          gallery.id
                        ] || 0;

                      return (
                        <GalleryCard
                          key={gallery.id}
                          gallery={gallery}
                          exhibitCount={
                            galleryExhibits.length
                          }
                          objectCount={objectCount}
                        />
                      );
                    }
                  )}
                </div>
              )}
            </div>

            {/* Exhibits */}

            <div style={{ marginTop: "65px" }}>
              <SectionIntro
                eyebrow="Museum → Exhibits"
                title="Exhibits."
                description="Curated presentations where Objects, Context, and Meaning come together."
              />

              {selectedMuseumExhibits.length === 0 ? (
                <EmptyState message="No exhibits have been established yet." />
              ) : (
                <div style={exhibitGridStyle}>
                  {selectedMuseumExhibits.map(
                    (exhibit) => (
                      <ExhibitCard
                        key={exhibit.id}
                        exhibit={exhibit}
                      />
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          PROTOSTAR / GPK
      ========================================================= */}

      <section style={protostarSectionStyle}>
        <div style={containerStyle}>
          <SectionIntro
            eyebrow="Protostar • First Living Collection"
            title="Garbage Pail Kids"
            description="The first living collection of the Curiositas Universe."
          />

          <div style={{ marginTop: "38px" }}>
            <GpkCollection />
          </div>
        </div>
      </section>

      {/* =========================================================
          PHILOSOPHY
      ========================================================= */}

      <footer style={footerStyle}>
        <div style={footerEquationStyle}>
          Explorer + Object + Context = Meaning
        </div>

        <div style={footerMottoStyle}>
          Curiositas Supra Omnia
        </div>
      </footer>
    </div>
  );
}

/* ===============================================================
   COMPONENTS
=============================================================== */

function SectionIntro({
  eyebrow,
  title,
  description,
}) {
  return (
    <div style={sectionIntroStyle}>
      <div style={eyebrowStyle}>{eyebrow}</div>

      <h2 style={sectionTitleStyle}>{title}</h2>

      <p style={sectionDescriptionStyle}>
        {description}
      </p>
    </div>
  );
}

function NavigationCard({
  symbol,
  title,
  description,
}) {
  return (
    <div style={navigationCardStyle}>
      <div style={navigationSymbolStyle}>
        {symbol}
      </div>

      <h3 style={navigationTitleStyle}>{title}</h3>

      <p style={navigationDescriptionStyle}>
        {description}
      </p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div>
      <div style={miniStatValueStyle}>{value}</div>
      <div style={miniStatLabelStyle}>{label}</div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div>
      <div style={metricValueStyle}>{value}</div>
      <div style={metricLabelStyle}>{label}</div>
    </div>
  );
}

function GalleryCard({
  gallery,
  exhibitCount,
  objectCount,
}) {
  return (
    <div style={galleryCardStyle}>
      <div style={galleryIconStyle}>▦</div>

      <div style={galleryTypeStyle}>
        {gallery.gallery_type || "Gallery"}
      </div>

      <h3 style={galleryTitleStyle}>
        {gallery.name}
      </h3>

      <p style={galleryDescriptionStyle}>
        {gallery.description ||
          `${gallery.name} Gallery`}
      </p>

      <div style={galleryStatsStyle}>
        <Metric
          label="Objects"
          value={objectCount.toLocaleString()}
        />

        <Metric
          label="Exhibits"
          value={exhibitCount}
        />
      </div>
    </div>
  );
}

function ExhibitCard({ exhibit }) {
  return (
    <div style={exhibitCardStyle}>
      <div style={exhibitLabelStyle}>
        EXHIBIT
      </div>

      <h3 style={exhibitTitleStyle}>
        {exhibit.name}
      </h3>

      <p style={exhibitDescriptionStyle}>
        {exhibit.description ||
          "A curated presentation within the Museum."}
      </p>

      <div style={exhibitOrderStyle}>
        Display order{" "}
        {exhibit.display_order ?? "—"}
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div style={emptyStateStyle}>
      {message}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div style={loadingScreenStyle}>
      <div style={loadingSatelliteStyle}>🛰️</div>

      <div style={loadingEyebrowStyle}>
        CURIOSITAS OBSERVATORY
      </div>

      <h1 style={loadingTitleStyle}>
        Awakening the Universe
      </h1>

      <p style={loadingTextStyle}>
        Discovering Museums, Galleries, Exhibits,
        and Objects...
      </p>
    </div>
  );
}

function ErrorScreen({ error }) {
  return (
    <div style={errorScreenStyle}>
      <div style={errorIconStyle}>⚠️</div>

      <div style={loadingEyebrowStyle}>
        CURIOSITAS OBSERVATORY
      </div>

      <h1 style={errorTitleStyle}>
        The Universe could not be reached.
      </h1>

      <p style={loadingTextStyle}>
        {error}
      </p>
    </div>
  );
}

/* ===============================================================
   STYLES
=============================================================== */

const pageStyle = {
  minHeight: "100vh",
  background:
    "radial-gradient(circle at top, #090b18 0%, #11152b 34%, #f5f3f9 72%)",
  color: "#17141f",
  fontFamily:
    "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
};

const observatoryStyle = {
  minHeight: "78vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  color: "#ffffff",
  padding: "80px 30px",
  position: "relative",
  overflow: "hidden",
};

const observatoryGlowStyle = {
  position: "absolute",
  width: "520px",
  height: "520px",
  borderRadius: "50%",
  background:
    "radial-gradient(circle, rgba(125,120,255,0.24) 0%, rgba(40,45,100,0.08) 42%, transparent 72%)",
  filter: "blur(8px)",
};

const observatoryContentStyle = {
  position: "relative",
  maxWidth: "900px",
};

const eyebrowLightStyle = {
  fontSize: "13px",
  letterSpacing: "0.3em",
  textTransform: "uppercase",
  opacity: 0.65,
  marginBottom: "22px",
};

const satelliteStyle = {
  fontSize: "64px",
  marginBottom: "18px",
};

const heroTitleStyle = {
  color: "#ffffff",
  fontSize: "clamp(52px, 9vw, 100px)",
  lineHeight: 0.9,
  letterSpacing: "-0.07em",
  margin: 0,
  fontWeight: 750,
};

const heroDescriptionStyle = {
  fontSize: "22px",
  lineHeight: 1.6,
  maxWidth: "680px",
  margin: "30px auto 0",
  color: "rgba(255,255,255,0.72)",
};

const myCardsLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  marginTop: "28px",
  padding: "0 22px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.4)",
  color: "#ffffff",
  fontWeight: 600,
  textDecoration: "none",
};

const mottoStyle = {
  marginTop: "34px",
  fontSize: "13px",
  letterSpacing: "0.2em",
  textTransform: "uppercase",
  color: "rgba(255,255,255,0.45)",
};

const containerStyle = {
  maxWidth: "1200px",
  margin: "0 auto",
};

const whiteSectionStyle = {
  background: "#ffffff",
  padding: "65px 30px",
};

const universeSectionStyle = {
  background:
    "linear-gradient(180deg, #ffffff 0%, #f7f5fa 100%)",
  padding: "70px 30px",
};

const museumSectionStyle = {
  background: "#f7f5fa",
  padding: "75px 30px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const selectedMuseumSectionStyle = {
  background: "#ffffff",
  padding: "80px 30px 100px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const protostarSectionStyle = {
  background: "#ffffff",
  padding: "75px 30px 100px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const sectionIntroStyle = {
  maxWidth: "760px",
};

const eyebrowStyle = {
  fontSize: "12px",
  letterSpacing: "0.16em",
  textTransform: "uppercase",
  color: "#81778b",
  marginBottom: "8px",
};

const sectionTitleStyle = {
  fontSize: "42px",
  letterSpacing: "-0.045em",
  margin: 0,
};

const sectionDescriptionStyle = {
  fontSize: "17px",
  lineHeight: 1.55,
  color: "#756b82",
  marginTop: "12px",
};

const navigationGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(3, minmax(0, 1fr))",
  gap: "18px",
  marginTop: "32px",
};

const navigationCardStyle = {
  padding: "30px",
  minHeight: "170px",
  borderRadius: "20px",
  background: "#faf9fc",
  border:
    "1px solid rgba(80, 70, 100, 0.1)",
  boxShadow:
    "0 8px 30px rgba(50, 40, 70, 0.05)",
};

const navigationSymbolStyle = {
  fontSize: "32px",
  marginBottom: "18px",
};

const navigationTitleStyle = {
  margin: 0,
  fontSize: "23px",
  letterSpacing: "-0.025em",
};

const navigationDescriptionStyle = {
  marginTop: "8px",
  marginBottom: 0,
  color: "#756b82",
  lineHeight: 1.5,
  fontSize: "14px",
};

const universeCardStyle = {
  marginTop: "35px",
  padding: "35px",
  borderRadius: "24px",
  background: "#ffffff",
  border:
    "1px solid rgba(80, 70, 100, 0.12)",
  boxShadow:
    "0 15px 50px rgba(50, 40, 70, 0.08)",
};

const universeLabelStyle = {
  fontSize: "12px",
  letterSpacing: "0.15em",
  textTransform: "uppercase",
  color: "#81778b",
  marginBottom: "12px",
};

const galaxyRowStyle = {
  display: "flex",
  alignItems: "center",
  gap: "22px",
};

const galaxySymbolStyle = {
  fontSize: "46px",
};

const smallLabelStyle = {
  fontSize: "12px",
  color: "#81778b",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
};

const galaxyTitleStyle = {
  margin: "5px 0",
  fontSize: "30px",
  letterSpacing: "-0.04em",
};

const galaxyDescriptionStyle = {
  margin: 0,
  color: "#756b82",
  lineHeight: 1.5,
};

const statusPillStyle = {
  marginLeft: "auto",
  padding: "8px 13px",
  borderRadius: "999px",
  background: "#f1eff6",
  color: "#665b72",
  fontSize: "12px",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};

const universeStatsStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(4, minmax(0, 1fr))",
  gap: "20px",
  marginTop: "30px",
  paddingTop: "25px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const miniStatValueStyle = {
  fontSize: "24px",
  fontWeight: 700,
};

const miniStatLabelStyle = {
  marginTop: "4px",
  fontSize: "12px",
  color: "#81778b",
  textTransform: "uppercase",
  letterSpacing: "0.1em",
};

const museumGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(2, minmax(0, 1fr))",
  gap: "20px",
  marginTop: "38px",
};

const museumCardStyle = {
  textAlign: "left",
  padding: "32px",
  borderRadius: "22px",
  background: "#ffffff",
  border:
    "1px solid rgba(80, 70, 100, 0.11)",
  boxShadow:
    "0 12px 38px rgba(50, 40, 70, 0.06)",
  cursor: "pointer",
  fontFamily: "inherit",
  transition:
    "transform 160ms ease, box-shadow 160ms ease",
};

const selectedMuseumCardStyle = {
  border:
    "1px solid rgba(80, 70, 100, 0.28)",
  boxShadow:
    "0 18px 50px rgba(50, 40, 70, 0.12)",
};

const museumSymbolStyle = {
  fontSize: "42px",
  marginBottom: "16px",
};

const museumTypeStyle = {
  fontSize: "11px",
  letterSpacing: "0.15em",
  textTransform: "uppercase",
  color: "#81778b",
};

const museumTitleStyle = {
  margin: "7px 0",
  fontSize: "28px",
  letterSpacing: "-0.04em",
};

const museumDescriptionStyle = {
  color: "#756b82",
  lineHeight: 1.55,
  minHeight: "54px",
};

const museumMetricsStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(3, minmax(0, 1fr))",
  gap: "12px",
  marginTop: "25px",
  paddingTop: "20px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const metricValueStyle = {
  fontSize: "20px",
  fontWeight: 700,
};

const metricLabelStyle = {
  marginTop: "3px",
  fontSize: "10px",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "#81778b",
};

const exploreLabelStyle = {
  marginTop: "24px",
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "#5d526a",
};

const selectedMuseumHeaderStyle = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-end",
  justifyContent: "space-between",
  gap: "30px",
};

const selectedMuseumTitleStyle = {
  fontSize: "52px",
  letterSpacing: "-0.055em",
  margin: 0,
};

const selectedMuseumDescriptionStyle = {
  maxWidth: "700px",
  color: "#756b82",
  fontSize: "18px",
  lineHeight: 1.6,
  marginTop: "15px",
};

const selectedMuseumCountStyle = {
  minWidth: "170px",
  padding: "22px",
  borderRadius: "18px",
  background: "#f7f5fa",
  textAlign: "center",
};

const galleryGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(3, minmax(0, 1fr))",
  gap: "16px",
  marginTop: "30px",
};

const galleryCardStyle = {
  padding: "26px",
  borderRadius: "18px",
  background: "#faf9fc",
  border:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const galleryIconStyle = {
  fontSize: "28px",
  marginBottom: "15px",
};

const galleryTypeStyle = {
  fontSize: "10px",
  letterSpacing: "0.14em",
  textTransform: "uppercase",
  color: "#81778b",
};

const galleryTitleStyle = {
  margin: "7px 0",
  fontSize: "23px",
  letterSpacing: "-0.03em",
};

const galleryDescriptionStyle = {
  color: "#756b82",
  lineHeight: 1.5,
  fontSize: "14px",
  minHeight: "43px",
};

const galleryStatsStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(2, minmax(0, 1fr))",
  gap: "15px",
  marginTop: "20px",
  paddingTop: "16px",
  borderTop:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const exhibitGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(2, minmax(0, 1fr))",
  gap: "16px",
  marginTop: "30px",
};

const exhibitCardStyle = {
  padding: "28px",
  borderRadius: "18px",
  background: "#faf9fc",
  border:
    "1px solid rgba(80, 70, 100, 0.1)",
};

const exhibitLabelStyle = {
  fontSize: "10px",
  letterSpacing: "0.14em",
  textTransform: "uppercase",
  color: "#81778b",
};

const exhibitTitleStyle = {
  margin: "8px 0",
  fontSize: "25px",
  letterSpacing: "-0.035em",
};

const exhibitDescriptionStyle = {
  color: "#756b82",
  lineHeight: 1.5,
};

const exhibitOrderStyle = {
  marginTop: "18px",
  fontSize: "11px",
  color: "#81778b",
};

const emptyStateStyle = {
  marginTop: "30px",
  padding: "35px",
  borderRadius: "18px",
  background: "#f7f5fa",
  color: "#756b82",
  border:
    "1px dashed rgba(80, 70, 100, 0.18)",
};

const footerStyle = {
  background: "#090b18",
  color: "#ffffff",
  textAlign: "center",
  padding: "70px 30px",
};

const footerEquationStyle = {
  fontSize: "18px",
  color: "rgba(255,255,255,0.72)",
  marginBottom: "14px",
};

const footerMottoStyle = {
  fontSize: "13px",
  letterSpacing: "0.22em",
  textTransform: "uppercase",
  color: "rgba(255,255,255,0.45)",
};

const loadingScreenStyle = {
  minHeight: "100vh",
  background: "#090b18",
  color: "#ffffff",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  padding: "30px",
};

const loadingSatelliteStyle = {
  fontSize: "54px",
  marginBottom: "24px",
};

const loadingEyebrowStyle = {
  fontSize: "12px",
  letterSpacing: "0.25em",
  textTransform: "uppercase",
  color: "rgba(255,255,255,0.5)",
};

const loadingTitleStyle = {
  fontSize: "42px",
  letterSpacing: "-0.04em",
  margin: "15px 0",
};

const loadingTextStyle = {
  color: "rgba(255,255,255,0.62)",
  maxWidth: "600px",
  lineHeight: 1.6,
};

const errorScreenStyle = {
  ...loadingScreenStyle,
  background: "#120b10",
};

const errorIconStyle = {
  fontSize: "48px",
  marginBottom: "20px",
};

const errorTitleStyle = {
  fontSize: "38px",
  letterSpacing: "-0.04em",
  margin: "15px 0",
};