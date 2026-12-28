import assert from 'node:assert/strict';
import test from 'node:test';
import { listTickets } from './ticketsApi.js';

test('lists visible tickets through the Flask API', async (context) => {
  const tickets = [{ id: 1, status: 'todo' }];
  const signal = new AbortController().signal;
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json({ tickets }));
  assert.deepEqual(await listTickets(signal), tickets);
  assert.deepEqual(fetch.mock.calls[0].arguments, ['/api/tickets', { signal }]);
});
