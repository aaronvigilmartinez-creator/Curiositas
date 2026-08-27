import GpkCollection from "./GpkCollection";

const galaxies = [
  {
    name: "Garbage Pail Kids",
    label: "Protostar",
    symbol: "🃏",
    description:
      "The first living collection of the Curiositas Universe.",
    status: "Exploring",
  },
];

const museumGalleries = [
  "Aaron",
  "Harrison",
  "Harry",
  "Madeline",
  "Maddie",
  "Katherine",
  "Katie",
];

export default function Curiositas() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #090b18 0%, #11152b 34%, #f5f3f9 72%)",
        color: "#17141f",
        fontFamily:
          "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* OBSERVATORY */}
      <header
        style={{
          minHeight: "78vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          color: "#ffffff",
          padding: "80px 30px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "520px",
            height: "520px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(125,120,255,0.24) 0%, rgba(40,45,100,0.08) 42%, transparent 72%)",
            filter: "blur(8px)",
          }}
        />

        <div
          style={{
            position: "relative",
            maxWidth: "900px",
          }}
        >
          <div
            style={{
              fontSize: "13px",
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              opacity: 0.65,
              marginBottom: "22px",
            }}
          >
            Curiositas Observatory
          </div>

          <div
            style={{
              fontSize: "64px",
              marginBottom: "18px",
            }}
          >
            🛰️
          </div>

          <h1
            style={{
              fontSize: "clamp(52px, 9vw, 100px)",
              lineHeight: 0.9,
              letterSpacing: "-0.07em",
              margin: 0,
              fontWeight: 750,
            }}
          >
            Curiositas
          </h1>

          <p
            style={{
              fontSize: "22px",
              lineHeight: 1.6,
              maxWidth: "680px",
              margin: "30px auto 0",
              color: "rgba(255,255,255,0.72)",
            }}
          >
            The primary interface into a personal universe of objects,
            relationships, discovery, and meaning.
          </p>

          <div
            style={{
              marginTop: "34px",
              fontSize: "13px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            Curiositas Supra Omnia
          </div>
        </div>
      </header>

      {/* EXPLORATION NAVIGATION */}
      <section
        style={{
          background: "#ffffff",
          padding: "65px 30px",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
          }}
        >
          <SectionIntro
            eyebrow="Observatory"
            title="Begin the Journey."
            description="Every exploration begins somewhere. Choose a direction."
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(3, minmax(0, 1fr))",
              gap: "18px",
              marginTop: "32px",
            }}
          >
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

      {/* UNIVERSE */}
      <section
        style={{
          background:
            "linear-gradient(180deg, #ffffff 0%, #f7f5fa 100%)",
          padding: "70px 30px",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
          }}
        >
          <SectionIntro
            eyebrow="Personal Universe"
            title="The Universe is taking shape."
            description="Curiositas begins with one Explorer, one Object, and one story."
          />

          <div
            style={{
              marginTop: "35px",
              padding: "35px",
              borderRadius: "24px",
              background: "#ffffff",
              border:
                "1px solid rgba(80, 70, 100, 0.12)",
              boxShadow:
                "0 15px 50px rgba(50, 40, 70, 0.08)",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "#81778b",
                marginBottom: "12px",
              }}
            >
              Galaxy
            </div>

            {galaxies.map((galaxy) => (
              <div
                key={galaxy.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "22px",
                }}
              >
                <div
                  style={{
                    fontSize: "46px",
                  }}
                >
                  {galaxy.symbol}
                </div>

                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#81778b",
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                    }}
                  >
                    {galaxy.label}
                  </div>

                  <h3
                    style={{
                      margin: "5px 0",
                      fontSize: "30px",
                      letterSpacing: "-0.04em",
                    }}
                  >
                    {galaxy.name}
                  </h3>

                  <p
                    style={{
                      margin: 0,
                      color: "#756b82",
                      lineHeight: 1.5,
                    }}
                  >
                    {galaxy.description}
                  </p>
                </div>

                <div
                  style={{
                    marginLeft: "auto",
                    padding: "8px 13px",
                    borderRadius: "999px",
                    background: "#f1eff6",
                    color: "#665b72",
                    fontSize: "12px",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  {galaxy.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAMILY MUSEUM */}
      <section
        style={{
          background: "#f7f5fa",
          padding: "70px 30px",
          borderTop:
            "1px solid rgba(80, 70, 100, 0.1)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
          }}
        >
          <SectionIntro
            eyebrow="Museum"
            title="Family Museum"
            description="A curated space for the people, objects, memories, stories, and connections that make this Universe ours."
          />

          <div
            style={{
              marginTop: "35px",
              display: "grid",
              gridTemplateColumns:
                "repeat(4, minmax(0, 1fr))",
              gap: "14px",
            }}
          >
            {museumGalleries.map((gallery) => (
              <div
                key={gallery}
                style={{
                  padding: "24px",
                  minHeight: "105px",
                  borderRadius: "16px",
                  background: "#ffffff",
                  border:
                    "1px solid rgba(80, 70, 100, 0.1)",
                  boxShadow:
                    "0 8px 25px rgba(50, 40, 70, 0.05)",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#81778b",
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    marginBottom: "8px",
                  }}
                >
                  Gallery
                </div>

                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: 650,
                  }}
                >
                  {gallery}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROTOSTAR */}
      <section
        style={{
          background: "#ffffff",
          padding: "75px 30px 100px",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
          }}
        >
          <SectionIntro
            eyebrow="Protostar • First Living Collection"
            title="Garbage Pail Kids"
            description="The first living collection of the Curiositas Universe."
          />

          <div
            style={{
              marginTop: "38px",
              paddingTop: "20px",
            }}
          >
            <GpkCollection />
          </div>
        </div>
      </section>

      {/* PHILOSOPHY */}
      <footer
        style={{
          background: "#090b18",
          color: "#ffffff",
          textAlign: "center",
          padding: "70px 30px",
        }}
      >
        <div
          style={{
            fontSize: "18px",
            color: "rgba(255,255,255,0.72)",
            marginBottom: "14px",
          }}
        >
          Explorer + Object + Context = Meaning
        </div>

        <div
          style={{
            fontSize: "13px",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.45)",
          }}
        >
          Curiositas Supra Omnia
        </div>
      </footer>
    </div>
  );
}

