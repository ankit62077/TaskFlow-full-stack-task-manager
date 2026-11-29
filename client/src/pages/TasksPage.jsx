import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ListTodo, Plus, Search, SearchX, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskModal from '../components/TaskModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { EmptyState, ErrorBanner } from '../components/StateViews.jsx';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../utils/format.js';

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'deadline-asc', label: 'Deadline: soonest' },
  { value: 'deadline-desc', label: 'Deadline: latest' },
];

const DEFAULT_FILTERS = { q: '', status: '', priority: '', sort: 'newest' };

function SkeletonGrid() {
  return (
    <div className="task-grid" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card skeleton-card">
          <div className="skeleton sk-line sk-short" />
          <div className="skeleton sk-line" />
          <div className="skeleton sk-line sk-med" />
          <div className="skeleton sk-line sk-short" />
        </div>
      ))}
    </div>
  );
}

export default function TasksPage() {
  const toast = useToast();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState(''); // what the user is typing (debounced into filters.q)
  const [page, setPage] = useState(1);
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | { task: existing | null }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const requestId = useRef(0);

  // Debounce: wait 300ms after the user stops typing before hitting the API.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === search.trim() ? f : { ...f, q: search.trim() }));
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const id = ++requestId.current; // ignore out-of-order responses
    setLoading(true);
    setError('');
    try {
      const data = await api.listTasks({ ...filters, page, limit: PAGE_SIZE });
      if (id !== requestId.current) return;
      setTasks(data.tasks);
      setPagination(data.pagination);
      // If we deleted the last item on a page, step back one page.
      if (data.tasks.length === 0 && page > 1) setPage(page - 1);
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  const hasFilters = Boolean(filters.q || filters.status || filters.priority);
  const clearFilters = () => {
    setSearch('');
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  async function handleStatusChange(task, status) {
    setBusyId(task.id);
    try {
      await api.updateTask(task.id, { status });
      toast.success(`Marked as ${STATUS_OPTIONS.find((o) => o.value === status).label}.`);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.deleteTask(toDelete.id);
      toast.success('Task deleted.');
      setToDelete(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const showSkeleton = loading && tasks.length === 0 && !error;
  const showEmpty = !loading && !error && tasks.length === 0;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>My Tasks</h1>
          <p className="muted">
            {pagination.total} {pagination.total === 1 ? 'task' : 'tasks'}
            {hasFilters ? ' match your filters' : ' in total'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ task: null })}>
          <Plus size={18} /> New task
        </button>
      </header>

      <section className="toolbar card" aria-label="Search and filters">
        <div className="search-box">
          <Search size={18} />
          <input type="search" placeholder="Search tasks by title..." value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} aria-label="Search tasks by title" />
        </div>
        <select value={filters.status} onChange={changeFilter('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select value={filters.priority} onChange={changeFilter('priority')} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select value={filters.sort} onChange={changeFilter('sort')} aria-label="Sort tasks">
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {hasFilters && (
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <X size={16} /> Clear
          </button>
        )}
      </section>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {showSkeleton && <SkeletonGrid />}

      {showEmpty &&
        (hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="No matching tasks"
            text="Try a different search or clear the filters."
            action={
              <button className="btn btn-ghost" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={ListTodo}
            title="Your task list is empty"
            text="Add your first task to get started."
            action={
              <button className="btn btn-primary" onClick={() => setModal({ task: null })}>
                <Plus size={18} /> Create a task
              </button>
            }
          />
        ))}

      {tasks.length > 0 && (
        <div className={`task-grid ${loading ? 'is-refreshing' : ''}`}>
          {tasks.map((t, i) => (
            <TaskCard key={t.id} task={t} index={i} busy={busyId === t.id} onEdit={(task) => setModal({ task })} onDelete={setToDelete} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft size={16} /> Previous
          </button>
          <span>
            Page {page} of {pagination.pages}
          </span>
          <button className="btn btn-ghost btn-sm" disabled={page >= pagination.pages || loading} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight size={16} />
          </button>
        </nav>
      )}

      {modal && (
        <TaskModal
          task={modal.task}
          onClose={() => setModal(null)}
          onSaved={(_task, wasEdit) => {
            setModal(null);
            toast.success(wasEdit ? 'Task updated.' : 'Task created.');
            load();
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this task?"
          message={`"${toDelete.title}" will be permanently removed. This can't be undone.`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
