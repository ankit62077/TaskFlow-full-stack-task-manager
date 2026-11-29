import { Calendar, Pencil, Trash2 } from 'lucide-react';
import { PriorityBadge } from './Badges.jsx';
import { STATUS_OPTIONS, deadlineLabel, isOverdue } from '../utils/format.js';

export default function TaskCard({ task, index = 0, busy, onEdit, onDelete, onStatusChange }) {
  const overdue = isOverdue(task);
  const done = task.status === 'completed';

  return (
    <article
      className={`card task-card fade-up priority-${task.priority} ${done ? 'is-done' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <div className="task-top">
        <PriorityBadge priority={task.priority} />
        <div className="task-actions">
          <button className="icon-btn" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>
            <Pencil size={17} />
          </button>
          <button className="icon-btn danger" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`}>
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <h3 className="task-title">{task.title}</h3>
      {task.description ? <p className="task-desc">{task.description}</p> : <p className="task-desc muted">No description</p>}

      <div className="task-bottom">
        <span className={`deadline ${overdue ? 'is-overdue' : ''}`}>
          <Calendar size={15} /> {deadlineLabel(task)}
        </span>
        <select
          className={`status-select status-${task.status}`}
          value={task.status}
          disabled={busy}
          onChange={(e) => onStatusChange(task, e.target.value)}
          aria-label={`Status of ${task.title}`}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
    </article>
  );
}
