import assert from 'node:assert/strict';
import test from 'node:test';
import { dueDateDetails } from '../src/dueDate.js';

const ticket = { status: 'todo', due_date: '2027-01-10' };
const time = (localDateTime) => new Date(localDateTime).getTime();

test('starts warning exactly 24 hours before the end of the local due date', () => {
  assert.equal(dueDateDetails(ticket, time('2027-01-09T23:59:59')).urgency, '');
  assert.equal(dueDateDetails(ticket, time('2027-01-10T00:00:00')).urgency, 'Due soon');
  assert.equal(dueDateDetails(ticket, time('2027-01-10T23:59:59')).urgency, 'Due soon');
});

test('keeps unfinished cards overdue after the local due date ends', () => {
  for (const status of ['todo', 'in_progress']) {
    const details = dueDateDetails({ ...ticket, status }, time('2027-01-11T00:00:00'));
    assert.equal(details.urgency, 'Overdue');
  }
});

test('omits warnings on complete cards and tickets without dates', () => {
  const now = time('2027-01-15T00:00:00');
  assert.equal(dueDateDetails({ ...ticket, status: 'done' }, now).urgency, '');
  assert.equal(dueDateDetails({ ...ticket, due_date: null }, now), null);
});
