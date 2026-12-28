export const columns = [
  { status: 'todo', label: 'To-do', empty: 'New tickets start here.' },
  { status: 'in_progress', label: 'In Progress', empty: 'Move a ticket here when you start.' },
  { status: 'done', label: 'Done', empty: 'Finished tickets appear here.' },
];

function Ticket({ ticket }) {
  return (
    <li className="ticket">
      <h3>{ticket.title}</h3>
      {ticket.description && <p>{ticket.description}</p>}
      {ticket.due_date && <time dateTime={ticket.due_date}>{ticket.due_date}</time>}
    </li>
  );
}

export default function Board({ tickets }) {
  return (
    <div className="board">
      {columns.map(({ status, label, empty }) => {
        const visible = tickets.filter((ticket) => ticket.status === status);
        return (
          <section key={status} className="lane" data-status={status} aria-labelledby={status}>
            <div className="lane-heading">
              <span className="lane-marker" aria-hidden="true" />
              <h2 id={status}>{label}</h2>
              <span className="lane-count">{visible.length}</span>
            </div>
            {visible.length === 0 ? (
              <p className="lane-empty">{empty}</p>
            ) : (
              <ul className="ticket-list">
                {visible.map((ticket) => <Ticket key={ticket.id} ticket={ticket} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
