import legacyTicketEvent from "./ticket-event.json" with { type: "json" };

const springBlocks = [
  "Motion · Baby + Petite",
  "Motion · Junior + Teen",
  "Motion · Senior + Legacy + Relevé",
  "Aerial · Baby + Petite",
  "Aerial · Junior",
  "Aerial · Teen + Legacy",
  "Aerial · Seniors + Relevé",
];

function ticketDay(id, date, label, blockNumbers) {
  const [firstBlock] = blockNumbers;
  const lastBlock = blockNumbers.at(-1);
  const detail = firstBlock === lastBlock ? `Acceso al bloque ${firstBlock}` : `Acceso a los bloques ${firstBlock} al ${lastBlock}`;
  return { id, date, label, detail, blockIds: blockNumbers.map((number) => `bloque-${number}`) };
}

function withScheduledBlocks(event) {
  const blocks = springBlocks.map((division, index) => {
    const id = `bloque-${index + 1}`;
    const day = event.days.find((day) => day.blockIds.includes(id));
    return { id, label: `Bloque ${index + 1}`, detail: `${day.label} · ${division}`, date: day.date, dayId: day.id };
  });
  return { ...event, blocks };
}

export const ticketSaleEvents = [
  {
    eventId: "orizaba-2027",
    eventName: "Orizaba · Primavera 2027",
    venue: "veracruz",
    startDate: "2027-03-06",
    endDate: "2027-03-07",
    salesEndsAt: "2027-03-08T00:00:00-06:00",
    timeZone: "America/Mexico_City",
    days: [
      ticketDay("sabado-6", "2027-03-06", "Sábado 6 de marzo", [1]),
      ticketDay("domingo-7", "2027-03-07", "Domingo 7 de marzo", [2, 3, 4, 5, 6, 7]),
    ],
  },
  {
    eventId: "cdmx-2027",
    eventName: "CDMX · Primavera 2027",
    venue: "cdmx",
    startDate: "2027-04-16",
    endDate: "2027-04-18",
    salesEndsAt: "2027-04-19T00:00:00-06:00",
    timeZone: "America/Mexico_City",
    days: [
      ticketDay("sabado-17", "2027-04-17", "Sábado 17 de abril", [1, 2, 3]),
      ticketDay("domingo-18", "2027-04-18", "Domingo 18 de abril", [4, 5, 6, 7]),
    ],
  },
].map(withScheduledBlocks);

const ticketEventsById = new Map([legacyTicketEvent, ...ticketSaleEvents].map((event) => [event.eventId, event]));

export function getTicketEvent(eventId) {
  return ticketEventsById.get(eventId);
}
