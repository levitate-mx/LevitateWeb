import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Droplets,
  ShieldCheck,
  Shirt,
} from "lucide-react";
import { assets } from "../../data/homeContent";
import { useDeferredDecorativeVideo } from "../../hooks/useDeferredDecorativeVideo";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

const workshopIconBase = "/assets/icons/workshops";

const disciplines = [
  { label: "Telas", icon: `${workshopIconBase}/telas.png` },
  { label: "Aro", icon: `${workshopIconBase}/aro.png` },
  { label: "Trapecio", icon: `${workshopIconBase}/trapecio.png` },
  { label: "Cintas", icon: `${workshopIconBase}/cintas.png` },
  { label: "Flex", icon: `${workshopIconBase}/flex.png` },
  { label: "Expresión corporal", icon: `${workshopIconBase}/expresion-corporal.png` },
  { label: "Jazz", icon: `${workshopIconBase}/jazz.png` },
  { label: "Urban", icon: `${workshopIconBase}/urban.png` },
];

const basics = [
  {
    title: "Agua",
    copy: "Para mantenerte hidratado durante el entrenamiento.",
    icon: Droplets,
  },
  {
    title: "Ropa cómoda",
    copy: "Usa ropa que te permita moverte con libertad y seguridad. También está permitido acceder con el uniforme representativo de tu academia o escuela.",
    icon: Shirt,
  },
  {
    title: "Responsable mayor de edad",
    copy: "Las academias o escuelas que asistan a los workshops deberán contar con una persona responsable mayor de edad presente en todo momento.",
    icon: ShieldCheck,
  },
];

