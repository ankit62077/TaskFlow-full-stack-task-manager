// Single source of truth for allowed values, shared by the models and validators.
const STATUSES = ['todo', 'in-progress', 'completed'];
const PRIORITIES = ['low', 'medium', 'high'];
const SORTS = ['newest', 'oldest', 'deadline-asc', 'deadline-desc'];

module.exports = { STATUSES, PRIORITIES, SORTS };
