import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, Mail, MapPin, Ticket } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  primavera2027AerialBlocks,
  primavera2027AerialGenres,
  primavera2027MotionBlocks,
  primavera2027MotionGenres,
} from "../../data/convocatoriaPrimavera2027";
import { assets } from "../../data/homeContent";
import { useRegistrationPolicy } from "../../data/registrationPolicy";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";
import { WorkshopSchedule } from "../workshops/WorkshopSchedule";

type CompetitionBlockDay = {
  heading: string;
  items: Array<{ title: string; text: string }>;
};

type CompetitionBlockLegendItem = {
  range: string;
  label: string;
  tone: "motion" | "aerial";
};

type JuryMember = {
  name: string;
  specialty: string;
  image: string;
};

type HotelFeature = {
  name: string;
  image: string;
  title: string;
  copy: string;
  distance: string;
};

type SedeContent = {
  heroTitle: string;
  eventName: string;
  venueName: string;
  heroImage: string;
  location: string;
  mapsUrl?: string;
  date: string;
  metaLabel: string;
  metaValue: string;
  convocatoriaHref?: string;
  edition?: "primavera-2027";
  registrationVenueKey?: string;
  acquisitionClosedLabel?: string;
  acquisitionClosedMessage?: string;
  motionGenres: string[];
  aerialGenres: string[];
  competitionBlocks?: CompetitionBlockDay[];
  competitionBlockLegend?: CompetitionBlockLegendItem[];
  hasWorkshops?: boolean;
  hotel?: HotelFeature;
  jury?: JuryMember[];
};

const defaultMotionGenres = ["Acrojazz", "Ballet", "Belly Dance", "Contemporáneo", "Folklore", "Urbanos", "Jazz", "Lírico", "Open"];
const defaultAerialGenres = ["Tela", "Aro", "Open"];
const primavera2027CompetitionBlocks: CompetitionBlockDay[] = [
  { heading: "Levitate Motion", items: primavera2027MotionBlocks },
  { heading: "Levitate Aerial", items: primavera2027AerialBlocks },
];
const primavera2027CompetitionBlockLegend: CompetitionBlockLegendItem[] = [
  { range: "Bloques 1-3", label: "Motion", tone: "motion" },
  { range: "Bloques 4-7", label: "Aerial", tone: "aerial" },
];
const primavera2027GuideItems = [
  {
    eyebrow: "Motion",
    title: "Géneros, categorías y tiempos",
    text: "Consulta los 10 géneros —incluido Showdance—, formatos, divisiones por edad y duración de cada rutina.",
    href: "/modalidades/levitate-motion/generos",
  },
  {
    eyebrow: "Aerial",
    title: "Aparatos, niveles y obligatorios",
    text: "Revisa los nueve géneros aéreos, categorías, rangos por edad y criterios técnicos de participación.",
    href: "/modalidades/levitate-aerial/evaluacion",
  },
  {
    eyebrow: "Inscripción",
    title: "Costos oficiales 2027",
    text: "Preventa y precio normal por participante, con 50% de descuento en las participaciones adicionales de posición par.",
    href: "/inscripciones#costos",
  },
  {
    eyebrow: "Premiación",
    title: "Medallero, ranking y MVP",
    text: "Conoce los rangos Oro, Plata, Bronce y Participación, además del ranking y premios especiales.",
    href: "/premiacion",
  },
  {
    eyebrow: "Relevé",
    title: "Alumnos crean, maestros interpretan",
    text: "Bases de participación y premio de $5,000 MXN para la rama Motion y para la rama Aerial.",
    href: "/releve",
  },
  {
    eyebrow: "Música",
    title: "Entrega de pista",
    text: "Envía la música con el nombre completo de coreografía, academia, género, modalidad, categoría y división.",
    href: "mailto:musica.levitate@gmail.com",
  },
];
const hotelDocumentDownloads = [
  {
    fileName: "Hotel_Levitate2026.pdf",
    href: "/assets/hotel-levitate-2026.pdf",
  },
];

function downloadHotelDocuments() {
  hotelDocumentDownloads.forEach((documentDownload, index) => {
    window.setTimeout(() => {
      const link = document.createElement("a");
      link.href = documentDownload.href;
      link.download = documentDownload.fileName;
      document.body.append(link);
      link.click();
      link.remove();
    }, index * 120);
  });
}

