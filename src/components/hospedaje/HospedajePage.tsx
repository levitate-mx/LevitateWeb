import { ArrowRight, MapPin } from "lucide-react";
import { LevitateFooter } from "../home/LevitateFooter";
import { LevitateHeader } from "../home/LevitateHeader";

export function HospedajePage() {
  return (
    <main className="hospedaje-page levitate-home-redesign">
      <LevitateHeader activeLabel="Convocatoria" useRootLinks variant="pill" />

      <section className="hospedaje-hero">
        <figure className="hospedaje-hero__media">
          <img src="/assets/hotel-city-express-mundo-e.png" alt="City Express Plus Mundo E by Marriott" />
        </figure>
        <div className="hospedaje-hero__content">
          <p>Archivo de hospedaje · Estado de México · Otoño 2026</p>
          <h1>Hotel sede 2026.</h1>
          <strong>City Express Plus Mundo E by Marriott</strong>
          <span>
            Esta información corresponde a la edición concluida de Estado de México y se conserva como referencia.
          </span>
        </div>
      </section>

      <section className="hospedaje-info" id="documentos-hospedaje">
        <div>
          <p>Ubicación de la edición 2026</p>
          <h2>A unos minutos del teatro sede de Estado de México.</h2>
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
        <a href="/sedes/estado-de-mexico">
          Ver archivo de la sede Edo. Méx. <ArrowRight aria-hidden="true" size={18} />
        </a>
      </section>

      <LevitateFooter useRootLinks />
    </main>
  );
}
