// Render a ticket card with its title and any description or due date.
export default function Ticket({ ticket }) {
  return (
    <li className="rounded-xl border border-stone-200/80 bg-white p-4 wrap-anywhere">
      <h3 className="font-semibold leading-snug">{ticket.title}</h3>
      {ticket.description && (
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-stone-600">
          {ticket.description}
        </p>
      )}
      {ticket.due_date && (
        <time className="mt-3 inline-block text-xs text-stone-600 tabular-nums" dateTime={ticket.due_date}>
          {ticket.due_date}
        </time>
      )}
    </li>
  );
}
