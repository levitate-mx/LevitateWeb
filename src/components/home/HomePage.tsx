import { ArrowDown, ArrowRight, ArrowUpRight, Play, Square } from "lucide-react";
import { useState } from "react";
import { assets } from "../../data/homeContent";
import { EditorialStory } from "./EditorialStory";
import { LevitateFooter } from "./LevitateFooter";
import { LevitateHeader } from "./LevitateHeader";
import "./editorial-home.css";
import "./editorial-nav.css";

const venues = [
  {
    title: "Teatro Ignacio de la Llave",
    city: "Orizaba",
    date: "27 y 28 de febrero",
    image: "/assets/sedes-orizaba-teatro-ignacio-de-la-llave.webp",
    href: "/sedes/orizaba",
  },
  {
    title: "Nuevo Teatro Silvia Pinal",
    city: "Ciudad de México",
    date: "16, 17 y 18 de abril",
    image: "/assets/sedes-cdmx-angel-independencia.jpg",
    href: "/sedes/cdmx",
  },
];

function HomeCover() {
  const [showFilm, setShowFilm] = useState(false);
  const [filmError, setFilmError] = useState(false);

  return (
    <section className="levitate-home-hero ed-cover" id="inicio" aria-labelledby="ed-cover-title">
      <picture className="ed-cover__media">
        <source media="(max-aspect-ratio: 4/5)" srcSet={assets.communityDuoSilks} />
        <img src={assets.hero} alt="" fetchPriority="high" />
      </picture>
      {showFilm && (
        <video className="ed-cover__film" src="/assets/levitate-home-hero.mp4"
          autoPlay muted playsInline aria-hidden="true" tabIndex={-1}
          onEnded={() => setShowFilm(false)}
          onError={() => { setShowFilm(false); setFilmError(true); }}
        />
      )}
      <LevitateHeader activeLabel="Inicio" variant="pill" />
      <div className="ed-cover__layout">
        <div className="ed-cover__copy">
          <p className="ed-meta ed-cover__season">Primavera 2027</p>
          <h1 id="ed-cover-title">Competir se siente <em>distinto.</em></h1>
          <div className="ed-cover__actions">
            <a className="ed-button" href="#convocatorias">Explorar sedes <ArrowDown size={15} /></a>
            <a className="ed-link" href="/inscripciones">Inscribirme <ArrowUpRight size={15} /></a>
          </div>
        </div>
        {filmError ? (
          <span className="ed-meta" role="status">Video no disponible</span>
        ) : (
          <button className="ed-cover__play" type="button" onClick={() => setShowFilm(!showFilm)}>
            <span>{showFilm ? <Square size={12} /> : <Play size={13} />}</span>
            {showFilm ? "Detener video" : "Ver el video"}
          </button>
        )}
      </div>
    </section>
  );
}

function VenueSpread() {
  return (
    <section className="ed-venues" id="convocatorias" aria-labelledby="ed-venues-title">
      <header className="ed-venues__heading">
        <h2 id="ed-venues-title">Próximas <em>sedes.</em></h2>
        <p className="ed-meta">Primavera 2027</p>
      </header>
      <div className="ed-venues__spread">
        {venues.map((venue) => (
          <article className="ed-venue" key={venue.href}>
            <a href={venue.href} className="ed-venue__link">
              <div className="ed-venue__photo"><img src={venue.image} alt="" loading="lazy" /></div>
              <div className="ed-venue__caption">
                <p className="ed-meta">{venue.date}</p>
                <h3>{venue.city}</h3>
                <p className="ed-venue__theatre">{venue.title}</p>
                <span className="ed-venue__open">Ver convocatoria <ArrowRight size={16} /></span>
              </div>
            </a>
            {venue.href === "/sedes/cdmx" && (
              <a className="ed-venue__credit" href="/creditos-de-imagen.html">Fotografía de Carl Campbell</a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <main className="levitate-page levitate-home-redesign ed-home" aria-label="Competencia Nacional de Danza">
      <HomeCover />
      <VenueSpread />
      <EditorialStory />
      <LevitateFooter />
    </main>
  );
}
