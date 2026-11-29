// Display helpers and the labels/colours for statuses and priorities.
export const STATUS_META = {
  todo: { label: 'To Do', tone: 'slate' },
  'in-progress': { label: 'In Progress', tone: 'amber' },
  completed: { label: 'Completed', tone: 'green' },
};

export const PRIORITY_META = {
  low: { label: 'Low', tone: 'blue' },
  medium: { label: 'Medium', tone: 'amber' },
  high: { label: 'High', tone: 'red' },
};

export const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label }));
export const PRIORITY_OPTIONS = Object.entries(PRIORITY_META).map(([value, m]) => ({ value, label: m.label }));

// "YYYY-MM-DD" for today in the user's LOCAL time zone.
export function todayYMD() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Deadlines are stored as midnight UTC; we only care about the calendar day,
// so we read the first 10 characters instead of converting time zones.
export const toDateInput = (iso) => (iso ? iso.slice(0, 10) : '');

export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isOverdue(task) {
  return Boolean(task.deadline) && task.status !== 'completed' && toDateInput(task.deadline) < todayYMD();
}

// Whole days from today to the deadline (negative = past).
export function daysUntil(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

export function deadlineLabel(task) {
  if (!task.deadline) return 'No deadline';
  const n = daysUntil(task.deadline);
  if (task.status === 'completed') return formatDate(task.deadline);
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  if (n === -1) return 'Overdue by 1 day';
  if (n < 0) return `Overdue by ${-n} days`;
  if (n <= 7) return `Due in ${n} days`;
  return formatDate(task.deadline);
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
