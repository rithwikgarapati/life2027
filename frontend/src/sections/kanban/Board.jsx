import { useEffect, useState } from 'react';
import { dueDateDetails } from './dueDate.js';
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
function Ticket({ ticket, now, busy, onMove, onDragStart, onDragEnd }) {
  const due = dueDateDetails(ticket, now);
  return (
    <li className="group rounded-lg border border-stone-200 bg-white p-4 wrap-anywhere shadow-xs
        [&[draggable=true]]:cursor-grab active:[&[draggable=true]]:cursor-grabbing
        data-urgent:border-red-700 data-urgent:inset-shadow-[3px_0] data-urgent:inset-shadow-red-700"
      data-urgent={due?.urgency || undefined}
      draggable={!busy} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <h3 className="font-semibold">{ticket.title}</h3>
      {ticket.description && <p className="mt-1.5 text-sm whitespace-pre-wrap text-stone-600">{ticket.description}</p>}
      {due && (
        <time className="mt-3 inline-block text-xs text-stone-600 tabular-nums
          group-data-urgent:font-semibold group-data-urgent:text-red-800" dateTime={ticket.due_date}>
          {due.urgency || 'Due'} · {due.displayDate}
        </time>
      )}
      <select className="mt-3 block max-w-full cursor-pointer rounded-md border border-stone-300
        bg-stone-100 px-2 py-1 text-xs text-green-950 disabled:cursor-wait" id={`move-ticket-${ticket.id}`}
        aria-label={`Move ${ticket.title}`} value={ticket.status} disabled={busy}
        onChange={(event) => onMove(ticket, event.target.value, true)}>
        {columns.map(({ status, label }) => (
          <option key={status} value={status}>{label}</option>
        ))}
      </select>
    </li>
  );
}

// Group tickets by status and render each column with its count and cards.
export default function Board({ tickets, onMove, busy }) {
  const [dragged, setDragged] = useState(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const refreshClock = () => setNow(Date.now());
    const timer = window.setInterval(refreshClock, 60_000);
    document.addEventListener('visibilitychange', refreshClock);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshClock);
    };
  }, []);

  function startDrag(event, ticket) {
    event.dataTransfer.setData('text/plain', String(ticket.id));
    event.dataTransfer.effectAllowed = 'move';
    setDragged(ticket);
  }

  function drop(event, status) {
    event.preventDefault();
    setDragged(null);
    if (dragged && event.dataTransfer.getData('text/plain') === String(dragged.id)) {
      onMove(dragged, status);
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {columns.map(({ status, label, empty, marker, badge }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        const canDrop = dragged && dragged.status !== status && !busy;
        return (
          <section key={status} className="min-w-0 rounded-2xl border border-stone-200 bg-stone-200/40 p-4
              data-drop-target:border-green-700 data-drop-target:bg-green-50 md:min-h-80"
            data-status={status} aria-labelledby={status}
            data-drop-target={canDrop ? '' : undefined}
            onDragOver={canDrop ? (event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            } : undefined}
            onDrop={canDrop ? (event) => drop(event, status) : undefined}>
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
                {visible.map((ticket) => (
                  <Ticket key={ticket.id} ticket={ticket} now={now} busy={busy} onMove={onMove}
                    onDragStart={(event) => startDrag(event, ticket)}
                    onDragEnd={() => setDragged(null)} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
