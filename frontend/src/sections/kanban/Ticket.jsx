import { useState } from 'react';
import { dueDateDetails } from './dueDate.js';

// Render a ticket card with its title and any description or due date.
export default function Ticket({ ticket, now, busy, onMove, onEdit, onDragStart, onDragEnd, statusOptions }) {
  const [expanded, setExpanded] = useState(false);
  const due = dueDateDetails(ticket, now);
  const descriptionId = `ticket-description-${ticket.id}`;
  const showFullDescription = Boolean(ticket.description && expanded);

  return (
    <li className="group flex h-40 flex-col rounded-xl border border-stone-200/80 bg-white p-3 wrap-anywhere
        [&[draggable=true]]:cursor-grab active:[&[draggable=true]]:cursor-grabbing
        data-expanded:h-auto data-expanded:min-h-40
        data-urgent:border-red-700 data-urgent:inset-shadow-[3px_0] data-urgent:inset-shadow-red-700"
      data-expanded={showFullDescription || undefined}
      data-urgent={due?.urgency || undefined}
      draggable={!busy} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 min-w-0 font-semibold leading-tight group-data-expanded:line-clamp-none"
          title={ticket.title}>{ticket.title}</h3>
        <button type="button" disabled={busy} aria-label={`Edit ${ticket.title}`}
          className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-green-950
            hover:bg-stone-100 disabled:cursor-wait"
          onClick={(event) => {
            event.currentTarget.focus();
            onEdit(ticket);
          }}>Edit</button>
      </div>
      {ticket.description && (
        <div className="mt-1.5 flex items-start justify-between gap-2">
          <p id={descriptionId} className="line-clamp-2 min-w-0 text-sm leading-[1.125rem] whitespace-pre-wrap
            text-stone-600 group-data-expanded:line-clamp-none group-data-expanded:leading-5">
            {ticket.description}
          </p>
          <button type="button" aria-expanded={showFullDescription} aria-controls={descriptionId}
            aria-label={`${showFullDescription ? 'Collapse' : 'Expand'} description for ${ticket.title}`}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-green-950
              hover:bg-stone-100" onClick={() => setExpanded((value) => !value)}>
            <span aria-hidden="true" className="mb-1 size-2 rotate-45 border-r-2 border-b-2
              group-data-expanded:mt-1 group-data-expanded:mb-0 group-data-expanded:rotate-225" />
          </button>
        </div>
      )}
      <div className="mt-auto flex flex-col items-start gap-1.5 pt-1">
        {due && (
          <time className="text-xs text-stone-600 tabular-nums
            group-data-urgent:font-semibold group-data-urgent:text-red-800" dateTime={ticket.due_date}>
            {due.urgency || 'Due'} · {due.displayDate}
          </time>
        )}
        <select className="max-w-full cursor-pointer rounded-md border border-stone-300
          bg-stone-100 px-2 py-1 text-xs text-green-950 disabled:cursor-wait" id={`move-ticket-${ticket.id}`}
          aria-label={`Move ${ticket.title}`} value={ticket.status} disabled={busy}
          onChange={(event) => onMove(ticket, event.target.value, true)}>
          {statusOptions.map(({ status, label }) => (
            <option key={status} value={status}>{label}</option>
          ))}
        </select>
      </div>
    </li>
  );
}
