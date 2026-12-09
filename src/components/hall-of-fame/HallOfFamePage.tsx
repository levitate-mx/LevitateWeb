import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Download, MapPin } from "lucide-react";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

type MvpPerformance = {
  academy: string;
  heroImage?: string;
  image: string;
  imageClassName?: string;
  sortOrder: number;
  title: string;
  venue: string;
  year: string;
};

const mvpPerformances: MvpPerformance[] = [
  {
    sortOrder: 202302,
    year: "Otoño 2023",
    title: "Barracuda",
    academy: "Ventuerion",
    venue: "CDMX",
    image: "/assets/mvp-barracuda-2023-left.jpg",
  },
  {
    sortOrder: 202401,
    year: "Primavera 2024",
    title: "Paint in Black",
    academy: "Dance Forum",
    venue: "CDMX",
    heroImage: "/assets/mvp-paint-in-black-2024-hero.jpg",
    image: "/assets/mvp-paint-in-black-2024.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
  { sortOrder: 202402, year: "Otoño 2024", title: "Zozobra", academy: "Spiralis", venue: "CDMX", image: "/assets/mvp-zozobra-2024.jpg" },
  {
    sortOrder: 202501,
    year: "Edición de archivo",
    title: "Querida Yo",
    academy: "Ars Nova",
    venue: "Puebla",
    image: "/assets/mvp-querida-yo-2024.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
  {
    sortOrder: 202502,
    year: "Primavera 2025",
    title: "Party, Party, Party",
    academy: "Stiletto Estudio de Danza",
    venue: "San Luis Potosí",
    image: "/assets/mvp-party-party-party-2025-slp.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
  {
    sortOrder: 202503,
    year: "Edición de archivo",
    title: "La Forma",
    academy: "Release Danza de Alto Rendimiento",
    venue: "CDMX",
    image: "/assets/mvp-la-forma-otono-2026-cdmx.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
  {
    sortOrder: 202601,
    year: "Primavera 2026",
    title: "Run",
    academy: "Release Danza de Alto Rendimiento",
    venue: "Veracruz",
    image: "/assets/mvp-run-primavera-2026-veracruz.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
  {
    sortOrder: 202602,
    year: "Primavera 2026",
    title: "El Nahual",
    academy: "Azquil",
    venue: "CDMX",
    image: "/assets/mvp-el-nahual-primavera-2026-cdmx.jpg",
    imageClassName: "levitate-mvp-card__image--fill levitate-mvp-card__image--nahual",
  },
  {
    sortOrder: 202603,
    year: "Primavera 2026",
    title: "Instruction",
    academy: "Plataforma studio",
    venue: "Puebla",
    image: "/assets/mvp-instruction-primavera-2026-puebla.jpg",
    imageClassName: "levitate-mvp-card__image--fill",
  },
].sort((left, right) => right.sortOrder - left.sortOrder);

const scholarshipDownload = {
  label: "Becados Edo. México 2027",
  href: "/assets/becados-levitate-2027-edomex.pdf",
};

export function HallOfFamePage() {
  const [activeMvpIndex, setActiveMvpIndex] = useState(0);
  const activePerformance = mvpPerformances[activeMvpIndex] ?? mvpPerformances[0];
  const previousPerformance = mvpPerformances[(activeMvpIndex - 1 + mvpPerformances.length) % mvpPerformances.length];
  const nextPerformance = mvpPerformances[(activeMvpIndex + 1) % mvpPerformances.length];

  const showMvp = (step: number) => {
    setActiveMvpIndex((currentIndex) => (currentIndex + step + mvpPerformances.length) % mvpPerformances.length);
  };

  const selectMvp = (index: number) => {
    setActiveMvpIndex(index);
    window.requestAnimationFrame(() => {
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("mvps")?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  };

  return (
    <main className="levitate-page levitate-home-redesign hall-fame-page">
      <section className="hall-fame-shell">
        <section className="levitate-hof" id="mvps">
          <LevitateHeader activeLabel="Salón de la fama" useRootLinks variant="pill" />

          <img
            alt=""
            aria-hidden="true"
            className="levitate-hof__hero-image"
            src={activePerformance.heroImage ?? activePerformance.image}
          />

          <div className="levitate-hof__content">
            <article className="levitate-hof__featured">
              <header className="levitate-hof__page-intro">
                <small>Archivo Levitate</small>
                <h1>Salón de la fama</h1>
                <p>MVPs que hicieron historia en el escenario Levitate.</p>
              </header>

              <div className="levitate-hof__selection" aria-atomic="true" aria-live="polite">
                <span className="levitate-hof__counter">
                  MVP {activeMvpIndex + 1} de {mvpPerformances.length}
                </span>
                <h2>{activePerformance.title}</h2>
                <dl>
                  <div>
                    <dt><Building2 aria-hidden="true" size={18} /> Academia</dt>
                    <dd>{activePerformance.academy}</dd>
                  </div>
                  <div>
                    <dt><MapPin aria-hidden="true" size={18} /> Sede</dt>
                    <dd>
                      {activePerformance.venue}
                      {" · "}
                      {activePerformance.year}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="levitate-hof__controls">
                <button
                  aria-label={`Ver MVP anterior: ${previousPerformance.title}`}
                  onClick={() => showMvp(-1)}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" size={22} />
                </button>
                <button
                  aria-label={`Ver siguiente MVP: ${nextPerformance.title}`}
                  onClick={() => showMvp(1)}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" size={22} />
                </button>
              </div>
            </article>
          </div>
        </section>

        <section className="levitate-hof-archive" aria-labelledby="hall-of-fame-archive-title">
          <div className="levitate-hof-archive__head">
            <div>
              <p className="levitate-eyebrow">Archivo MVP</p>
              <h2 id="hall-of-fame-archive-title">Elige una historia.</h2>
            </div>
            <p>
              Recorre las presentaciones reconocidas por su presencia, técnica y huella en el escenario.
            </p>
          </div>

          <div className="levitate-hof-archive__grid" aria-label="MVPs del Salón de la Fama">
            {mvpPerformances.map((performance, index) => (
              <button
                aria-label={`Ver a ${performance.title}, ${performance.venue}, ${performance.year}`}
                aria-pressed={index === activeMvpIndex}
                className={`levitate-hof-archive__card${index === activeMvpIndex ? " is-active" : ""}`}
                key={`${performance.title}-${performance.sortOrder}`}
                onClick={() => selectMvp(index)}
                type="button"
              >
                <img
                  alt=""
                  aria-hidden="true"
                  className={performance.imageClassName}
                  loading="lazy"
                  src={performance.image}
                />
                <span>{performance.year}</span>
                <strong>{performance.title}</strong>
                <small>{performance.academy} · {performance.venue}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="levitate-scholarships" id="becados" aria-labelledby="scholarships-title">
          <div className="levitate-scholarships__grid">
            <div className="levitate-scholarships__copy">
              <p className="levitate-eyebrow">Reconocimiento Levitate</p>
              <h2 id="scholarships-title">
                <span>Becados</span>
                {" "}
                de próxima edición
              </h2>
              <strong>Los mejores puntajes de la competencia.</strong>
              <p>
                Este reconocimiento impulsa a quienes dejaron una marca especial en el escenario. Las becas celebran
                su nivel, disciplina y presencia para que sigan entrenando, creciendo y compitiendo dentro de Levitate.
              </p>
              <div className="levitate-scholarships__actions">
                <span className="levitate-scholarships__edition">{scholarshipDownload.label}</span>
                <a
                  aria-label={`Descargar PDF: ${scholarshipDownload.label}`}
                  className="levitate-scholarships__download"
                  download="becados-levitate-2027-edomex.pdf"
                  href={scholarshipDownload.href}
                >
                  <Download aria-hidden="true" size={20} />
                  Descargar PDF
                </a>
              </div>
            </div>

          </div>
        </section>
      </section>

      <LevitateFooter />
    </main>
  );
}