const sedesContent: Record<"edomex" | "veracruz" | "cdmx", SedeContent> = {
  edomex: {
    heroTitle: "Estado de México",
    eventName: "Teatro Gran Recinto",
    venueName: "Teatro Gran Recinto",
    heroImage: "/assets/sedes-edomex-hero.jpg",
    location: "Tlalnepantla, Edo. Méx.",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Teatro%20El%20Gran%20Recinto%20Tlalnepantla%20Estado%20de%20Mexico",
    date: "13 · 14 · 15\nnoviembre 2026",
    metaLabel: "Status",
    metaValue: "Inscripciones abiertas",
    acquisitionClosedLabel: "Finalizada",
    acquisitionClosedMessage: "¡Gracias por ser parte de Levitate! Nos vemos en tu sede favorita de Primavera 2027.",
    motionGenres: defaultMotionGenres,
    aerialGenres: defaultAerialGenres,
    competitionBlocks: [
      { heading: "14 de noviembre 2026", items: [
        { title: "Bloque 1", text: "Baby + Petite" },
        { title: "Bloque 2", text: "Junior + Teen" },
        { title: "Bloque 3", text: "Senior + Legacy + Relevé" },
        { title: "Bloque 4", text: "Baby + Petite" },
      ] },
      { heading: "15 de noviembre 2026", items: [
        { title: "Bloque 5", text: "Junior" },
        { title: "Bloque 6", text: "Teen + Legacy" },
        { title: "Bloque 7", text: "Seniors + Relevé" },
      ] },
    ],
    competitionBlockLegend: [
      { range: "Bloques 1-3", label: "Motion", tone: "motion" },
      { range: "Bloques 4-7", label: "Aerial", tone: "aerial" },
    ],
    hasWorkshops: true,
    hotel: {
      name: "City Express Plus Mundo E by Marriott",
      image: "/assets/hotel-city-express-mundo-e.png",
      title: "Quédate cerca del escenario.",
      copy: "Nuestro hotel sede para Edo Méx está pensado para quienes viajan con su academia, familia o equipo y quieren moverse fácil durante el evento.",
      distance: "A unos minutos del Teatro Gran Recinto.",
    },
    jury: [
      { name: "Daniel Herrera", specialty: "Acrobacias aéreas · Técnica de piso", image: "/assets/daniel-herrera.jpg" },
      { name: "Renata Pinal", specialty: "Jurada invitada", image: "/assets/renata-pinal.jpg" },
      { name: "Ana Karen Rojas", specialty: "Artista Circense", image: "/assets/ana-karen-rojas.jpg" },
      { name: "Daniel Montalvo", specialty: "Creador escénico", image: "/assets/daniel-montalvo.jpg" },
      { name: "Ivonne Robles", specialty: "Maestra de danza clásica y neoclásica", image: "/assets/ivonne-robles.jpg" },
      { name: "Jorge Díaz de León", specialty: "Jurado invitado", image: "/assets/jorge-diaz-de-leon.png" },
    ],
  },
  veracruz: {
    heroTitle: "Orizaba",
    eventName: "Teatro Ignacio de la Llave",
    venueName: "Teatro Ignacio de la Llave",
    heroImage: "/assets/sedes-orizaba-teatro-ignacio-de-la-llave.webp",
    location: "Teatro Ignacio de la Llave",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Teatro%20Ignacio%20de%20la%20Llave%20Orizaba%20Veracruz",
    date: "27 y 28 de\nfebrero 2027",
    metaLabel: "Status",
    metaValue: "Inscripciones abiertas",
    convocatoriaHref: "/assets/convocatoria-primavera-2027-orizaba-cdmx.pdf",
    edition: "primavera-2027",
    motionGenres: primavera2027MotionGenres.map((genre) => genre.title),
    aerialGenres: primavera2027AerialGenres.map((genre) => genre.title),
    competitionBlocks: primavera2027CompetitionBlocks,
    competitionBlockLegend: primavera2027CompetitionBlockLegend,
  },
  cdmx: {
    heroTitle: "CDMX",
    eventName: "Nuevo Teatro Silvia Pinal",
    venueName: "Nuevo Teatro Silvia Pinal",
    heroImage: "/assets/sedes-cdmx-angel-independencia.jpg",
    location: "Nuevo Teatro Silvia Pinal",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Nuevo%20Teatro%20Silvia%20Pinal%20Ciudad%20de%20Mexico",
    date: "16, 17 y 18 de\nabril 2027",
    metaLabel: "Status",
    metaValue: "Inscripciones abiertas",
    convocatoriaHref: "/assets/convocatoria-primavera-2027-orizaba-cdmx.pdf",
    edition: "primavera-2027",
    registrationVenueKey: "cdmx-2027",
    motionGenres: primavera2027MotionGenres.map((genre) => genre.title),
    aerialGenres: primavera2027AerialGenres.map((genre) => genre.title),
    competitionBlocks: primavera2027CompetitionBlocks,
    competitionBlockLegend: primavera2027CompetitionBlockLegend,
  },
};

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="sedes-section-heading">
      <p>{kicker}</p>
      <h2>{title}</h2>
    </div>
  );
}

