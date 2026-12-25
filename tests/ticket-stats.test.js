/**
 * tests/ticket-stats.test.js — src/ticket-stats.js
 * Run: node tests/ticket-stats.test.js
 */
import { ticketCounts, filterTickets, sprintScope } from '../src/ticket-stats.js';

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log(`  ✓ ${name}`); }
  catch (e) { fail++; console.log(`  ✗ ${name}\n    ${e.message}`); }
}
function assert(cond, msg = 'assertion failed') { if (!cond) throw new Error(msg); }
const eq = (a, b) => assert(JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} !== ${JSON.stringify(b)}`);

console.log('\nticketCounts');
test('empty list → zeros', () => {
  eq(ticketCounts([]), { byStatus: {}, breached: 0, blocked: 0, total: 0 });
});
test('groups by status name', () => {
  const r = ticketCounts([{ status: 'Open' }, { status: 'Open' }, { status: 'In Progress' }]);
  eq(r.byStatus, { Open: 2, 'In Progress': 1 });
  assert(r.total === 3, 'total');
});
test('missing status → Unknown bucket', () => {
  const r = ticketCounts([{ status: null }, {}]);
  eq(r.byStatus, { Unknown: 2 });
});
test('counts BreachedSLA + blocked-external labels', () => {
  const r = ticketCounts([
    { status: 'Open', labels: ['BreachedSLA'] },
    { status: 'Open', labels: ['blocked-external'] },
    { status: 'Open', labels: ['BreachedSLA', 'blocked-external'] },
    { status: 'Open', labels: [] },
  ]);
  assert(r.breached === 2, `breached ${r.breached}`);
  assert(r.blocked === 2, `blocked ${r.blocked}`);
  assert(r.total === 4, 'total');
});
test('handles missing labels array safely', () => {
  const r = ticketCounts([{ status: 'Open' }]);
  assert(r.breached === 0 && r.blocked === 0, 'no labels → 0/0');
});

const open = { key: 'TEST-1', summary: 'Improve dashboard', labels: ['web'], status: 'In progress',
  assignee: 'Noor', assigneeAccountId: 'n', dueDate: '2026-04-04' };
const done = { key: 'TEST-2', summary: 'Review dates', statusCategory: 'done', dueDate: '2026-04-03' };
const pending = { key: 'TEST-3', summary: 'Add account view', status: 'Open', dueDate: '2026-04-05' };
const stories = [open, done, pending];

test('personal scope requires a resolved identity and matches only the account id', () => {
  eq(sprintScope(stories, true, undefined), []);
  eq(sprintScope(stories, true, 'n'), [open]);
  eq(sprintScope(stories, false, undefined), stories);
});
test('search combines key, summary, name, status and label', () => {
  eq(filterTickets(stories, ' NooR TEST-1 dashboard WEB  progress ', 'all'), [open]);
  eq(filterTickets(stories, '  ', 'all'), stories);
  eq(filterTickets(stories, 'Noor', 'done'), []);
});
test('overdue includes only unfinished tickets before the local date', () => {
  eq(filterTickets([...stories, {}], '', 'overdue', '2026-04-05'), [open]);
});
test('open and unassigned filters exclude completed work', () => {
  eq(filterTickets(stories, '', 'unassigned'), [pending]);
  eq(filterTickets(stories, '', 'open'), [open, pending]);
  eq(filterTickets(stories, '', 'done'), [done]);
});

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail > 0 ? 1 : 0);
