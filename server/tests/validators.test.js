// Run with:  npm test   (uses Node's built-in test runner, no extra packages)
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateRegister,
  validateLogin,
  validateTask,
  validateTaskQuery,
  validateStatsQuery,
  parseDateOnly,
} = require('../utils/validators');

const keys = (o) => Object.keys(o).sort();

test('register: accepts valid input and normalises email', () => {
  const { errors, value } = validateRegister({ name: '  Asha ', email: ' ASHA@Example.COM ', password: 'Passw0rdX' });
  assert.deepEqual(errors, {});
  assert.equal(value.name, 'Asha');
  assert.equal(value.email, 'asha@example.com');
});

test('register: rejects weak or malformed input', () => {
  assert.deepEqual(keys(validateRegister({}).errors), ['email', 'name', 'password']);
  assert.ok(validateRegister({ name: 'Al', email: 'a@b.co', password: 'short1' }).errors.password);
  assert.ok(validateRegister({ name: 'Al', email: 'a@b.co', password: 'onlyletters' }).errors.password);
  assert.ok(validateRegister({ name: 'Al', email: 'a@b.co', password: '12345678' }).errors.password);
  assert.ok(validateRegister({ name: 'Al', email: 'not-an-email', password: 'Passw0rdX' }).errors.email);
});

test('register: rejects passwords over bcrypt 72-byte limit', () => {
  const long = 'a1'.repeat(37); // 74 bytes
  assert.ok(validateRegister({ name: 'Al', email: 'a@b.co', password: long }).errors.password);
});

test('NoSQL injection objects are rejected as non-strings', () => {
  const r = validateLogin({ email: { $gt: '' }, password: { $gt: '' } });
  assert.ok(r.errors.email);
  assert.ok(r.errors.password);
  assert.ok(validateRegister(null).errors.name);
});

test('task: title required on create, optional on partial update', () => {
  assert.ok(validateTask({}).errors.title);
  assert.deepEqual(validateTask({ status: 'completed' }, { partial: true }).errors, {});
  assert.ok(validateTask({ title: 'x'.repeat(121) }).errors.title);
});

test('task: only whitelisted fields survive (no mass assignment)', () => {
  const { value } = validateTask({ title: 'Hi', user: 'attacker', completedAt: 'x', _id: 'y', role: 'admin' });
  assert.deepEqual(keys(value), ['title']);
});

test('task: validates status, priority and deadline', () => {
  assert.ok(validateTask({ title: 'a', status: 'done' }).errors.status);
  assert.ok(validateTask({ title: 'a', priority: 'urgent' }).errors.priority);
  assert.ok(validateTask({ title: 'a', deadline: 'tomorrow' }).errors.deadline);
  assert.ok(validateTask({ title: 'a', deadline: '2026-02-31' }).errors.deadline);
  const ok = validateTask({ title: 'a', status: 'in-progress', priority: 'high', deadline: '2026-12-05' });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.value.deadline.toISOString(), '2026-12-05T00:00:00.000Z');
});

test('task: empty deadline clears it, empty description allowed', () => {
  const { errors, value } = validateTask({ deadline: '', description: null }, { partial: true });
  assert.deepEqual(errors, {});
  assert.equal(value.deadline, null);
  assert.equal(value.description, '');
});

test('parseDateOnly handles edge cases', () => {
  assert.equal(parseDateOnly('2028-02-29').toISOString(), '2028-02-29T00:00:00.000Z');
  assert.equal(parseDateOnly('2027-02-29'), null);
  assert.equal(parseDateOnly(20261201), null);
});

test('query: defaults and validation', () => {
  const d = validateTaskQuery({});
  assert.deepEqual(d.errors, {});
  assert.deepEqual(d.value, { q: '', status: '', priority: '', sort: 'newest', page: 1, limit: 12 });
  assert.ok(validateTaskQuery({ status: 'nope' }).errors.status);
  assert.ok(validateTaskQuery({ sort: 'random' }).errors.sort);
  assert.ok(validateTaskQuery({ page: '0' }).errors.page);
  assert.ok(validateTaskQuery({ limit: '500' }).errors.limit);
  assert.ok(validateTaskQuery({ q: ['a', 'b'] }).errors.q);
  assert.ok(validateTaskQuery({ status: { $ne: 'x' } }).errors.status);
  assert.equal(validateTaskQuery({ page: '3', limit: '20', q: ' fix ' }).value.q, 'fix');
});

test('stats query: today must be a real date', () => {
  assert.deepEqual(validateStatsQuery({ today: '2026-11-29' }).value, { today: '2026-11-29' });
  assert.ok(validateStatsQuery({ today: '2026-13-01' }).errors.today);
  assert.ok(validateStatsQuery({ today: '2026-11-29T10:00' }).errors.today);
  assert.match(validateStatsQuery({}).value.today, /^\d{4}-\d{2}-\d{2}$/);
});
