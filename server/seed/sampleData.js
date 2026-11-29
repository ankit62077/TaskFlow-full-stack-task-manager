// Sample data. Deadlines are relative to "today" so the demo always looks fresh
// (some overdue, some due soon, some far away, some with no deadline).
const DEMO_USER = { name: 'Demo User', email: 'demo@taskflow.dev', password: 'Demo@1234' };

const dayOffset = (days) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

function buildSampleTasks() {
  return [
    { title: 'Finalize Q4 product roadmap', description: 'Align with design and engineering leads, then share the draft with stakeholders.', status: 'in-progress', priority: 'high', deadline: dayOffset(2) },
    { title: 'Fix login page redirect bug', description: 'Users are sent to a blank page after session expiry.', status: 'todo', priority: 'high', deadline: dayOffset(-2) },
    { title: 'Write onboarding email sequence', description: 'Three emails: welcome, first-week tips, feedback request.', status: 'todo', priority: 'medium', deadline: dayOffset(5) },
    { title: 'Review pull request #128', description: 'Check test coverage and naming conventions.', status: 'completed', priority: 'medium', deadline: dayOffset(-1) },
    { title: 'Prepare client demo slides', description: 'Highlight the new dashboard and reporting features.', status: 'in-progress', priority: 'high', deadline: dayOffset(1) },
    { title: 'Update dependencies', description: 'Run npm audit and bump minor versions.', status: 'todo', priority: 'low', deadline: dayOffset(14) },
    { title: 'Book team offsite venue', description: 'Shortlist three options within budget.', status: 'todo', priority: 'low', deadline: null },
    { title: 'Set up automated database backups', description: 'Daily snapshot with 14-day retention.', status: 'completed', priority: 'high', deadline: dayOffset(-6) },
    { title: 'Design empty-state illustrations', description: 'Tasks, search results and notifications.', status: 'in-progress', priority: 'low', deadline: dayOffset(9) },
    { title: 'Plan sprint retrospective', description: 'Collect feedback in advance using a short form.', status: 'todo', priority: 'medium', deadline: dayOffset(3) },
    { title: 'Respond to customer support backlog', description: 'Clear tickets older than 3 days.', status: 'completed', priority: 'medium', deadline: dayOffset(-3) },
    { title: 'Draft privacy policy update', description: 'Needs legal review before publishing.', status: 'todo', priority: 'high', deadline: dayOffset(21) },
    { title: 'Learn MongoDB aggregation pipelines', description: 'Practice $group, $facet and $lookup stages.', status: 'in-progress', priority: 'medium', deadline: null },
    { title: 'Organize shared design files', description: 'Rename frames and archive old versions.', status: 'completed', priority: 'low', deadline: null },
  ];
}

module.exports = { DEMO_USER, buildSampleTasks };
