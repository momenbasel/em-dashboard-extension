/**
 * src/ticket-stats.js — Zealer Dashboard
 *
 * Pure ticket aggregation helpers (data logic, not rendering). Kept out of
 * src/render/ on purpose — this returns plain data, not HTML.
 *
 * Extracted from popup.js (stability S-3, v2.10.6). Byte-identical behaviour.
 */

/**
 * Count tickets grouped by their actual status name (not just category
 * buckets), plus the support-analytics label counts.
 *
 * Shows the real distribution from Jira, whatever the workflow is.
 *
 * @param {Array} stories  [{ status, labels }]
 * @returns {{ byStatus: Object<string,number>, breached: number, blocked: number, total: number }}
 */
export function ticketCounts(stories) {
  // Group by status name, case-insensitive
  const byStatus = {};
  for (const s of stories) {
    const name = s.status || 'Unknown';
    byStatus[name] = (byStatus[name] || 0) + 1;
  }

  // Labels for support analytics
  const breached = stories.filter(s => s.labels?.includes('BreachedSLA')).length;
  const blocked  = stories.filter(s => s.labels?.includes('blocked-external')).length;

  return { byStatus, breached, blocked, total: stories.length };
}

export function sprintScope(stories, personal, accountId) {
  if (!personal) return stories;
  return accountId ? stories.filter(story => story.assigneeAccountId === accountId) : [];
}

export function filterTickets(stories, query, filter, today) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return stories.filter(story => {
    const done = story.statusCategory === 'done';
    if (filter === 'done' && !done) return false;
    if (filter !== 'all' && filter !== 'done' && done) return false;
    if (filter === 'unassigned' && (story.assigneeAccountId || story.assignee)) return false;
    if (filter === 'overdue' && (!story.dueDate || story.dueDate >= today)) return false;
    if (!terms.length) return true;
    const text = [story.key, story.summary, story.assignee, story.status, ...(story.labels || [])].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
