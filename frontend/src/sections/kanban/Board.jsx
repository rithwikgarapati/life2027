import { useEffect, useState } from 'react';
import Ticket from './Ticket.jsx';
import { TicketStatus } from './ticketStatus.js';

const columns = [
  {
    status: TicketStatus.TODO,
    label: 'To-do',
    empty: 'New tickets start here.',
    marker: 'border-slate-500',
    badge: 'bg-slate-100 text-slate-700',
  },
  {
    status: TicketStatus.IN_PROGRESS,
    label: 'In Progress',
    empty: 'Move a ticket here when you start.',
    marker: 'border-amber-600 bg-linear-to-r from-amber-600 from-50% to-transparent to-50%',
    badge: 'bg-amber-50 text-amber-800',
  },
  {
    status: TicketStatus.DONE,
    label: 'Done',
    empty: 'Finished tickets appear here.',
    marker: 'border-green-700 bg-green-700',
    badge: 'bg-green-50 text-green-800',
  },
];

// Group tickets by status and render each column with its count and cards.
export default function Board({ tickets, onMove, onEdit, busy }) {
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
    <div className="grid gap-5 md:grid-cols-3 xl:gap-6">
      {columns.map(({ status, label, empty, marker, badge }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        const canDrop = dragged && dragged.status !== status && !busy;
        return (
          <section key={status} className="min-w-0 rounded-2xl border border-stone-200/80 bg-stone-200/30 p-4
              data-drop-target:border-green-700 data-drop-target:bg-green-50 md:min-h-80"
            data-status={status} aria-labelledby={status}
            data-drop-target={canDrop ? '' : undefined}
            onDragOver={canDrop ? (event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            } : undefined}
            onDrop={canDrop ? (event) => drop(event, status) : undefined}>
            <div className="mb-4 flex items-center gap-2.5">
              <span className={'size-2.5 shrink-0 rounded-full border-2 ' + marker} aria-hidden="true" />
              <h2 id={status} className="font-semibold tracking-tight">{label}</h2>
              <span className={'ml-auto min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-medium tabular-nums ' + badge}>
                {visible.length}
              </span>
            </div>
            {visible.length === 0 ? (
              <p className="rounded-lg border border-dashed border-stone-300/80 px-4 py-5 text-center text-sm text-stone-600">{empty}</p>
            ) : (
              <ul role="list" className="grid gap-3">
                {visible.map((ticket) => (
                  <Ticket key={ticket.id} ticket={ticket} now={now} busy={busy} onMove={onMove}
                    statusOptions={columns} onEdit={onEdit}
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
