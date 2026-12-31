import { useState } from "react";
import { Link } from "react-router-dom";
import Dial from "../sky/Dial";
import WhereAmI from "../sky/WhereAmI";
import { pickSky, skyUrl } from "../sky/skies";
import "../sky/sky.css";
import "./meaning.css";

const CHOICES = [
  ["Object", ["The Mona Loser card", "The Mona Lisa"]],
  ["Explorer", ["A ten-year-old", "A painter"]],
  ["Context", ["A schoolyard, 1986", "A museum, today"]],
];
// Keyed by the three choices above, in order.
const MEANINGS = {
  "000": "A gross joke worth trading your lunch for.",
  "001": "Proof that something from your pocket can hang on a wall.",
  "010": "A famous pose, smuggled to children in a pack of gum.",
  "011": "A parody that has earned a label of its own.",
  100: "The lady on the postcard who looks like the kid on the card.",
  101: "A small picture behind a very big crowd.",
  110: "The face you keep trying to draw from memory.",
  111: "Edges so soft you can’t find where the smile begins.",
};

function TryIt() {
  const [picked, setPicked] = useState([0, 0, 0]);
  const key = picked.join("");
  return (
    <section className="mn-try" aria-labelledby="try-title">
      <h2 id="try-title">Change one and see</h2>
      <div className="mn-choices">
        {CHOICES.map(([name, options], i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            {options.map((label, n) => (
              <button key={label} type="button" aria-pressed={picked[i] === n} onClick={() => setPicked(picked.map((v, j) => (j === i ? n : v)))}>{label}</button>
            ))}
          </fieldset>
        ))}
      </div>
      <p className="mn-result" aria-live="polite"><span>= Meaning</span><strong key={key}>{MEANINGS[key]}</strong></p>
    </section>
  );
}

export default function Meaning() {
  const [sky] = useState(pickSky);
  return (
    <div className="mn">
      <div className="mn-sky" style={{ backgroundImage: `linear-gradient(#02040a8c, #02040abf), url(${skyUrl(sky)})` }} />
      <header className="mn-bar">
        <Link to="/">Curiositas</Link>
        <WhereAmI sky={sky} />
      </header>
      <div className="mn-top">
        <Dial />
        <h1><span>Object + Explorer + Context</span> = Meaning</h1>
      </div>
      <main className="mn-text">
        <p className="mn-lead">Curiositas is a universe of interconnected knowledge where every object is a potential beginning, every connection is an invitation, and every journey is shaped by the curiosity of the Explorer.</p>

        <dl className="mn-terms">
          <div><dt>Object</dt><dd>A card, a painting, a coin, a book. Objects are not the destination. Objects are the beginning.</dd></div>
          <div><dt>Explorer</dt><dd>You. Every person who enters is an Explorer. There is no prescribed beginning and no predetermined end.</dd></div>
          <div><dt>Context</dt><dd>When and where the two of you meet, and everything that object is connected to.</dd></div>
          <div><dt>Meaning</dt><dd>What emerges between them. Change any one of the three, and meaning may change as well.</dd></div>
        </dl>

        <TryIt />

        <section>
          <h2>What it isn’t</h2>
          <p>Curiositas is not a database. It is not a search engine. It is not merely a museum.</p>
          <p className="mn-say">Museums preserve history. Curiositas preserves meaning.</p>
        </section>

        <section>
          <h2>Why it takes its time</h2>
          <p>Most of the web is built to hand you an answer and send you on your way. Curiositas favors exploration over efficiency whenever the two are in conflict.</p>
          <p>It does not seek to end curiosity with an answer. It seeks to deepen curiosity with the next meaningful question. Mystery is an invitation.</p>
        </section>

        <section>
          <h2>How it began</h2>
          <p>It started with a collector who couldn’t always remember which cards he already owned. He bought some of them twice, and missed that others came in more than one version.</p>
          <p>Then he looked closer at his Garbage Pail Kids. The cards were packed with history and culture, and he began to wonder why certain names kept coming back. One of them led to the Mona Lisa.</p>
        </section>

        <section>
          <h2>What it’s meant to become</h2>
          <p>Today there is one constellation to wander and one catalog that is still growing. The hope is a place that belongs to many Explorers, where each one makes it larger and wiser.</p>
          <p>Picture a galaxy for cards, others for art, books, stamps and coins, and lines running between them wherever one object has something to say about another.</p>
        </section>

        <section>
          <h2>How it handles what’s known</h2>
          <p>Curiositas keeps the best-supported record of an object separate from what people add to it. Contributions enrich that record without replacing it, and what is still uncertain is allowed to stay uncertain.</p>
        </section>

        <footer>
          <p className="mn-say">Curiositas Supra Omnia</p>
          <p>Curiosity above all.</p>
          <p className="mn-ways"><a href="/exhibits/mona-loser/">Follow the Mona Loser</a><Link to="/">Return to the stars</Link></p>
        </footer>
      </main>
    </div>
  );
}
