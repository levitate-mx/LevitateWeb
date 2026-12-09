import { FileText } from "lucide-react";
import { primavera2027AerialGenres, primavera2027Divisions } from "../../data/convocatoriaPrimavera2027";
import { assets } from "../../data/homeContent";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

const convocatoria2027PdfHref = "/assets/convocatoria-primavera-2027-orizaba-cdmx.pdf";
const aerialObligatoriosPdfHref = "/assets/niveles-obligatorios-aerial-otono-2026.pdf";

const aerialCategories = [
  {
    title: "Un mismo aparato",
    text: "Los participantes comparten el mismo aparato durante la rutina.",
    formats: ["Solo", "Dueto", "Terna"],
  },
  {
    title: "Aparato individual",
    text: "Cada participante trabaja en su propio aparato durante la presentación.",
    formats: ["Solo", "Dúo", "Trío"],
  },
];

const aerialLevels = [
  { title: "Nudo" },
  { title: "Principiante" },
  { title: "Intermedio" },
  { title: "Avanzado" },
  { title: "Elite" },
  { title: "Relevé", label: "Nueva" },
];

const aerialMusicRequirements = [
  {
    id: "deadline",
    content: (
      <>
        Deberá ser subida por el responsable de academia en el <a href="/registro/academias">registro</a> a más tardar 15 días antes del evento.
      </>
    ),
  },
  { id: "format", content: "Formato MP3." },
  {
    id: "name",
    content: "Debe nombrar el archivo de la siguiente forma: Nombre de la coreografía - Academia/Escuela - Modalidad y género - Categoría - División.",
  },
];

function AerialProgram() {
  return (
    <section className="rules-aerial-program" aria-label="Guía de competencia Aerial">
      <div className="rules-aerial-program__section rules-aerial-program__section--genres">
        <div className="rules-aerial-program__heading">
          <p className="rules-aerial-kicker">Géneros que participan</p>
          <h2>Aparatos en competencia.</h2>
        </div>
        <div className="rules-aerial-genre-grid">
          {primavera2027AerialGenres.map((genre) => (
            <article className="rules-aerial-genre-card" key={genre.title}>
              <h3>{genre.title}</h3>
              <p>{genre.text}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="rules-aerial-program__section rules-aerial-program__section--categories">
        <div className="rules-aerial-program__heading">
          <p className="rules-aerial-kicker">Categorías</p>
          <h2>Formatos de participación.</h2>
        </div>
        <div className="rules-aerial-category-grid">
          {aerialCategories.map((category) => (
            <article className="rules-aerial-category-card" key={category.title}>
              <div>
                <h3>{category.title}</h3>
                <p>{category.text}</p>
              </div>
              <ul aria-label={`Formatos de ${category.title}`}>
                {category.formats.map((format) => (
                  <li key={format}>{format}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>

      <div className="rules-aerial-program__section rules-aerial-program__section--divisions">
        <div className="rules-aerial-program__heading">
          <p className="rules-aerial-kicker">Divisiones</p>
          <h2>Rangos por edad.</h2>
        </div>
        <div className="rules-aerial-division-table" role="table" aria-label="Divisiones por edad">
          <div className="rules-aerial-division-table__head" role="row">
            <span role="columnheader">División</span>
            <span role="columnheader">Edades</span>
            <span role="columnheader">Tiempo de ejecución solos - dúos - tríos</span>
          </div>
          {primavera2027Divisions.map((item) => (
            <div className="rules-aerial-division-table__row" role="row" key={item.division}>
              <strong role="cell" data-label="División">
                {item.division}
              </strong>
              <span role="cell" data-label="Edades">
                {item.ages}
              </span>
              <span role="cell" data-label="Solos - dúos - tríos">
                {item.time}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rules-aerial-program__section rules-aerial-program__section--levels" id="niveles-aerial">
        <div className="rules-aerial-program__heading">
          <p className="rules-aerial-kicker">Niveles y obligatorios</p>
          <h2>Niveles técnicos.</h2>
        </div>
        <div className="rules-aerial-levels">
          <div className="rules-aerial-levels__copy">
            <p>
              Los niveles se eligen de acuerdo con el dominio técnico del participante y los obligatorios
              correspondientes. Esto permite evaluar con mayor claridad la dificultad, limpieza y control de cada
              rutina.
            </p>
            <p>
              Referencia histórica: el PDF disponible corresponde a Otoño 2026 y no sustituye la convocatoria
              Primavera 2027.
            </p>
            <a
              aria-label="Descargar PDF de obligatorios Aerial Otono 2026"
              className="rules-aerial-download"
              download="NIVELES - OBLIGATORIOS AERIAL OTONO 2026.pdf"
              href={aerialObligatoriosPdfHref}
            >
              <FileText aria-hidden="true" size={18} />
              <span>Obligatorios Aerial · Otoño 2026</span>
              <small>Archivo de referencia · Descargar PDF</small>
            </a>
          </div>
          <div className="rules-aerial-level-list" aria-label="Niveles de Levitate Aerial">
            {aerialLevels.map((level) => (
              <article className={level.label ? "is-new" : ""} key={level.title}>
                {level.label ? <span>{level.label}</span> : null}
                <strong>{level.title}</strong>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="rules-aerial-program__section rules-aerial-program__section--music">
        <div className="rules-aerial-program__heading">
          <p className="rules-aerial-kicker">Entrega</p>
          <h2>Música.</h2>
        </div>
        <ul className="rules-aerial-music-list">
          {aerialMusicRequirements.map((requirement) => (
            <li key={requirement.id}>{requirement.content}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function RulesPage() {
  return (
    <main className="ed-guide rules-page rules-page--aerial levitate-home-redesign">
      <LevitateHeader activeLabel="Modalidades" useRootLinks variant="pill" />

      <section className="rules-hero">
        <div className="rules-hero__copy">
          <p className="rules-eyebrow">MODALIDAD</p>
          <h1>
            <span className="rules-title__line">Levitate </span>
            <span className="rules-title__accent">Aerial</span>
          </h1>
          <a
            className="rules-hero__download"
            download="CONVOCATORIA LEVITATE PRIMAVERA 2027.pdf"
            href={convocatoria2027PdfHref}
          >
            <FileText aria-hidden="true" size={18} />
            <span>Convocatoria 2027</span>
          </a>
        </div>

        <div className="rules-hero__mark" aria-hidden="true">
          <img src={assets.communityAerial} alt="" fetchPriority="high" />
          <div>
            <span>Levitate MX</span>
            <strong>L</strong>
          </div>
        </div>
      </section>

      <AerialProgram />
      <LevitateFooter useRootLinks />
    </main>
  );
}
