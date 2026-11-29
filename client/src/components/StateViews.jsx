import { AlertTriangle, RotateCcw } from 'lucide-react';

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty card fade-up">
      <span className="empty-icon">
        <Icon size={30} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      <AlertTriangle size={20} />
      <span>{message}</span>
      {onRetry && (
        <button className="btn btn-ghost btn-sm" onClick={onRetry}>
          <RotateCcw size={16} /> Retry
        </button>
      )}
    </div>
  );
}
