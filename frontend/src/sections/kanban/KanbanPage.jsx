import { useEffect, useRef, useState } from 'react';
import { archiveCompletedTickets, listTickets, moveTicket } from './ticketsApi.js';
import { TicketStatus } from './ticketStatus.js';
import Board from './Board.jsx';
import TicketForm from './TicketForm.jsx';
import Button from './Button.jsx';

export default function KanbanPage() {
  const ticketForm = useRef(null);
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [archiveMessage, setArchiveMessage] = useState('');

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

  async function move(ticket, status, restoreFocus) {
    if (busy || ticket.status === status) return;
    setBusy(true);
    setActionError('');
    setArchiveMessage('');
    try {
      const updated = await moveTicket(ticket.id, status);
      setTickets((items) => items.map((item) => item.id === updated.id ? updated : item));
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
      if (restoreFocus) {
      requestAnimationFrame(() => document.getElementById(`move-ticket-${ticket.id}`)?.focus());
      }
    }
  }

  async function archive() {
    if (busy || completed === 0) return;
    setBusy(true);
    setActionError('');
    setArchiveMessage('');
    try {
      const count = await archiveCompletedTickets();
      setArchiveMessage(count === 1 ? 'Archived 1 ticket.' : `Archived ${count} tickets.`);
      setTickets(null);
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-[clamp(3.2rem,7vw,5.8rem)] leading-none tracking-[-0.075em]">Task board</h1>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy || completed === 0}
            onClick={archive}>Archive completed tickets</Button>
          <Button primary type="button" disabled={tickets === null || busy}
            onClick={() => ticketForm.current.showModal()}>
            <span aria-hidden="true">＋</span> New ticket
          </Button>
        </div>
      </div>
      <p className="mb-3 text-sm text-green-900 empty:mb-0" role="status">{archiveMessage}</p>
      {actionError && <p className="my-3 text-sm text-red-800" role="alert">{actionError}</p>}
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
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl
              border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-950">
            <span>{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} on board</span>
            <div className="flex items-center gap-3">
              <progress className="h-2 w-20 appearance-none overflow-hidden rounded-full bg-green-100
                  accent-green-800 sm:w-32 [&::-webkit-progress-bar]:bg-green-100
                  [&::-webkit-progress-value]:bg-green-800 [&::-moz-progress-bar]:bg-green-800"
                value={completed} max={tickets.length || 1} aria-label="Tickets completed" />
              <span>{completed} of {tickets.length} done</span>
            </div>
          </div>
          <Board tickets={tickets} onMove={move} busy={busy} />
        </>
      )}
      <TicketForm dialog={ticketForm} onCreate={(ticket) => {
        setArchiveMessage('');
        setTickets((items) => [...items, ticket]);
      }} />
    </>
  );
}
