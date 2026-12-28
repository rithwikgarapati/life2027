// Render a ticket card with its title and any description or due date.
export default function Ticket({ ticket, busy, onMove, onDragStart, onDragEnd, statusOptions }) {
  return (
    <li className="rounded-xl border border-stone-200/80 bg-white p-4 wrap-anywhere
        [&[draggable=true]]:cursor-grab active:[&[draggable=true]]:cursor-grabbing" draggable={!busy} onDragStart={onDragStart} onDragEnd={onDragEnd}>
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
      <select className="mt-3 block max-w-full cursor-pointer rounded-md border border-stone-300
        bg-stone-100 px-2 py-1 text-xs text-green-950 disabled:cursor-wait" id={`move-ticket-${ticket.id}`}
        aria-label={`Move ${ticket.title}`} value={ticket.status} disabled={busy}
        onChange={(event) => onMove(ticket, event.target.value, true)}>
        {statusOptions.map(({ status, label }) => (
          <option key={status} value={status}>{label}</option>
        ))}
      </select>
    </li>
  );
}
