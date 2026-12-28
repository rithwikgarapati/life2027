import { useEffect, useState } from 'react';
import { listTickets } from './api.js';
import Board from './Board.jsx';

export default function App() {
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listTickets(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setTickets(items);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [attempt]);

  const completed = tickets?.filter((ticket) => ticket.status === 'done').length ?? 0;

  return (
    <>
      <header className="site-header">
        <div className="frame brand">
          <span className="brand-mark" aria-hidden="true" />
          Life <span>2027</span>
        </div>
      </header>
      <main className="frame workspace">
        <div className="workspace-heading">
          <h1>Task board</h1>
        </div>
        {loadError ? (
          <div className="notice" role="alert">
            <p>{loadError}</p>
            <button type="button" onClick={() => {
              setLoadError('');
              setAttempt(attempt + 1);
            }}>Try again</button>
          </div>
        ) : tickets === null ? (
          <p className="notice" role="status">Loading tickets…</p>
        ) : (
          <>
            <div className="board-summary">
              <span>{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} on board</span>
              <div className="board-progress">
                <progress value={completed} max={tickets.length || 1} aria-label="Tickets completed" />
                <span>{completed} of {tickets.length} done</span>
              </div>
            </div>
            <Board tickets={tickets} />
          </>
        )}
      </main>
    </>
  );
}
