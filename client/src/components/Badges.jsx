import { PRIORITY_META, STATUS_META } from '../utils/format.js';

export function StatusBadge({ status }) {
  const m = STATUS_META[status];
  return <span className={`badge badge-${m.tone}`}>{m.label}</span>;
}

export function PriorityBadge({ priority }) {
  const m = PRIORITY_META[priority];
  return (
    <span className={`badge badge-${m.tone}`}>
      <span className="dot" /> {m.label}
    </span>
  );
}
