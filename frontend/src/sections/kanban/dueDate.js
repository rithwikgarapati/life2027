import { TicketStatus } from './ticketStatus.js';

const warningWindow = 24 * 60 * 60 * 1000;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function dueDateDetails(ticket, now) {
  if (!ticket.due_date) return null;

  const date = new Date(`${ticket.due_date}T00:00:00`);
  const displayDate = dateFormat.format(date);
  // Date-only deadlines expire at the next local midnight, including DST transitions.
  date.setDate(date.getDate() + 1);
  const timeLeft = date.getTime() - now;

  let urgency = '';
  if (ticket.status !== TicketStatus.DONE && timeLeft <= warningWindow) {
    urgency = timeLeft <= 0 ? 'Overdue' : 'Due soon';
  }
  return { displayDate, urgency };
}
