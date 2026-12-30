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

function jsonRequest(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export function createTicket(fields) {
  return request('', jsonRequest('POST', fields));
}

export function updateTicketDetails(id, fields) {
  return request(`/${id}/details`, jsonRequest('PUT', fields));
}

export function moveTicket(id, status) {
  return request(`/${id}/status`, jsonRequest('PATCH', { status }));
}

export async function archiveCompletedTickets() {
  const { archived_count: count } = await request('/archive-completed', { method: 'POST' });
  return count;
}
