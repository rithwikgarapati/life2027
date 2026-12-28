import { useEffect, useRef, useState } from 'react';
import { archiveCompletedTickets, listTickets, moveTicket } from './api.js';
import Board from './Board.jsx';
import TicketForm from './TicketForm.jsx';

export default function App() {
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

  const completed = tickets?.filter((ticket) => ticket.status === 'done').length ?? 0;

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
      <header className="site-header">
        <div className="frame brand">
          <span className="brand-mark" aria-hidden="true" />
          Life <span>2027</span>
        </div>
      </header>
      <main className="frame workspace">
        <div className="workspace-heading">
          <h1>Task board</h1>
          <div className="workspace-actions">
            <button className="button" type="button" disabled={busy || completed === 0}
              onClick={archive}>Archive completed tickets</button>
            <button className="button primary" type="button" disabled={tickets === null || busy}
              onClick={() => ticketForm.current.showModal()}>
              <span aria-hidden="true">＋</span> New ticket
            </button>
          </div>
        </div>
        <p className="action-feedback" role="status">{archiveMessage}</p>
        {actionError && <p className="form-error" role="alert">{actionError}</p>}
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
            <Board tickets={tickets} onMove={move} busy={busy} />
          </>
        )}
        <TicketForm dialog={ticketForm} onCreate={(ticket) => {
          setArchiveMessage('');
          setTickets((items) => [...items, ticket]);
        }} />
      </main>
    </>
  );
}
