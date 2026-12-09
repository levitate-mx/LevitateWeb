import { ArrowRight, FileText, MapPin } from "lucide-react";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

const lodgingDocuments = [
  {
    title: "Información del hotel · archivo 2026",
    description: "Documento histórico de la edición Estado de México · Otoño 2026.",
    href: "/assets/hotel-levitate-2026.pdf",
  },
];

export function HospedajePage() {
  return (
    <main className="hospedaje-page levitate-home-redesign editorial-event">
      <LevitateHeader activeLabel="Convocatoria" useRootLinks variant="pill" />

      <section className="hospedaje-hero">
        <figure className="hospedaje-hero__media">
          <img src="/assets/hotel-city-express-mundo-e.png" alt="City Express Plus Mundo E by Marriott" />
        </figure>
        <div className="hospedaje-hero__content">
          <p>Archivo de hospedaje · Estado de México · Otoño 2026</p>
          <h1>Hotel sede <em>2026.</em></h1>
          <strong>City Express Plus Mundo E by Marriott</strong>
          <span>
            Esta información corresponde a la edición concluida de Estado de México y se conserva como referencia.
          </span>
        </div>
      </section>

      <section className="hospedaje-info" id="documentos-hospedaje">
        <div>
          <p>Ubicación de la edición 2026</p>
          <h2>A unos minutos del teatro sede de <em>Estado de México.</em></h2>
        </div>
        <article>
          <MapPin aria-hidden="true" size={28} />
          <div>
            <strong>City Express Plus Mundo E by Marriott</strong>
            <span>
              Este hotel formó parte de la logística de Estado de México · Otoño 2026.
            </span>
          </div>
        </article>
        <article>
          <div className="hospedaje-info__marker">01</div>
          <div>
            <strong>Documento de la edición concluida</strong>
            <span>
              Consulta el documento únicamente como referencia histórica; no representa una oferta vigente para 2027.
            </span>
          </div>
        </article>
        <div className="hospedaje-documents" aria-label="Documentos de hospedaje">
          {lodgingDocuments.map((document) => (
            <a href={document.href} key={document.href} rel="noreferrer" target="_blank">
              <FileText aria-hidden="true" size={26} />
              <span>
                <strong>{document.title}</strong>
                <small>{document.description}</small>
              </span>
              <ArrowRight aria-hidden="true" size={18} />
            </a>
          ))}
        </div>
        <a href="/sedes/estado-de-mexico">
          Ver archivo de la sede Edo. Méx. <ArrowRight aria-hidden="true" size={18} />
        </a>
      </section>

      <LevitateFooter useRootLinks />
    </main>
  );
}
