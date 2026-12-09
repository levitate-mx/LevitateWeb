import { ArrowUpRight } from "lucide-react";
import "./editorial-story.css";

const benefits = [
  { title: "Escenario de alto nivel", text: "La producción, la sede y el ritmo de cada bloque acompañan tu presentación." },
  { title: "Criterio de jueceo", text: "Conoce cómo se evalúa tu pieza y recibe comentarios para seguir creciendo." },
  { title: "Formación que eleva", text: "Workshops y recursos para llegar al escenario con más técnica, intención y seguridad." },
  { title: "Comunidad única", text: "Bailarines, artistas aéreos y academias de México y otros países comparten el escenario." },
];

const stats = [
  { value: "+900", label: "participaciones" },
  { value: "+250", label: "academias" },
  { value: "16", label: "Estados de la República" },
  { value: "90%", label: "repite la experiencia" },
  { value: "2", label: "sedes actuales" },
];

const sponsors = [
  { name: "Electrolit", logo: "/assets/electrolit-logo.png", className: "ed-partners__electrolit", width: 331, height: 150 },
  { name: "AEParty", logo: "/assets/sponsor-aeparty.png", className: "ed-partners__aeparty", width: 1127, height: 217 },
  { name: "VideoImagen Digital", logo: "/assets/sponsor-videoimagen-digital.png", className: "ed-partners__videoimagen", width: 1001, height: 926 },
];

const sponsorMessage = "¡Hola! Me gustaría ser sponsor de la siguiente edición de Levitate. ¿Me pueden compartir las opciones de patrocinio para mi marca?";
const sponsorWhatsAppUrl = `https://wa.me/5217774920775?text=${encodeURIComponent(sponsorMessage)}`;

export function EditorialStory() {
  return (
    <>
      <section className="ed-story" id="categorías" aria-labelledby="ed-story-heading">
        <div className="ed-story__spread">
          <img className="ed-story__stage" src="/assets/visuals/community-floor-spotlight.jpg" alt="Una bailarina extiende los brazos bajo la luz del escenario." loading="lazy" width="1800" height="1200" />
          <div className="ed-story__opener">
            <p className="ed-story__kicker">La experiencia Levitate</p>
            <h2 id="ed-story-heading">Porque el talento merece un escenario <em>a su altura.</em></h2>
          </div>
        </div>
        <div className="ed-story__backstage">
          <img src="/assets/visuals/gallery-community.jpg" alt="Un equipo reunido entre bastidores antes de salir a escena." loading="lazy" width="1586" height="992" />
          <div className="ed-story__notes">
            {benefits.map(({ title, text }) => (
              <div className="ed-story__note" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
        <dl className="ed-stats" id="premios" aria-label="Levitate en números">
          {stats.map(({ value, label }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ed-partners" aria-labelledby="ed-partners-heading">
        <div className="ed-partners__content">
          <p className="ed-partners__kicker">Sponsors</p>
          <h2 id="ed-partners-heading">Aliados que elevan la <em>experiencia.</em></h2>
          <p className="ed-partners__invite">¿Quieres que tu marca sea sponsor de la próxima edición?</p>
          <a className="ed-partners__action" href={sponsorWhatsAppUrl}>Escríbenos por WhatsApp <ArrowUpRight aria-hidden="true" size={15} /></a>
        </div>
        <ul className="ed-partners__marks" aria-label="Nuestros sponsors">
          {sponsors.map(({ name, logo, className, width, height }) => (
            <li key={name}><img className={className} src={logo} alt={name} loading="lazy" width={width} height={height} /></li>
          ))}
        </ul>
      </section>
    </>
  );
}
