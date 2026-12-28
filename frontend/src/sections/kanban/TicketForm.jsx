import { useState } from 'react';
import { createTicket } from './ticketsApi.js';
import Button from './Button.jsx';

const fieldClass = 'mt-1.5 block w-full rounded-md border border-stone-300 bg-stone-50 px-3 py-2 font-normal';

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
    <dialog ref={dialog} className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md overflow-auto
      rounded-2xl border border-stone-200 bg-white p-6 text-green-950 backdrop:bg-green-950/70" aria-labelledby="ticket-form-title"
      onCancel={(event) => { if (saving) event.preventDefault(); }}
      onClose={(event) => {
        event.currentTarget.querySelector('form').reset();
        setError('');
      }}>
      <form onSubmit={submit}>
        <h2 className="mb-5 font-serif text-3xl tracking-tight" id="ticket-form-title">New ticket</h2>
        <label className="my-3.5 block text-sm font-semibold">Title <input className={fieldClass} name="title" required autoFocus /></label>
        <label className="my-3.5 block text-sm font-semibold">Description <textarea className={fieldClass + ' resize-y'} name="description" rows="4" /></label>
        <label className="my-3.5 block text-sm font-semibold">Due date <span className="font-normal text-stone-600">(optional)</span>
          <input className={fieldClass} name="due_date" type="date" />
        </label>
        {error && <p className="text-sm text-red-800" role="alert">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" disabled={saving}
            onClick={() => dialog.current.close()}>Cancel</Button>
          <Button primary disabled={saving}>
            {saving ? 'Creating…' : 'Create ticket'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
