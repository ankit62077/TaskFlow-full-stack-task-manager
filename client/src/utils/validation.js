// Front-end validation mirrors the server rules so users get instant feedback.
// The server still re-checks everything: front-end checks are a convenience, not security.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegisterForm({ name, email, password }) {
  const e = {};
  if (name.trim().length < 2 || name.trim().length > 60) e.name = 'Name must be 2-60 characters.';
  if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address.';
  if (password.length < 8) e.password = 'Password must be at least 8 characters.';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) e.password = 'Use at least one letter and one number.';
  else if (new TextEncoder().encode(password).length > 72) e.password = 'Password is too long (max 72 bytes).';
  return e;
}

export function validateLoginForm({ email, password }) {
  const e = {};
  if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  return e;
}

export function validateTaskForm({ title, description, deadline }) {
  const e = {};
  if (!title.trim()) e.title = 'Title is required.';
  else if (title.trim().length > 120) e.title = 'Title must be 120 characters or fewer.';
  if (description.trim().length > 1000) e.description = 'Description must be 1000 characters or fewer.';
  if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) e.deadline = 'Enter a valid date.';
  return e;
}
