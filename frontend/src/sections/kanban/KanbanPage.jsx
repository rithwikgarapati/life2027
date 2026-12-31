import { useEffect, useRef, useState } from 'react';
import { archiveCompletedTickets, listTickets, moveTicket } from './ticketsApi.js';
import { TicketStatus } from './ticketStatus.js';
import Board from './Board.jsx';
import TicketForm from './TicketForm.jsx';
import Button from './Button.jsx';

export default function KanbanPage() {
  const ticketForm = useRef(null);
  const [editingTicket, setEditingTicket] = useState(null);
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

  useEffect(() => {
    if (editingTicket) ticketForm.current.showModal();
  }, [editingTicket]);

  const completed = tickets?.filter((ticket) => ticket.status === TicketStatus.DONE).length ?? 0;

  function replaceTicket(updated) {
    setTickets((items) => items.map((item) => item.id === updated.id ? updated : item));
  }

  async function move(ticket, status, restoreFocus) {
    if (busy || ticket.status === status) return;
    setBusy(true);
    setActionError('');
    setArchiveMessage('');
    try {
      const updated = await moveTicket(ticket.id, status);
      replaceTicket(updated);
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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[clamp(1.875rem,3.33vw,3.25rem)] leading-none tracking-[-0.06em]">Task board</h1>
        <div className="flex flex-wrap gap-2">
          <Button compact type="button" disabled={busy || completed === 0}
            onClick={archive}>Archive completed tickets</Button>
          <Button primary compact type="button" disabled={tickets === null || busy}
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
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3
              border-b border-stone-200 pb-4 text-sm text-stone-600">
            <span>{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} on board</span>
            <div className="flex items-center gap-3">
              <progress className="h-1.5 w-16 appearance-none overflow-hidden rounded-full bg-stone-200
                  accent-green-700 sm:w-24 [&::-webkit-progress-bar]:bg-stone-200
                  [&::-webkit-progress-value]:bg-green-700 [&::-moz-progress-bar]:bg-green-700"
                value={completed} max={tickets.length || 1} aria-label="Tickets completed" />
              <span>{completed} of {tickets.length} done</span>
            </div>
          </div>
          <Board tickets={tickets} onMove={move} onEdit={setEditingTicket} busy={busy} />
        </>
      )}
      <TicketForm dialog={ticketForm} ticket={editingTicket} onUpdate={replaceTicket}
        onClose={() => setEditingTicket(null)} onCreate={(ticket) => {
          setArchiveMessage('');
          setTickets((items) => [...items, ticket]);
        }} />
    </>
  );
}
