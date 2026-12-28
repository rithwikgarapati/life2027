const ticketsUrl = '/api/tickets';

async function request(path = '', options) {
  const response = await fetch(ticketsUrl + path, options);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.error || 'The board could not reach the ticket service.');
  }
  return body;
}

export async function listTickets(signal) {
  const { tickets } = await request('', { signal });
  return tickets;
}