function renderBlockText(text: string) {
  const highlightedTerms = new Set(["baby", "junior", "legacy", "petite", "relevé", "senior", "seniors", "teen", "teens"]);
  const renderLevels = (line: string) => line.split(/\b(Baby|Junior|Legacy|Petite|Relevé|Senior|Seniors|Teen|Teens)\b/gi).map((part, index) => (
    highlightedTerms.has(part.toLowerCase())
      ? <span className="sedes-block-level" key={`${part}-${index}`}>{part}</span>
      : part
  ));

  return text.split("\n").map((line, lineIndex) => {
    const modalityMatch = line.match(/^(.*?)\s+-\s+(Motion|Aerial)$/i);

    return (
      <span className="sedes-block-line" key={`${line}-${lineIndex}`}>
        {modalityMatch ? (
          <>
            {renderLevels(modalityMatch[1])}
            <span className="sedes-block-modality">{modalityMatch[2]}</span>
          </>
        ) : renderLevels(line)}
      </span>
    );
  });
}

function splitGenreColumns(genres: string[]) {
  const midpoint = Math.ceil(genres.length / 2);
  return [genres.slice(0, midpoint), genres.slice(midpoint)];
}

function buildJuryLineup(jury: JuryMember[]) {
  const lineup = jury.slice(0, 6);

  while (lineup.length < 6) {
    lineup.push({
      name: "Jurado por confirmar",
      specialty: "Panel Levitate",
      image: assets.community,
    });
  }

  return lineup;
}

type SedesPageProps = {
  venueKey?: keyof typeof sedesContent;
};