function SectionIntro({ eyebrow, title, description }) {
  return (
    <div style={{ maxWidth: "760px" }}>
      <div
        style={{
          fontSize: "12px",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: "#81778b",
          marginBottom: "8px",
        }}
      >
        {eyebrow}
      </div>

      <h2
        style={{
          fontSize: "42px",
          letterSpacing: "-0.045em",
          margin: 0,
        }}
      >
        {title}
      </h2>

      <p
        style={{
          fontSize: "17px",
          lineHeight: 1.55,
          color: "#756b82",
          marginTop: "12px",
        }}
      >
        {description}
      </p>
    </div>
  );
}

function NavigationCard({ symbol, title, description }) {
  return (
    <div
      style={{
        padding: "30px",
        minHeight: "170px",
        borderRadius: "20px",
        background: "#faf9fc",
        border:
          "1px solid rgba(80, 70, 100, 0.1)",
        boxShadow:
          "0 8px 30px rgba(50, 40, 70, 0.05)",
      }}
    >
      <div
        style={{
          fontSize: "32px",
          marginBottom: "18px",
        }}
      >
        {symbol}
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: "23px",
          letterSpacing: "-0.025em",
        }}
      >
        {title}
      </h3>

      <p
        style={{
          marginTop: "8px",
          marginBottom: 0,
          color: "#756b82",
          lineHeight: 1.5,
          fontSize: "14px",
        }}
      >
        {description}
      </p>
    </div>
  );
}