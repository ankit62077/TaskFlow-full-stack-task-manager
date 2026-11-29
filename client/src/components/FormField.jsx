import { useId } from 'react';

// A label + input (or custom control) + error message, wired together for accessibility.
export default function FormField({ label, error, hint, children, render }) {
  const id = useId();
  const errId = `${id}-error`;
  const control = render ? render({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? errId : undefined }) : children;
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {control}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && (
        <small id={errId} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}
