import { TicketStatus } from './ticketStatus.js';

const columns = [
  { status: TicketStatus.TODO, label: 'To-do', empty: 'New tickets start here.' },
  { status: TicketStatus.IN_PROGRESS, label: 'In Progress', empty: 'Move a ticket here when you start.' },
  { status: TicketStatus.DONE, label: 'Done', empty: 'Finished tickets appear here.' },
];

// Render a ticket card with its title and any description or due date.
function Ticket({ ticket }) {
  return (
    <li className="wrap-anywhere">
      <h3>{ticket.title}</h3>
      {ticket.description && <p>{ticket.description}</p>}
      {ticket.due_date && <time dateTime={ticket.due_date}>{ticket.due_date}</time>}
    </li>
  );
}

// Group tickets by status and render each column with its count and cards.
export default function Board({ tickets }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {columns.map(({ status, label, empty }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        return (
          <section key={status} className="min-w-0"
            data-status={status} aria-labelledby={status}>
            <div className="mb-2 flex items-center gap-2">
              <h2 id={status}>{label}</h2>
              <span className="ml-auto text-sm tabular-nums">{visible.length}</span>
            </div>
            {visible.length === 0 ? (
              <p className="text-sm text-stone-600">{empty}</p>
            ) : (
              <ul role="list" className="grid gap-2">
                {visible.map((ticket) => <Ticket key={ticket.id} ticket={ticket} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
