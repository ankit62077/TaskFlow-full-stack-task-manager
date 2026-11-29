const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateTask, validateTaskQuery, validateStatsQuery } = require('../utils/validators');

const DAY_MS = 24 * 60 * 60 * 1000;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // so "a.b" searches literally

function throwIfInvalid(errors) {
  if (Object.keys(errors).length) throw AppError.validation(errors);
}

// SECURITY: every query below includes { user: req.user._id }.
// A task id that belongs to someone else simply "does not exist" for you (404).
const ownedBy = (req, extra = {}) => ({ ...extra, user: req.user._id });

function buildSort(sort) {
  switch (sort) {
    case 'oldest':
      return { createdAt: 1, _id: 1 };
    case 'deadline-asc':
      return { noDeadline: 1, deadline: 1, createdAt: -1, _id: 1 };
    case 'deadline-desc':
      return { noDeadline: 1, deadline: -1, createdAt: -1, _id: 1 };
    default:
      return { createdAt: -1, _id: -1 };
  }
}

// GET /api/tasks?q=&status=&priority=&sort=&page=&limit=
exports.listTasks = asyncHandler(async (req, res) => {
  const { errors, value: f } = validateTaskQuery(req.query);
  throwIfInvalid(errors);

  const match = ownedBy(req);
  if (f.q) match.title = { $regex: escapeRegex(f.q), $options: 'i' };
  if (f.status) match.status = f.status;
  if (f.priority) match.priority = f.priority;

  // Aggregation lets us put tasks WITHOUT a deadline last for both deadline sorts.
  const [docs, total] = await Promise.all([
    Task.aggregate([
      { $match: match },
      { $addFields: { noDeadline: { $cond: [{ $eq: [{ $ifNull: ['$deadline', null] }, null] }, 1, 0] } } },
      { $sort: buildSort(f.sort) },
      { $skip: (f.page - 1) * f.limit },
      { $limit: f.limit },
    ]),
    Task.countDocuments(match),
  ]);

  res.json({
    tasks: docs.map((d) => Task.hydrate(d)), // hydrate() so toJSON cleans the output
    pagination: { page: f.page, limit: f.limit, total, pages: Math.max(1, Math.ceil(total / f.limit)) },
  });
});

// GET /api/tasks/stats?today=YYYY-MM-DD
exports.getStats = asyncHandler(async (req, res) => {
  const { errors, value } = validateStatsQuery(req.query);
  throwIfInvalid(errors);

  const todayStart = new Date(`${value.today}T00:00:00.000Z`);
  const weekEnd = new Date(todayStart.getTime() + 7 * DAY_MS);
  const notDone = { status: { $ne: 'completed' } };

  const [[agg], upcoming, recent] = await Promise.all([
    Task.aggregate([
      { $match: ownedBy(req) },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          overdue: [{ $match: { ...notDone, deadline: { $lt: todayStart } } }, { $count: 'count' }],
          dueSoon: [{ $match: { ...notDone, deadline: { $gte: todayStart, $lt: weekEnd } } }, { $count: 'count' }],
        },
      },
    ]),
    Task.find(ownedBy(req, { ...notDone, deadline: { $ne: null } })).sort({ deadline: 1 }).limit(5),
    Task.find(ownedBy(req)).sort({ createdAt: -1 }).limit(5),
  ]);

  const countOf = (rows, key) => (rows.find((r) => r._id === key) || {}).count || 0;
  const byStatus = {
    todo: countOf(agg.byStatus, 'todo'),
    inProgress: countOf(agg.byStatus, 'in-progress'),
    completed: countOf(agg.byStatus, 'completed'),
  };
  const total = byStatus.todo + byStatus.inProgress + byStatus.completed;

  res.json({
    stats: {
      total,
      completed: byStatus.completed,
      pending: byStatus.todo + byStatus.inProgress,
      overdue: (agg.overdue[0] || {}).count || 0,
      dueSoon: (agg.dueSoon[0] || {}).count || 0,
      completionRate: total ? Math.round((byStatus.completed / total) * 100) : 0,
      byStatus,
      byPriority: {
        low: countOf(agg.byPriority, 'low'),
        medium: countOf(agg.byPriority, 'medium'),
        high: countOf(agg.byPriority, 'high'),
      },
    },
    upcoming,
    recent,
  });
});

// POST /api/tasks
exports.createTask = asyncHandler(async (req, res) => {
  const { errors, value } = validateTask(req.body);
  throwIfInvalid(errors);

  // We build the document from validated fields only, so a client can never
  // set "user" or "completedAt" themselves (prevents mass-assignment).
  const task = await Task.create({
    ...value,
    user: req.user._id,
    completedAt: value.status === 'completed' ? new Date() : null,
  });
  res.status(201).json({ task });
});

// GET /api/tasks/:id
exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne(ownedBy(req, { _id: req.params.id }));
  if (!task) throw new AppError('Task not found.', 404);
  res.json({ task });
});

// PATCH /api/tasks/:id  (send only the fields you want to change)
exports.updateTask = asyncHandler(async (req, res) => {
  const { errors, value } = validateTask(req.body, { partial: true });
  throwIfInvalid(errors);
  if (Object.keys(value).length === 0) {
    throw AppError.validation({ _: 'Provide at least one field to update.' });
  }

  const existing = await Task.findOne(ownedBy(req, { _id: req.params.id }));
  if (!existing) throw new AppError('Task not found.', 404);

  // Keep completedAt in step with status changes.
  if (value.status && value.status !== existing.status) {
    value.completedAt = value.status === 'completed' ? new Date() : null;
  }

  existing.set(value);
  await existing.save();
  res.json({ task: existing });
});

// DELETE /api/tasks/:id
exports.deleteTask = asyncHandler(async (req, res) => {
  const result = await Task.deleteOne(ownedBy(req, { _id: req.params.id }));
  if (result.deletedCount === 0) throw new AppError('Task not found.', 404);
  res.json({ message: 'Task deleted.' });
});
