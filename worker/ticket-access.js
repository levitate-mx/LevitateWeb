import legacyEvent from "../shared/ticket-event.json" with { type: "json" };
import { ticketSaleEvents } from "../shared/ticket-sale-events.js";
import accessPolicy from "../shared/ticket-access.json" with { type: "json" };

// Operational entrances are independent of the immutable blocks sold on orders.
export const accessSessions = accessPolicy.sessions;
const sessionsById = new Map(accessSessions.map((session) => [session.id, session]));

// Installed scanners request their block catalog without sending an event ID.
const eventDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: legacyEvent.timeZone, year: "numeric", month: "2-digit", day: "2-digit",
});

export function getScannerTicketEvent() {
  const today = eventDate.format(Date.now());
  if (today <= legacyEvent.days.at(-1).date) return legacyEvent;
  return ticketSaleEvents.find((event) => today <= event.endDate) ?? ticketSaleEvents.at(-1);
}

export function resolveAccessSession(id, catalog) {
  if (catalog && catalog.eventId !== accessPolicy.eventId) {
    return catalog.blocks.find((block) => block.id === id) ?? null;
  }
  const value = String(id || "").trim();
  return sessionsById.get(accessPolicy.aliases[value] || value) || null;
}

export function getAccessCoverage(originalCoverage, eventId = accessPolicy.eventId) {
  if (eventId !== accessPolicy.eventId) return originalCoverage;
  const coverage = new Set(Array.isArray(originalCoverage) ? originalCoverage : []);
  // Filtering the canonical list gives a stable, unique result even when a
  // merged source occurs twice or the input already contains operational IDs.
  return accessSessions.filter((session) => coverage.has(session.id)
    || session.sourceBlockIds.some((id) => coverage.has(id))).map((session) => session.id);
}

export function getAccessSessionsForEvent(catalog, eventId) {
  return (eventId || catalog?.eventId) === accessPolicy.eventId
    ? accessSessions
    : catalog?.blocks || [];
}

export function isSplitAccessSession(session) {
  return session?.id === "bloque-4a" || session?.id === "bloque-4b";
}

export function isAmbiguousAccessSession(id) {
  return accessPolicy.ambiguousSessionIds.includes(String(id || "").trim());
}
