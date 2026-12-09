import { FileText } from "lucide-react";
import { primavera2027Divisions, primavera2027MotionGenres } from "../../data/convocatoriaPrimavera2027";
import { assets } from "../../data/homeContent";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

const convocatoria2027PdfHref = "/assets/convocatoria-primavera-2027-orizaba-cdmx.pdf";

const motionCategories = [
  {
    title: "Solo",
    text: "Una persona en escena durante toda la presentación.",
    formats: ["1 participante"],
  },
  {
    title: "Dúo",
    text: "Dos participantes comparten la misma coreografía y propuesta escénica.",
    formats: ["2 participantes"],
  },
  {
    title: "Trío",
    text: "Tres participantes compiten dentro de una misma presentación.",
    formats: ["3 participantes"],
  },
  {
    title: "Grupo",
    text: "Cuatro o más participantes integran una coreografía colectiva.",
    formats: ["4+ participantes"],
  },
];

const motionMusicRequirements = [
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

export function MotionGenresPage() {
  return (
    <main className="ed-guide rules-page rules-page--aerial levitate-home-redesign motion-genres-page motion-genres-page--redesign">
      <LevitateHeader activeLabel="Modalidades" useRootLinks variant="pill" />

      <section className="rules-hero motion-genres-hero-redesign" id="generos-motion">
        <div className="rules-hero__copy">
          <p className="rules-eyebrow">MODALIDAD</p>
          <h1>
            <span className="rules-title__line">Levitate </span>
            <span className="rules-title__accent">Motion</span>
          </h1>
          <a className="rules-hero__download" download="CONVOCATORIA LEVITATE PRIMAVERA 2027.pdf" href={convocatoria2027PdfHref}>
            <FileText aria-hidden="true" size={18} />
            <span>Convocatoria 2027</span>
          </a>
        </div>

        <div className="rules-hero__mark" aria-hidden="true">
          <img src={assets.communityKidsStage} alt="" fetchPriority="high" />
          <div>
            <span>Levitate MX</span>
            <strong>L</strong>
          </div>
        </div>
      </section>

      <section className="rules-aerial-program motion-program" aria-label="Guía de competencia Motion">
        <div className="rules-aerial-program__section rules-aerial-program__section--genres">
          <div className="rules-aerial-program__heading">
            <p className="rules-aerial-kicker">Géneros que participan</p>
            <h2>Estilos en competencia.</h2>
          </div>
          <div className="rules-aerial-genre-grid motion-program__genre-grid">
            {primavera2027MotionGenres.map((genre) => (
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
          <div className="rules-aerial-category-grid motion-program__category-grid">
            {motionCategories.map((category) => (
              <article className="rules-aerial-category-card" key={category.title}>
                <div>
                  <h3>{category.title}</h3>
                  <p>{category.text}</p>
                </div>
                <ul aria-label={`Formato ${category.title}`}>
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
          <div className="rules-aerial-division-table" role="table" aria-label="Divisiones por edad y tiempo de ejecución">
            <div className="rules-aerial-division-table__head" role="row">
              <span role="columnheader">División</span>
              <span role="columnheader">Edades</span>
              <span role="columnheader">Tiempo de ejecución</span>
            </div>
            {primavera2027Divisions.map((item) => (
              <div className="rules-aerial-division-table__row" role="row" key={item.division}>
                <strong role="cell" data-label="División">
                  {item.division}
                </strong>
                <span role="cell" data-label="Edades">
                  {item.ages}
                </span>
                <span role="cell" data-label="Tiempo de ejecución">
                  {item.time}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rules-aerial-program__section rules-aerial-program__section--music">
          <div className="rules-aerial-program__heading">
            <p className="rules-aerial-kicker">Entrega</p>
            <h2>Música.</h2>
          </div>
          <ul className="rules-aerial-music-list">
            {motionMusicRequirements.map((requirement) => (
              <li key={requirement.id}>{requirement.content}</li>
            ))}
          </ul>
        </div>
      </section>

      <LevitateFooter useRootLinks />
    </main>
  );
}
