import { useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import FormField from './FormField.jsx';
import { api, ApiError } from '../api/client.js';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, toDateInput } from '../utils/format.js';
import { validateTaskForm } from '../utils/validation.js';

// One modal for both creating (task = null) and editing (task = existing task).
export default function TaskModal({ task, onClose, onSaved }) {
  const isEdit = Boolean(task);
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    deadline: toDateInput(task?.deadline),
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateTaskForm(form);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length) return;

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      deadline: form.deadline || null,
    };
    try {
      const data = isEdit ? await api.updateTask(task.id, payload) : await api.createTask(payload);
      onSaved(data.task, isEdit);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setSubmitError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form className="modal" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
        <div className="modal-head">
          <h2 id="task-modal-title">{isEdit ? 'Edit task' : 'New task'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {submitError && (
          <div className="error-banner" role="alert">
            {submitError}
          </div>
        )}

        <FormField
          label="Title"
          error={errors.title}
          render={(p) => (
            <input {...p} ref={titleRef} value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Prepare weekly report" />
          )}
        />

        <FormField
          label="Description"
          hint="Optional"
          error={errors.description}
          render={(p) => (
            <textarea {...p} rows={3} value={form.description} onChange={set('description')} maxLength={1000} placeholder="Add any details..." />
          )}
        />

        <div className="form-row">
          <FormField
            label="Status"
            error={errors.status}
            render={(p) => (
              <select {...p} value={form.status} onChange={set('status')}>
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
          />
          <FormField
            label="Priority"
            error={errors.priority}
            render={(p) => (
              <select {...p} value={form.priority} onChange={set('priority')}>
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
          />
        </div>

        <FormField
          label="Deadline"
          hint="Optional"
          error={errors.deadline}
          render={(p) => <input {...p} type="date" value={form.deadline} onChange={set('deadline')} />}
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Loader2 className="spin" size={16} />} {isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
}
