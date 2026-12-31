import { useLayoutEffect, useRef, useState } from 'react';
import { dueDateDetails } from './dueDate.js';
import { TicketStatus } from './ticketStatus.js';

const statusColors = {
  [TicketStatus.TODO]: 'bg-[#E2E8F0] text-[#334155]',
  [TicketStatus.IN_PROGRESS]: 'bg-[#FEF3C7] text-[#92400E]',
  [TicketStatus.DONE]: 'bg-[#DCFCE7] text-[#166534]',
};

const deadlineColors = {
  'Due soon': {
    card: 'data-urgent:border-red-300 data-urgent:inset-shadow-red-300',
    date: 'bg-[#FFF5F5] text-[#C52222]',
  },
  Overdue: {
    card: 'data-urgent:border-red-700 data-urgent:inset-shadow-red-700',
    date: 'bg-[#FEE2E2] text-[#991B1B]',
  },
};

const cardAction = 'cursor-pointer rounded-md hover:bg-[#F1F5F9] focus-visible:outline-2 ' +
  'focus-visible:outline-offset-2 focus-visible:outline-[#475569]';

// Render a ticket card with its title and any description or due date.
export default function Ticket({ ticket, now, busy, onMove, onEdit, onDragStart, onDragEnd, statusOptions }) {
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const descriptionRef = useRef(null);
  const due = dueDateDetails(ticket, now);
  const deadline = deadlineColors[due?.urgency];
  const descriptionId = `ticket-description-${ticket.id}`;
  const showFullDescription = Boolean(ticket.description && expanded);

  useLayoutEffect(() => {
    const preview = descriptionRef.current;
    if (!preview || expanded) return;

    const measure = () => setTruncated(preview.scrollHeight > preview.clientHeight);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    return () => observer.disconnect();
  }, [ticket.description, expanded]);

  return (
    <li className={`group flex h-40 flex-col rounded-xl border border-stone-200/80 bg-white p-3 wrap-anywhere
        [&[draggable=true]]:cursor-grab active:[&[draggable=true]]:cursor-grabbing
        data-expanded:h-auto data-expanded:min-h-40
        data-urgent:inset-shadow-[3px_0] ${deadline?.card ?? ''}`}
      data-expanded={showFullDescription || undefined}
      data-urgent={deadline ? true : undefined}
      draggable={!busy} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 min-w-0 font-semibold leading-tight text-[#052E16]
          group-data-expanded:line-clamp-none"
          title={ticket.title}>{ticket.title}</h3>
        <button type="button" disabled={busy} aria-label={`Edit ${ticket.title}`}
          className={`${cardAction} shrink-0 px-2 py-1 text-xs font-semibold text-[#334155] disabled:cursor-wait`}
          onClick={(event) => {
            event.currentTarget.focus();
            onEdit(ticket);
          }}>Edit</button>
      </div>
      {ticket.description && (
        <div className="relative mt-1.5">
          {/* Reserve space for the chevron so showing it never changes the measured preview width. */}
          <p id={descriptionId} ref={descriptionRef} className="line-clamp-2 pr-8 text-sm leading-[1.125rem] whitespace-pre-wrap
            text-[#475569] group-data-expanded:line-clamp-none group-data-expanded:leading-5">
            {ticket.description}
          </p>
          {(truncated || showFullDescription) && (
            <button type="button" aria-expanded={showFullDescription} aria-controls={descriptionId}
              aria-label={`${showFullDescription ? 'Collapse' : 'Expand'} description for ${ticket.title}`}
              className={`${cardAction} absolute top-0 right-0 flex size-6 items-center justify-center text-[#475569]`}
              onClick={() => setExpanded((value) => !value)}>
              <span aria-hidden="true" className="mb-1 size-2 rotate-45 border-r-2 border-b-2
                group-data-expanded:mt-1 group-data-expanded:mb-0 group-data-expanded:rotate-225" />
            </button>
          )}
        </div>
      )}
      <div className="mt-auto flex flex-col items-start gap-1 pt-1">
        {due && (
          <time className={`rounded-md px-2 py-px text-xs font-medium tabular-nums
            ${deadline?.date ?? 'bg-[#F1F5F9] text-[#475569]'}`} dateTime={ticket.due_date}>
            {due.urgency || 'Due'} · {due.displayDate}
          </time>
        )}
        <select className={`max-w-full cursor-pointer rounded-md border border-transparent
          px-2 py-1 text-xs font-medium disabled:cursor-wait ${statusColors[ticket.status]}`}
          id={`move-ticket-${ticket.id}`}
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
