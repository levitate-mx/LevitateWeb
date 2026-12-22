import defaults from "./registration-policy.json" with { type: "json" };

// The historical pause controls creation of new choreographies. The separate
// acquisition closure controls venue-specific public purchases and payment
// mutations without hiding historical records or media purchases.
// A temporary opening is an exception to the base pause, with an exclusive end.
export function resolveRegistrationPolicy(
  basePausedVenues,
  now = Date.now(),
  opening = defaults.temporaryOpening,
  acquisitionsClosedVenues = defaults.acquisitionsClosedVenues,
) {
  const base = [...new Set(basePausedVenues)];
  const scheduledClosures = Object.entries(defaults.acquisitionsCloseAt)
    .filter(([, closesAt]) => now >= Date.parse(closesAt))
    .map(([venue]) => venue);
  const closed = [...new Set([...(acquisitionsClosedVenues || []), ...scheduledClosures])];
  const start = Date.parse(opening?.startsAt);
  const end = Date.parse(opening?.endsAt);
  const eligible = opening && base.includes(opening.venue)
    && Number.isFinite(start) && Number.isFinite(end) && start < end;
  const temporaryOpening = eligible ? {
    venue: opening.venue, startsAt: opening.startsAt, endsAt: opening.endsAt, message: opening.message,
  } : null;
  const temporaryOpeningActive = Boolean(eligible && now >= start && now < end);
  return {
    basePausedVenues: base,
    pausedVenues: base.filter((venue) => !temporaryOpeningActive || venue !== opening.venue),
    message: temporaryOpeningActive ? opening.message : defaults.message,
    acquisitionsClosedVenues: closed,
    acquisitionsMessage: closed.some((venue) => venue === "veracruz" || venue === "cdmx")
      ? "El periodo de registros de esta sede ha concluido." : defaults.acquisitionsMessage,
    temporaryOpening,
    temporaryOpeningActive,
    nextChangeAt: [
      eligible && now < start ? opening.startsAt : temporaryOpeningActive ? opening.endsAt : null,
      ...Object.values(defaults.acquisitionsCloseAt),
    ].filter((date) => date && Date.parse(date) > now).sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null,
    serverTime: new Date(now).toISOString(),
  };
}
