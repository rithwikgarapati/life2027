import { TicketStatus } from './ticketStatus.js';

const columns = [
  {
    status: TicketStatus.TODO,
    label: 'To-do',
    empty: 'New tickets start here.',
    marker: 'border-slate-500',
    badge: 'bg-slate-200',
  },
  {
    status: TicketStatus.IN_PROGRESS,
    label: 'In Progress',
    empty: 'Move a ticket here when you start.',
    marker: 'border-amber-600 bg-linear-to-r from-amber-600 from-50% to-transparent to-50%',
    badge: 'bg-amber-100',
  },
  {
    status: TicketStatus.DONE,
    label: 'Done',
    empty: 'Finished tickets appear here.',
    marker: 'border-green-700 bg-green-700',
    badge: 'bg-green-100',
  },
];

// Render a ticket card with its title and any description or due date.
function Ticket({ ticket }) {
  return (
    <li className="rounded-lg border border-stone-200 bg-white p-4 wrap-anywhere shadow-xs">
      <h3 className="font-semibold">{ticket.title}</h3>
      {ticket.description && <p className="mt-1.5 text-sm whitespace-pre-wrap text-stone-600">{ticket.description}</p>}
      {ticket.due_date && <time className="mt-3 inline-block text-xs text-stone-600 tabular-nums" dateTime={ticket.due_date}>{ticket.due_date}</time>}
    </li>
  );
}

// Group tickets by status and render each column with its count and cards.
export default function Board({ tickets }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {columns.map(({ status, label, empty, marker, badge }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        return (
          <section key={status} className="min-w-0 rounded-2xl border border-stone-200 bg-stone-200/40 p-4 md:min-h-80"
            data-status={status} aria-labelledby={status}>
            <div className="mb-4 flex items-center gap-2.5 border-b border-stone-300/70 pb-3">
              <span className={'size-3 rounded-full border-2 ' + marker} aria-hidden="true" />
              <h2 id={status} className="font-semibold tracking-tight">{label}</h2>
              <span className={'ml-auto min-w-6 rounded-full px-2 py-0.5 text-center text-xs tabular-nums ' + badge}>
                {visible.length}
              </span>
            </div>
            {visible.length === 0 ? (
              <p className="rounded-lg border border-dashed border-stone-300 p-5 text-center text-sm text-stone-600">{empty}</p>
            ) : (
              <ul role="list" className="grid gap-2.5">
                {visible.map((ticket) => <Ticket key={ticket.id} ticket={ticket} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