export function WorkshopsPage() {
  const [isExperienceOverlayVisible, setIsExperienceOverlayVisible] = useState(true);
  const [isExperienceVideoReady, setIsExperienceVideoReady] = useState(false);
  const experienceOverlayTimer = useRef<number | null>(null);
  const { containerRef: experienceVideoRef, shouldRenderVideo: shouldRenderExperienceVideo } =
    useDeferredDecorativeVideo<HTMLElement>("700px");

  const scheduleExperienceOverlayHide = useCallback(() => {
    if (experienceOverlayTimer.current !== null) {
      window.clearTimeout(experienceOverlayTimer.current);
    }

    experienceOverlayTimer.current = window.setTimeout(() => {
      setIsExperienceOverlayVisible(false);
    }, 4200);
  }, []);

  const revealExperienceOverlay = useCallback(() => {
    setIsExperienceOverlayVisible(true);
    scheduleExperienceOverlayHide();
  }, [scheduleExperienceOverlayHide]);

  useEffect(() => {
    revealExperienceOverlay();
    window.addEventListener("scroll", revealExperienceOverlay, { passive: true });
    window.addEventListener("pointermove", revealExperienceOverlay, { passive: true });

    return () => {
      window.removeEventListener("scroll", revealExperienceOverlay);
      window.removeEventListener("pointermove", revealExperienceOverlay);

      if (experienceOverlayTimer.current !== null) {
        window.clearTimeout(experienceOverlayTimer.current);
      }
    };
  }, [revealExperienceOverlay]);

  return (
    <main className="workshops-page levitate-home-redesign editorial-event">
      <section className="workshops-hero" id="workshops">
        <img
          className="workshops-hero__image"
          src="/assets/workshops-hero-motion-4.jpg"
          alt="Grupo de bailarinas de Motion en el escenario de Levitate."
        />
        <LevitateHeader activeLabel="Workshops" useRootLinks variant="pill" />
        <div className="workshops-hero__content">
          <p className="workshops-kicker">Workshops Levitate · 2027</p>
          <h1>Entrena con <em>intención.</em></h1>
          <strong>La siguiente experiencia está en camino.</strong>
          <p>Próximamente publicaremos sedes, disciplinas, docentes y horarios.</p>
        </div>
      </section>

      <section className="workshops-light-section workshops-intro">
        <div className="workshops-intro__layout">
          <article className="workshops-intro__copy">
            <h2>
              <span>Más que una clase,</span>
              <span>una experiencia</span>
              <span>formativa.</span>
            </h2>
            <p>
              Cada workshop está diseñado para entrenar, inspirar y potenciar tu arte. Vivirás una experiencia única con
              docentes invitados de alto nivel.
            </p>
          </article>

          <figure className="workshops-intro__media">
            <img
              src="/assets/workshops-experiencia-formativa.jpg"
              alt="Participantes entrenando en una experiencia formativa Levitate."
              loading="lazy"
            />
          </figure>

          <article className="workshops-intro__audience">
            <p className="workshops-light-kicker">¿Quién puede tomarlos?</p>
            <p>
              Los workshops son para toda la comunidad apasionada por el vuelo en sus múltiples disciplinas. Encuentra
              opciones para cada nivel, objetivo y momento de tu camino artístico.
            </p>
          </article>

          <div className="workshops-intro__disciplines">
            <h3>DISCIPLINAS</h3>
            <div className="workshops-disciplines" aria-label="Disciplinas de workshops">
              {disciplines.map((discipline) => (
                <span key={discipline.label}>
                  <span
                    aria-hidden="true"
                    className="workshops-discipline-icon"
                    style={{ "--workshops-discipline-icon": `url(${discipline.icon})` } as CSSProperties}
                  />
                  {discipline.label}
                </span>
              ))}
            </div>
          </div>

          <div className="workshops-note workshops-note--wide">
            <img
              className="workshops-inline-icon"
              src={`${workshopIconBase}/info.png`}
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
            La programación de Workshops 2027 está en preparación. Publicaremos aquí todos los detalles en cuanto estén
            confirmados.
          </div>
        </div>
      </section>

      <section className="workshops-light-section workshops-coming-soon" aria-labelledby="workshops-2027-title">
        <div className="workshops-coming-soon__inner">
          <div className="workshops-coming-soon__copy">
            <p className="workshops-kicker">Workshops 2027</p>
            <h2 id="workshops-2027-title">Muy pronto, todos los <em>detalles.</em></h2>
            <p>
              Estamos preparando una nueva programación para elevar tu entrenamiento. Muy pronto conocerás las sedes,
              disciplinas, docentes y horarios de esta edición.
            </p>
          </div>
          <div className="workshops-coming-soon__status" aria-label="Programación 2027 en preparación">
            <span>Edición</span>
            <strong>2027</strong>
            <small>Programación en preparación</small>
          </div>
        </div>
      </section>

      <section
        className={[
          "workshops-experience",
          isExperienceOverlayVisible ? "" : "is-overlay-hidden",
          shouldRenderExperienceVideo && isExperienceVideoReady ? "" : "is-video-loading",
        ].filter(Boolean).join(" ")}
        onFocus={revealExperienceOverlay}
        onPointerMove={revealExperienceOverlay}
        ref={experienceVideoRef}
      >
        <div className="levitate-video-fallback" aria-hidden="true" />
        {shouldRenderExperienceVideo ? (
          <video
            className="workshops-experience__background"
            aria-hidden="true"
            autoPlay
            loop
            muted
            playsInline
            poster={assets.community}
            preload="none"
            onCanPlay={() => setIsExperienceVideoReady(true)}
            onLoadedData={() => setIsExperienceVideoReady(true)}
          >
            <source src="/assets/videos/talleres-mix.mp4" type="video/mp4" />
          </video>
        ) : null}
        <div className="workshops-experience__overlay">
          <div className="workshops-experience__copy">
            <p className="workshops-kicker">Lo que se vive en workshops</p>
            <h2>Aprender. Conectar. <em>Inspirar.</em></h2>
          </div>
        </div>
      </section>

      <section className="workshops-light-section workshops-basics">
        <div className="workshops-section-head workshops-section-head--light">
          <p className="workshops-light-kicker">Antes de tomar tu workshop</p>
          <h2>Para vivir la mejor experiencia</h2>
        </div>
        <div className="workshops-basics__grid">
          {basics.map((basic) => {
            const Icon = basic.icon;
            return (
            <article key={basic.title}>
              <Icon aria-hidden="true" size={44} strokeWidth={2.15} />
              <div>
                <h3>{basic.title}</h3>
                <p>{basic.copy}</p>
              </div>
            </article>
            );
          })}
        </div>
      </section>

      <LevitateFooter useRootLinks />
    </main>
  );
}
