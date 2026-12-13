import { Check, ChevronDown, History, MapPin } from "lucide-react";
import { academyRegistrationVenues, type AcademyVenue } from "./academyRegistration";
import "./AdminEventPicker.css";

const archivedEvents: AcademyVenue[] = [
  { eventId: "edomex-2026-otono", value: "edomex", city: "Estado de México", startDate: "2026-11-13", dates: "Noviembre 2026", label: "Estado de México · Noviembre 2026" },
  { eventId: "puebla-2026", value: "puebla", city: "Puebla", startDate: "2026-06-07", dates: "Junio 2026", label: "Puebla · Junio 2026" },
  { eventId: "cdmx-2026", value: "cdmx", city: "CDMX", startDate: "2026-05-29", dates: "Mayo 2026", label: "CDMX · Mayo 2026" },
];

export const adminEvents = [...academyRegistrationVenues, ...archivedEvents];

export function adminEventFromLocation() {
  const eventId = new URLSearchParams(window.location.search).get("sede");
  return adminEvents.find((event) => event.eventId === eventId) ?? adminEvents[0];
}

export function AdminEventPicker({ selected, directory, onChange }: {
  selected: AcademyVenue | null;
  directory: boolean;
  onChange: (event: AcademyVenue | null) => void;
}) {
  const archived = archivedEvents.find((event) => event.eventId === selected?.eventId);
  return (
    <div className="admin-editions" role="group" aria-label="Sede de administración">
      <span className="admin-editions__label"><MapPin size={16} aria-hidden="true" />Sede</span>
      <div className="admin-editions__options">
        {academyRegistrationVenues.map((event) => (
          <button type="button" key={event.eventId} aria-pressed={selected?.eventId === event.eventId}
            onClick={() => onChange(event)}>
            {event.city}
            {selected?.eventId === event.eventId ? <Check aria-hidden="true" size={15} /> : null}
          </button>
        ))}
        {directory ? (
          <button type="button" aria-pressed={!selected} onClick={() => onChange(null)}>Sin sede</button>
        ) : null}
      </div>
      <span className="admin-editions__date">{archived ? "Archivo" : selected?.dates ?? "Registros sin asignar"}</span>
      <label className={`admin-editions__history${archived ? " is-current" : ""}`}>
        <History size={15} aria-hidden="true" />
        <select value={archived?.eventId ?? ""} aria-label="Historial de sedes"
          onChange={(e) => {
            const event = archivedEvents.find((option) => option.eventId === e.target.value);
            if (event) onChange(event);
          }}>
          <option disabled value="">Historial</option>
          {archivedEvents.map((event) => <option key={event.eventId} value={event.eventId}>{event.label}</option>)}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </label>
    </div>
  );
}
