import type { RegistrationPolicy } from "../../../shared/registration-policy.js";

export const academyRegistrationVenues = [
  {
    value: "veracruz",
    eventId: "orizaba-2027",
    city: "Orizaba",
    dates: "6 y 7 de marzo de 2027",
    startDate: "2027-03-06",
    label: "Orizaba - 6 y 7 de marzo de 2027",
  },
  {
    value: "cdmx-2027",
    eventId: "cdmx-2027",
    city: "CDMX",
    dates: "16, 17 y 18 de abril de 2027",
    startDate: "2027-04-16",
    label: "CDMX · Nuevo Teatro Silvia Pinal - 16, 17 y 18 de abril 2027",
  },
];

export function getAcademyRegistrationOptions(
  policy: Pick<RegistrationPolicy, "acquisitionsClosedVenues" | "pausedVenues">,
) {
  return academyRegistrationVenues.map((venue) => {
    const closure = policy.acquisitionsClosedVenues.includes(venue.value)
      ? "Inscripciones cerradas"
      : policy.pausedVenues.includes(venue.value)
        ? "Registro de coreografías pausado"
        : "";
    return {
      ...venue,
      label: closure ? `${venue.city} · ${closure}` : venue.label,
      disabled: Boolean(closure),
      closure,
    };
  });
}

export type AcademyVenue = (typeof academyRegistrationVenues)[number];

type Person = { id: string };
type EventDance = {
  eventId: string;
  participants: Person[];
  choreographers: Person[];
};

export function getAcademyEventRecords<
  Dance extends EventDance,
  Participant extends Person,
  Teacher extends Person,
  Order extends { eventId?: string },
>(
  eventId: string,
  records: { dances: Dance[]; participants: Participant[]; choreographers: Teacher[]; inscriptionOrders: Order[] },
) {
  if (!academyRegistrationVenues.some((venue) => venue.eventId === eventId)) {
    return { dances: [], participants: [], choreographers: [], inscriptionOrders: [] };
  }
  const dances = records.dances.filter((dance) => dance.eventId === eventId);
  const participantIds = new Set(dances.flatMap((dance) => dance.participants.map((person) => person.id)));
  const teacherIds = new Set(dances.flatMap((dance) => dance.choreographers.map((person) => person.id)));
  return {
    dances,
    participants: records.participants.filter((person) => participantIds.has(person.id)),
    choreographers: records.choreographers.filter((person) => teacherIds.has(person.id)),
    inscriptionOrders: records.inscriptionOrders.filter((order) => order.eventId === eventId),
  };
}

type AcademyOrder = {
  curp: string;
  orderType?: string;
  status: string;
  lineItems?: { id: string }[];
};

// A paid order covers only the choreographies included in it. The same dancer
// can add another routine later or have a separate order in another edition.
export function getAcademyPaymentLabel(
  person: Person & { curp: string },
  dances: (EventDance & { id: string })[],
  orders: AcademyOrder[],
) {
  const identifier = person.curp.trim().toUpperCase();
  const registrations = orders.filter((order) =>
    order.orderType !== "shop" && order.curp.trim().toUpperCase() === identifier,
  );
  const paidIds = new Set(registrations.filter((order) => order.status === "paid")
    .flatMap((order) => order.lineItems?.map((line) => line.id) ?? []));
  const entries = dances.filter((dance) => dance.participants.some((participant) => participant.id === person.id));
  if (entries.length && entries.every((dance) => paidIds.has(dance.id))) return "Pagado";
  if (registrations.some((order) => order.status === "payment_reported")) return "En revisión";
  if (registrations.some((order) => order.status === "rejected")) return "Rechazado";
  return "Falta pagar";
}
