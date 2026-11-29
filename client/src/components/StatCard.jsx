export default function StatCard({ label, value, icon: Icon, tone = 'indigo', hint, delay = 0 }) {
  return (
    <div className="card stat-card fade-up" style={{ animationDelay: `${delay}ms` }}>
      <span className={`stat-icon tone-${tone}`}>
        <Icon size={22} />
      </span>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </div>
  );
}