export function SedesPage({ venueKey = "veracruz" }: SedesPageProps) {
  const { policy, isVenueAcquisitionClosed, isVenuePaused } = useRegistrationPolicy();
  const venue = sedesContent[venueKey] ?? sedesContent.edomex;
  const registrationVenueKey = venue.registrationVenueKey ?? venueKey;
  const isTemporarilyOpen = policy.temporaryOpeningActive && policy.temporaryOpening?.venue === registrationVenueKey;
  const isRegistrationPaused = isVenuePaused(registrationVenueKey);
  const isAcquisitionClosed = isVenueAcquisitionClosed(registrationVenueKey);
  const isPrimavera2027 = venue.edition === "primavera-2027";
  const registrationHref = isAcquisitionClosed ? "/tienda/foto-video" : "/inscripciones";
  const registrationAction = isAcquisitionClosed ? "Adquirir Foto y Video" : "Inscribirme";
  const hasCompetitionBlocks = Boolean(venue.competitionBlocks?.length);
  const hasRegistrationAction = venueKey === "edomex" || venueKey === "veracruz" || venueKey === "cdmx";
  const juryLineup = venue.jury?.length ? buildJuryLineup(venue.jury) : [];
  const [activeJudgeIndex, setActiveJudgeIndex] = useState(0);
  const juryScrollRegionRef = useRef<HTMLDivElement | null>(null);
  const juryStepRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setActiveJudgeIndex(0);
  }, [venueKey]);

  useEffect(() => {
    let animationFrame = 0;

    const syncActiveJudge = () => {
      const region = juryScrollRegionRef.current;
      const nodes = juryStepRefs.current.slice(0, juryLineup.length).filter((node): node is HTMLButtonElement => Boolean(node));

      if (!region || !nodes.length) {
        return;
      }

      const regionBox = region.getBoundingClientRect();

      if (regionBox.bottom < 0 || regionBox.top > window.innerHeight) {
        return;
      }

      const targetY = window.innerHeight * 0.5;
      let closestIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      nodes.forEach((node) => {
        const nodeIndex = Number(node.dataset.juryIndex);

        if (Number.isNaN(nodeIndex)) {
          return;
        }

        const nodeBox = node.getBoundingClientRect();
        const nodeCenter = nodeBox.top + nodeBox.height / 2;
        const distance = Math.abs(nodeCenter - targetY);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = nodeIndex;
        }
      });

      setActiveJudgeIndex((currentIndex) => (currentIndex === closestIndex ? currentIndex : closestIndex));
    };

    const scheduleSync = () => {
      if (animationFrame) {
        return;
      }

      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0;
        syncActiveJudge();
      });
    };

    scheduleSync();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);

    return () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }

      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
    };
  }, [juryLineup.length, venueKey]);

  useEffect(() => {
    const choice = document.querySelector<HTMLElement>("[data-sedes-modality-choice]");

    if (!choice) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches) {
      choice.classList.add("is-choice-visible");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          choice.classList.add("is-choice-visible");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -22% 0px", threshold: 0.34 },
    );

    observer.observe(choice);
    return () => observer.disconnect();
  }, []);

  return (
    <main className="sedes-page">
      <section className="sedes-hero">
        <LevitateHeader activeLabel="Convocatoria" useRootLinks variant="pill" />
        <img className={`sedes-hero__image sedes-hero__image--${venueKey}`} src={venue.heroImage} alt="" aria-hidden="true" />
        <div className="sedes-hero__shade" aria-hidden="true" />

        <div className="sedes-hero__content">
          <div className="sedes-hero__headline">
            <p className="sedes-kicker">Convocatoria nacional</p>
            <h1>{venue.heroTitle}</h1>
            <strong>{venue.eventName}</strong>
            <div className="sedes-hero__actions">
              {hasRegistrationAction ? (
                <a className="sedes-button sedes-button--primary" href={registrationHref}>
                  {registrationAction} <ArrowRight aria-hidden="true" size={18} />
                </a>
              ) : (
                <span className="sedes-button sedes-button--primary sedes-button--disabled">
                  Próximamente
                </span>
              )}
              {venue.convocatoriaHref ? (
                <a
                  className="sedes-button sedes-button--ghost"
                  href={venue.convocatoriaHref}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver convocatoria PDF <ArrowUpRight aria-hidden="true" size={18} />
                </a>
              ) : null}
            </div>
          </div>

          <div className="sedes-event-info" aria-label="Información principal de la sede">
            <article>
              <MapPin aria-hidden="true" size={24} />
              <span>Lugar</span>
              <p>{venue.location}</p>
              {venue.mapsUrl ? (
                <a href={venue.mapsUrl} target="_blank" rel="noreferrer">
                  Ver en Google Maps <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              ) : null}
            </article>
            <article>
              <CalendarDays aria-hidden="true" size={24} />
              <span>Fecha del evento</span>
              <p>{venue.date}</p>
            </article>
            <article>
              <CheckCircle2 aria-hidden="true" size={24} />
              <span>{venue.metaLabel}</span>
              <p>{isAcquisitionClosed ? venue.acquisitionClosedLabel ?? "Edición concluida" : isRegistrationPaused ? "Registro de coreografías cerrado" : isTemporarilyOpen ? "Coreografías abiertas hoy" : venue.metaValue}</p>
              {isAcquisitionClosed ? (
                <small role="status">{venue.acquisitionClosedMessage ?? policy.acquisitionsMessage}</small>
              ) : isRegistrationPaused || isTemporarilyOpen ? (
                <small role="status">{policy.message}</small>
              ) : null}
            </article>
          </div>
        </div>
      </section>

      <div className="sedes-light-flow" id="convocatoria-sede">
        <section className="sedes-light-section sedes-genres sedes-modalities">
          <div className="sedes-modality-choice" data-sedes-modality-choice>
            <a
              className="sedes-modality-choice__brand sedes-modality-choice__brand--motion"
              href="/modalidades/levitate-motion/generos"
              aria-label="Ver Levitate Motion"
            >
              <img src="/assets/levitate-motion-logo.png" alt="Levitate Motion" />
            </a>

            <div className="sedes-modality-choice__center">
              <p className="sedes-kicker">Modalidades</p>
              <h2>Elige tu forma de competir.</h2>
            </div>

            <a
              className="sedes-modality-choice__brand sedes-modality-choice__brand--aerial"
              href="/modalidades/levitate-aerial/evaluacion"
              aria-label="Ver Levitate Aerial"
            >
              <img src="/assets/levitate-aerial-logo.png" alt="Levitate Aerial" />
            </a>
          </div>
        </section>

        {isPrimavera2027 ? (
          <section className="sedes-light-section sedes-genres sedes-genres--edition" aria-labelledby="sedes-genres-title">
            <div id="sedes-genres-title">
              <SectionHeading kicker="Convocatoria 2027" title="Géneros en competencia." />
            </div>
            <div className="sedes-genre-grid">
              <article className="sedes-genre-card">
                <img src={assets.communityKidsStage} alt="Presentación de Levitate Motion en escenario" loading="lazy" />
                <div>
                  <div>
                    <p className="sedes-genre-card__eyebrow">Levitate Motion</p>
                    <h3>Motion</h3>
                    <p className="sedes-genre-card__label">Diez géneros de danza, incluyendo <em>Showdance</em>.</p>
                  </div>
                  <div className="sedes-genre-list">
                    {splitGenreColumns(venue.motionGenres).map((column, index) => (
                      <ul key={`motion-${index}`}>
                        {column.map((genre) => <li key={genre}>{genre}</li>)}
                      </ul>
                    ))}
                  </div>
                  <a className="sedes-genre-card__link" href="/modalidades/levitate-motion/generos">
                    Ver detalles Motion <ArrowRight aria-hidden="true" size={17} />
                  </a>
                </div>
              </article>

              <article className="sedes-genre-card sedes-genre-card--aerial">
                <div>
                  <div>
                    <p className="sedes-genre-card__eyebrow">Levitate Aerial</p>
                    <h3>Aerial</h3>
                    <p className="sedes-genre-card__label">Nueve géneros y aparatos aéreos.</p>
                  </div>
                  <div className="sedes-genre-list">
                    {splitGenreColumns(venue.aerialGenres).map((column, index) => (
                      <ul key={`aerial-${index}`}>
                        {column.map((genre) => <li key={genre}>{genre}</li>)}
                      </ul>
                    ))}
                  </div>
                  <a className="sedes-genre-card__link" href="/modalidades/levitate-aerial/evaluacion">
                    Ver detalles Aerial <ArrowRight aria-hidden="true" size={17} />
                  </a>
                </div>
                <img src={assets.communityAerial} alt="Presentación de Levitate Aerial en escenario" loading="lazy" />
              </article>
            </div>
          </section>
        ) : null}

        {hasCompetitionBlocks ? (
          <section className="sedes-light-section sedes-blocks">
            <SectionHeading kicker="Cronograma" title="Bloques de competencia." />
            {venue.competitionBlockLegend ? (
              <div className="sedes-block-legend" aria-label="Distribución de modalidades por bloque">
                {venue.competitionBlockLegend.map((item) => (
                  <article className={`sedes-block-legend__item sedes-block-legend__item--${item.tone}`} key={item.range}>
                    <span>{item.range}</span>
                    <strong>{item.label}</strong>
                  </article>
                ))}
              </div>
            ) : null}
            <div className={`sedes-block-columns${venue.competitionBlocks?.length === 1 ? " sedes-block-columns--single" : ""}`}>
              {venue.competitionBlocks?.map((day) => (
                <article className="sedes-block-day" key={day.heading}>
                  <h3>{day.heading}</h3>
                  <div>
                    {day.items.map((item) => (
                      <article key={item.title}>
                        <h4>{item.title}</h4>
                        <p>{renderBlockText(item.text)}</p>
                      </article>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <p className="sedes-note">*La logística puede cambiar.</p>
          </section>
        ) : null}

        {isPrimavera2027 ? (
          <section className="sedes-light-section sedes-convocatoria-guide" aria-labelledby="sedes-guide-title">
            <div id="sedes-guide-title">
              <SectionHeading kicker="Guía de participación" title="Todo para llegar al escenario." />
            </div>
            <div className="sedes-guide-grid">
              {primavera2027GuideItems.map((item) => (
                <a className="sedes-guide-card" href={item.href} key={item.title}>
                  <span>{item.eyebrow}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <em>Consultar <ArrowUpRight aria-hidden="true" size={16} /></em>
                </a>
              ))}
            </div>

            <aside className="sedes-ticket-contact" aria-label="Boletos y contacto de la convocatoria">
              <div>
                <Ticket aria-hidden="true" size={25} />
                <span>Boletos</span>
                <strong>3 boletos obligatorios por participante.</strong>
                <p>Por bloque: $200 preventa / $300 normal · Day Pass: $450 · Full Pass: $600.</p>
              </div>
              <div>
                <Mail aria-hidden="true" size={25} />
                <span>Contacto</span>
                <strong>¿Necesitas ayuda?</strong>
                <p><a href="mailto:Info.levitatemx@gmail.com">Info.levitatemx@gmail.com</a></p>
              </div>
            </aside>
          </section>
        ) : null}
      </div>

      {venue.hasWorkshops ? <WorkshopSchedule /> : null}

      {juryLineup.length ? (
        <section className="sedes-light-section sedes-jury">
          <div className="sedes-jury__header">
            <SectionHeading kicker="LINEUP" title="Panel de Jurados." />
          </div>
          <div className="sedes-jury-sticky" ref={juryScrollRegionRef}>
            <div className="sedes-jury-sticky__visual" aria-hidden="true">
              {juryLineup.map((judge, index) => (
                <figure className={index === activeJudgeIndex ? "is-active" : ""} key={`${judge.name}-visual-${index}`}>
                  <img src={judge.image} alt="" loading={index === 0 ? "eager" : "lazy"} />
                  <figcaption>
                    <strong>{judge.name}</strong>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="sedes-jury-sticky__list">
              {juryLineup.map((judge, index) => (
                <button
                  className={`sedes-jury-step${index === activeJudgeIndex ? " is-active" : ""}`}
                  data-jury-index={index}
                  key={`${judge.name}-${index}`}
                  aria-pressed={index === activeJudgeIndex}
                  onClick={() => setActiveJudgeIndex(index)}
                  onFocus={() => setActiveJudgeIndex(index)}
                  onMouseEnter={() => setActiveJudgeIndex(index)}
                  ref={(node) => {
                    juryStepRefs.current[index] = node;
                  }}
                  type="button"
                >
                  <span className="sedes-jury-step__copy">
                    <span>{judge.name}</span>
                    <small>{judge.specialty}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {venue.hotel ? (
        <section className="sedes-hotel-cta" id="hotel-sede">
          <div className="sedes-hotel-cta__content">
            <p>Hotel sede</p>
            <h2>{venue.hotel.title}</h2>
            <strong>{venue.hotel.name}</strong>
            <span>{venue.hotel.copy}</span>
            <small>{venue.hotel.distance}</small>
            <button onClick={downloadHotelDocuments} type="button">
              Ver hospedaje <ArrowRight aria-hidden="true" size={18} />
            </button>
          </div>
          <figure className="sedes-hotel-cta__media">
            <img src={venue.hotel.image} alt={venue.hotel.name} loading="lazy" />
          </figure>
        </section>
      ) : (
        <section className="sedes-final-cta">
          <img
            className="sedes-final-cta__background"
            src="/assets/sedes-final-cta-minimal-bg.jpg"
            alt=""
            loading="lazy"
            aria-hidden="true"
          />
          <div className="sedes-final-cta__content">
            <p>{hasRegistrationAction ? isAcquisitionClosed ? "Estado de México" : "Siguiente paso" : "Próxima sede"}</p>
            <h2>{hasRegistrationAction ? isAcquisitionClosed ? "Inscripciones cerradas. Foto y Video sigue disponible." : "Asegura tu lugar." : "La próxima sede está en camino."}</h2>
            {hasRegistrationAction ? (
              <a href={registrationHref}>
                {registrationAction} <ArrowRight aria-hidden="true" size={18} />
              </a>
            ) : (
              <span>Muy pronto compartiremos convocatoria y fechas finales.</span>
            )}
          </div>
        </section>
      )}

      <LevitateFooter useRootLinks />
    </main>
  );
}
