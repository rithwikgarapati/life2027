import { useState } from 'react';
import { createTicket } from './api.js';

export default function TicketForm({ dialog, onCreate }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const title = fields.get('title').trim();
    if (!title) {
      setError('Enter a title for the ticket.');
      event.currentTarget.elements.title.focus();
      return;
    }
    setError('');
    setSaving(true);
    try {
      const ticket = await createTicket({
        title,
        description: fields.get('description').trim() || null,
        due_date: fields.get('due_date') || null,
      });
      onCreate(ticket);
      dialog.current.close();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="ticket-dialog" aria-labelledby="ticket-form-title"
      onCancel={(event) => { if (saving) event.preventDefault(); }}
      onClose={(event) => {
        event.currentTarget.querySelector('form').reset();
        setError('');
      }}>
      <form onSubmit={submit}>
        <h2 id="ticket-form-title">New ticket</h2>
        <label>Title <input name="title" required autoFocus /></label>
        <label>Description <textarea name="description" rows="4" /></label>
        <label>Due date <span className="optional">(optional)</span>
          <input name="due_date" type="date" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="button" disabled={saving}
            onClick={() => dialog.current.close()}>Cancel</button>
          <button className="button primary" disabled={saving}>
            {saving ? 'Creating…' : 'Create ticket'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
