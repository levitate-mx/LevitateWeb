import type { AcademyVenue } from "./academyRegistration";

type Edition = Pick<AcademyVenue, "value" | "eventId">;
type EventRecord = { eventId?: string; venue: string };
type Person = { id: string; academyId: string };
type Dance = EventRecord & {
  id: string;
  academyId: string;
  title: string;
  createdAt: string;
  musicUpload?: unknown;
  participants: { id: string }[];
  choreographers: { id: string }[];
};
type Order = EventRecord & { academyId?: string | null; curp: string; orderType?: string };

// Legacy records can lack an event ID. The bare "cdmx" venue is always 2026.
export function belongsToAdminEvent(record: EventRecord, event: Edition) {
  return record.eventId ? record.eventId === event.eventId : record.venue === event.value;
}

export function adminParticipantKey(academyId: string, curp: string) {
  return JSON.stringify([academyId, curp.trim().toUpperCase()]);
}

export function getAdminEventRecords<
  Academy extends { id: string },
  Participant extends Person & { curp: string },
  Teacher extends Person,
  Routine extends Dance,
  Purchase extends Order,
>(
  event: Edition | null,
  source: {
    academies: Academy[];
    participants: Participant[];
    choreographers: Teacher[];
    dances: Routine[];
    orders: Purchase[];
  },
) {
  // Unassigned people are still available in the shared directory. Exclude
  // activity from every edition, including archived ones, before listing them.
  if (!event) {
    const occupied = new Set(source.dances.map((dance) => dance.academyId));
    const assigned = new Set(source.dances.flatMap((dance) => dance.participants.map(({ id }) => id)));
    const teachers = new Set(source.dances.flatMap((dance) => dance.choreographers.map(({ id }) => id)));
    const buyers = new Set<string>();
    for (const order of source.orders) {
      if (!order.academyId) continue;
      occupied.add(order.academyId);
      buyers.add(adminParticipantKey(order.academyId, order.curp));
    }
    return {
      orders: [] as Purchase[], dances: [] as Routine[],
      academies: source.academies.filter(({ id }) => !occupied.has(id)),
      choreographers: source.choreographers.filter(({ id }) => !teachers.has(id)),
      participants: source.participants.filter(({ id, academyId, curp }) =>
        !assigned.has(id) && !buyers.has(adminParticipantKey(academyId, curp))),
    };
  }

  const orders = source.orders.filter((order) => belongsToAdminEvent(order, event));
  const dances = source.dances.filter((dance) => belongsToAdminEvent(dance, event));
  const stats = new Map<string, {
    participantCount: number; choreographerCount: number; danceCount: number;
    musicUploadCount: number; inscriptionOrderCount: number; shopOrderCount: number;
  }>();
  function academyStats(id: string) {
    let counts = stats.get(id);
    if (!counts) {
      counts = { participantCount: 0, choreographerCount: 0, danceCount: 0,
        musicUploadCount: 0, inscriptionOrderCount: 0, shopOrderCount: 0 };
      stats.set(id, counts);
    }
    return counts;
  }

  const assigned = new Set<string>();
  const buyers = new Set<string>();
  const teachers = new Map<string, { count: number; latest: Routine }>();
  for (const dance of dances) {
    const counts = academyStats(dance.academyId);
    counts.danceCount++;
    if (dance.musicUpload) counts.musicUploadCount++;
    for (const { id } of dance.participants) assigned.add(id);
    for (const { id } of dance.choreographers) {
      const entry = teachers.get(id);
      if (!entry) teachers.set(id, { count: 1, latest: dance });
      else {
        entry.count++;
        if (dance.createdAt > entry.latest.createdAt) entry.latest = dance;
      }
    }
  }
  for (const order of orders) {
    if (!order.academyId) continue;
    const counts = academyStats(order.academyId);
    if (order.orderType === "shop") counts.shopOrderCount++;
    else counts.inscriptionOrderCount++;
    if (order.curp.trim()) buyers.add(adminParticipantKey(order.academyId, order.curp));
  }

  const participants = source.participants.flatMap((person) => {
    if (!assigned.has(person.id) && !buyers.has(adminParticipantKey(person.academyId, person.curp))) return [];
    academyStats(person.academyId).participantCount++;
    return [{ ...person, eventVenues: [event.value] }];
  });
  const choreographers = source.choreographers.flatMap((person) => {
    const entry = teachers.get(person.id);
    if (!entry) return [];
    academyStats(person.academyId).choreographerCount++;
    return [{ ...person, eventVenues: [event.value], danceCount: entry.count,
      latestDanceTitle: entry.latest.title, latestDanceAt: entry.latest.createdAt }];
  });
  const academies = source.academies.flatMap((academy) => {
    const counts = stats.get(academy.id);
    return counts ? [{ ...academy, ...counts, eventVenues: [event.value] }] : [];
  });
  return { orders, dances, academies, participants, choreographers };
}
