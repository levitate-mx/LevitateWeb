export type TicketSaleBlock = {
  id: string;
  label: string;
  detail: string;
  dayId?: string;
  date?: string;
};

export type TicketSaleDay = {
  id: string;
  label: string;
  date: string;
  detail: string;
  blockIds: string[];
};

export type TicketSaleEvent = {
  eventId: string;
  eventName: string;
  venue: string;
  salesEndsAt: string;
  timeZone: string;
  blocks: TicketSaleBlock[];
  days: TicketSaleDay[];
  startDate?: string;
  endDate?: string;
  capacityPerBlock?: number;
};

export const ticketSaleEvents: (TicketSaleEvent & { startDate: string; endDate: string })[];
export function getTicketEvent(eventId: string): TicketSaleEvent | undefined;
