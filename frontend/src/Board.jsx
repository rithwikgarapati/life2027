import { useEffect, useState } from 'react';
import { dueDateDetails } from './dueDate.js';

export const columns = [
  { status: 'todo', label: 'To-do', empty: 'New tickets start here.' },
  { status: 'in_progress', label: 'In Progress', empty: 'Move a ticket here when you start.' },
  { status: 'done', label: 'Done', empty: 'Finished tickets appear here.' },
];

function Ticket({ ticket, now, busy, onMove, onDragStart, onDragEnd }) {
  const due = dueDateDetails(ticket, now);
  return (
    <li className="ticket" data-urgent={due?.urgency || undefined} draggable={!busy} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <h3>{ticket.title}</h3>
      {ticket.description && <p>{ticket.description}</p>}
      {due && (
        <time dateTime={ticket.due_date}>
          {due.urgency || 'Due'} · {due.displayDate}
        </time>
      )}
      <select className="ticket-move" id={`move-ticket-${ticket.id}`}
        aria-label={`Move ${ticket.title}`} value={ticket.status} disabled={busy}
        onChange={(event) => onMove(ticket, event.target.value, true)}>
        {columns.map(({ status, label }) => (
          <option key={status} value={status}>{label}</option>
        ))}
      </select>
    </li>
  );
}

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
    <div className="board">
      {columns.map(({ status, label, empty }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        const canDrop = dragged && dragged.status !== status && !busy;
        return (
          <section key={status} className="lane" data-status={status} aria-labelledby={status}
            data-drop-target={canDrop ? '' : undefined}
            onDragOver={canDrop ? (event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            } : undefined}
            onDrop={canDrop ? (event) => drop(event, status) : undefined}>
            <div className="lane-heading">
              <span className="lane-marker" aria-hidden="true" />
              <h2 id={status}>{label}</h2>
              <span className="lane-count">{visible.length}</span>
            </div>
            {visible.length === 0 ? (
              <p className="lane-empty">{empty}</p>
            ) : (
              <ul className="ticket-list">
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
