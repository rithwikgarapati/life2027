import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveCompletedTickets, createTicket, listTickets, moveTicket, updateTicketDetails } from './ticketsApi.js';

test('lists visible tickets through the Flask API', async (context) => {
  const tickets = [{ id: 1, status: 'todo' }];
  const signal = new AbortController().signal;
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json({ tickets }));
  assert.deepEqual(await listTickets(signal), tickets);
  assert.deepEqual(fetch.mock.calls[0].arguments, ['/api/tickets', { signal }]);
});

test('creates a ticket with the optional fields and lets Flask set the status', async (context) => {
  const fields = { title: 'Pick up books', description: 'Hold shelf', due_date: null };
  const created = { ...fields, id: 4, status: 'todo' };
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json(created));
  assert.deepEqual(await createTicket(fields), created);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/tickets');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(options.body), fields);
});

test('preserves the API error so the user can correct the form', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => (
    Response.json({ error: 'Invalid due date.' }, { status: 400 })
  ));
  await assert.rejects(createTicket({}), /Invalid due date/);
});

test('updates ticket details and sends null to clear optional fields', async (context) => {
  const fields = { title: 'Return books', description: null, due_date: null };
  const updated = { ...fields, id: 4, status: 'done' };
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json(updated));
  assert.deepEqual(await updateTicketDetails(4, fields), updated);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/tickets/4/details');
  assert.equal(options.method, 'PUT');
  assert.deepEqual(JSON.parse(options.body), fields);
});

test('moves a ticket through the status endpoint', async (context) => {
  const updated = { id: 4, status: 'in_progress' };
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json(updated));
  assert.deepEqual(await moveTicket(4, 'in_progress'), updated);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/tickets/4/status');
  assert.equal(options.method, 'PATCH');
  assert.deepEqual(JSON.parse(options.body), { status: 'in_progress' });
});

test('archives completed tickets with the archive action', async (context) => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => (
    Response.json({ archived_count: 2 })
  ));
  assert.equal(await archiveCompletedTickets(), 2);
  assert.deepEqual(fetch.mock.calls[0].arguments, [
    '/api/tickets/archive-completed',
    { method: 'POST' },
  ]);
});
