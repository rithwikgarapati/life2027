import { useEffect, useState } from 'react';
import { listTickets } from './ticketsApi.js';
import { TicketStatus } from './ticketStatus.js';
import Board from './Board.jsx';

export default function KanbanPage() {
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

  const completed = tickets?.filter((ticket) => ticket.status === TicketStatus.DONE).length ?? 0;

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-5xl tracking-tight md:text-7xl">Task board</h1>
      </div>
      {loadError ? (
        <div className="space-y-2 py-4" role="alert">
          <p>{loadError}</p>
          <button className="cursor-pointer text-green-800 underline underline-offset-2"
            type="button" onClick={() => {
            setLoadError('');
            setAttempt(attempt + 1);
          }}>Try again</button>
        </div>
      ) : tickets === null ? (
        <p className="py-4" role="status">Loading tickets…</p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} on board</span>
            <div className="flex items-center gap-3">
              <progress className="w-24 accent-green-800" value={completed} max={tickets.length || 1} aria-label="Tickets completed" />
              <span>{completed} of {tickets.length} done</span>
            </div>
          </div>
          <Board tickets={tickets} />
        </>
      )}
    </>
  );
}
