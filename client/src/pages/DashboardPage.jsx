import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, ListTodo, Plus, CalendarClock } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatCard from '../components/StatCard.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import TaskModal from '../components/TaskModal.jsx';
import Spinner from '../components/Spinner.jsx';
import { EmptyState, ErrorBanner } from '../components/StateViews.jsx';
import { PriorityBadge, StatusBadge } from '../components/Badges.jsx';
import { deadlineLabel, greeting, isOverdue, todayYMD } from '../utils/format.js';

function Bar({ label, value, total, tone }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bar-row">
      <div className="bar-head">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="bar-track">
        <div className={`bar-fill tone-bg-${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function MiniTaskList({ tasks, showStatus }) {
  return (
    <ul className="mini-list">
      {tasks.map((t) => (
        <li key={t.id}>
          <div className="mini-main">
            <strong>{t.title}</strong>
            <span className={`mini-sub ${isOverdue(t) ? 'is-overdue' : ''}`}>{deadlineLabel(t)}</span>
          </div>
          {showStatus ? <StatusBadge status={t.status} /> : <PriorityBadge priority={t.priority} />}
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.getStats({ today: todayYMD() }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = user.name.split(' ')[0];
  const s = data?.stats;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>
            {greeting()}, {firstName} 👋
          </h1>
          <p className="muted">Here's what's happening with your tasks.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={18} /> New task
        </button>
      </header>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {loading && !data && <Spinner label="Loading your dashboard..." />}

      {s && s.total === 0 && (
        <EmptyState
          icon={ListTodo}
          title="No tasks yet"
          text="Create your first task and your statistics will show up here."
          action={
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={18} /> Create a task
            </button>
          }
        />
      )}

      {s && s.total > 0 && (
        <>
          <section className="stat-grid" aria-label="Task statistics">
            <StatCard label="Total tasks" value={s.total} icon={ListTodo} tone="indigo" delay={0} />
            <StatCard label="Completed" value={s.completed} icon={CheckCircle2} tone="green" hint={`${s.completionRate}% done`} delay={60} />
            <StatCard label="Pending" value={s.pending} icon={Clock} tone="amber" hint={`${s.byStatus.inProgress} in progress`} delay={120} />
            <StatCard label="Overdue" value={s.overdue} icon={AlertTriangle} tone="red" hint={`${s.dueSoon} due this week`} delay={180} />
          </section>

          <section className="dash-grid">
            <div className="card panel fade-up" style={{ animationDelay: '200ms' }}>
              <h2>Progress</h2>
              <div className="progress-body">
                <ProgressRing percent={s.completionRate} />
                <div className="bars">
                  <Bar label="To Do" value={s.byStatus.todo} total={s.total} tone="slate" />
                  <Bar label="In Progress" value={s.byStatus.inProgress} total={s.total} tone="amber" />
                  <Bar label="Completed" value={s.byStatus.completed} total={s.total} tone="green" />
                </div>
              </div>
            </div>

            <div className="card panel fade-up" style={{ animationDelay: '260ms' }}>
              <h2>By priority</h2>
              <div className="bars">
                <Bar label="High" value={s.byPriority.high} total={s.total} tone="red" />
                <Bar label="Medium" value={s.byPriority.medium} total={s.total} tone="amber" />
                <Bar label="Low" value={s.byPriority.low} total={s.total} tone="blue" />
              </div>
            </div>

            <div className="card panel fade-up" style={{ animationDelay: '320ms' }}>
              <div className="panel-head">
                <h2>
                  <CalendarClock size={18} /> Upcoming deadlines
                </h2>
                <Link to="/tasks">View all</Link>
              </div>
              {data.upcoming.length ? (
                <MiniTaskList tasks={data.upcoming} />
              ) : (
                <p className="muted panel-empty">Nothing with a deadline. Enjoy the calm!</p>
              )}
            </div>

            <div className="card panel fade-up" style={{ animationDelay: '380ms' }}>
              <div className="panel-head">
                <h2>Recently added</h2>
                <Link to="/tasks">View all</Link>
              </div>
              <MiniTaskList tasks={data.recent} showStatus />
            </div>
          </section>
        </>
      )}

      {modalOpen && (
        <TaskModal
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            toast.success('Task created.');
            load();
          }}
        />
      )}
    </div>
  );
}
