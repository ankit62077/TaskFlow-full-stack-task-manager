// Pure validation helpers (no database, no Express) so they are easy to test.
// Every function returns { errors, value }:
//   errors - { fieldName: "message" } (empty object means valid)
//   value  - a cleaned object containing ONLY the fields we allow.
// Checking typeof === 'string' also blocks NoSQL-injection payloads such as
// { "email": { "$gt": "" } }.
const { STATUSES, PRIORITIES, SORTS } = require('./constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}/;
const isString = (v) => typeof v === 'string';
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const asObject = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Parses "YYYY-MM-DD" (extra time text is ignored) into a Date at 00:00 UTC.
// Returns null for impossible dates such as 2026-02-31.
function parseDateOnly(input) {
  if (!isString(input) || !DATE_RE.test(input)) return null;
  const ymd = input.slice(0, 10);
  const d = new Date(`${ymd}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== ymd) return null;
  return d;
}

function validateRegister(body) {
  body = asObject(body);
  const errors = {};
  const name = isString(body.name) ? body.name.trim() : '';
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  const password = isString(body.password) ? body.password : '';

  if (name.length < 2 || name.length > 60) errors.name = 'Name must be 2-60 characters.';
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';

  // bcrypt only uses the first 72 BYTES of a password, so we cap it there.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.password = 'Password must be 8-72 characters.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must contain at least one letter and one number.';
  }
  return { errors, value: { name, email, password } };
}

function validateLogin(body) {
  body = asObject(body);
  const errors = {};
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  const password = isString(body.password) ? body.password : '';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (!password || password.length > 128) errors.password = 'Password is required.';
  return { errors, value: { email, password } };
}

// partial=false -> creating (title required). partial=true -> updating (any subset).
function validateTask(body, { partial = false } = {}) {
  body = asObject(body);
  const errors = {};
  const value = {};

  if (!partial || has(body, 'title')) {
    const title = isString(body.title) ? body.title.trim() : '';
    if (!title) errors.title = 'Title is required.';
    else if (title.length > 120) errors.title = 'Title must be 120 characters or fewer.';
    else value.title = title;
  }

  if (has(body, 'description')) {
    if (body.description === null || body.description === '') {
      value.description = '';
    } else if (!isString(body.description)) {
      errors.description = 'Description must be text.';
    } else if (body.description.trim().length > 1000) {
      errors.description = 'Description must be 1000 characters or fewer.';
    } else {
      value.description = body.description.trim();
    }
  }

  if (has(body, 'status')) {
    if (!STATUSES.includes(body.status)) errors.status = `Status must be one of: ${STATUSES.join(', ')}.`;
    else value.status = body.status;
  }

  if (has(body, 'priority')) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.priority = `Priority must be one of: ${PRIORITIES.join(', ')}.`;
    } else value.priority = body.priority;
  }

  if (has(body, 'deadline')) {
    if (body.deadline === null || body.deadline === '') {
      value.deadline = null;
    } else {
      const d = parseDateOnly(body.deadline);
      if (!d) errors.deadline = 'Deadline must be a valid date (YYYY-MM-DD).';
      else value.deadline = d;
    }
  }
  return { errors, value };
}

// Validates GET /tasks query-string parameters and applies defaults.
function validateTaskQuery(query) {
  query = asObject(query);
  const errors = {};
  const value = { q: '', status: '', priority: '', sort: 'newest', page: 1, limit: 12 };

  if (has(query, 'q')) {
    if (!isString(query.q) || query.q.length > 100) errors.q = 'Search text must be 100 characters or fewer.';
    else value.q = query.q.trim();
  }
  if (has(query, 'status') && query.status !== '') {
    if (!STATUSES.includes(query.status)) errors.status = 'Invalid status filter.';
    else value.status = query.status;
  }
  if (has(query, 'priority') && query.priority !== '') {
    if (!PRIORITIES.includes(query.priority)) errors.priority = 'Invalid priority filter.';
    else value.priority = query.priority;
  }
  if (has(query, 'sort') && query.sort !== '') {
    if (!SORTS.includes(query.sort)) errors.sort = `Sort must be one of: ${SORTS.join(', ')}.`;
    else value.sort = query.sort;
  }
  if (has(query, 'page')) {
    const page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) errors.page = 'Page must be a positive whole number.';
    else value.page = page;
  }
  if (has(query, 'limit')) {
    const limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) errors.limit = 'Limit must be between 1 and 50.';
    else value.limit = limit;
  }
  return { errors, value };
}

// Optional ?today=YYYY-MM-DD lets the browser tell the server its local date,
// so "overdue" matches what the user sees regardless of time zone.
function validateStatsQuery(query) {
  query = asObject(query);
  const errors = {};
  let today = new Date().toISOString().slice(0, 10);
  if (has(query, 'today') && query.today !== '') {
    const d = parseDateOnly(query.today);
    if (!d || query.today.length !== 10) errors.today = 'today must be a valid date (YYYY-MM-DD).';
    else today = query.today;
  }
  return { errors, value: { today } };
}

module.exports = {
  validateRegister,
  validateLogin,
  validateTask,
  validateTaskQuery,
  validateStatsQuery,
  parseDateOnly,
};
