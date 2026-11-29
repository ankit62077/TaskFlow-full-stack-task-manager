import { CheckCircle2 } from 'lucide-react';
import Logo from './Logo.jsx';

const POINTS = ['Plan your day with clear priorities', 'Never miss a deadline again', 'See your progress at a glance'];

// Two-column layout shared by the login and register pages.
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Logo size={36} />
        <h2>Get things done, beautifully.</h2>
        <ul>
          {POINTS.map((p) => (
            <li key={p}>
              <CheckCircle2 size={20} /> {p}
            </li>
          ))}
        </ul>
      </aside>
      <main className="auth-main">
        <div className="auth-card fade-up">
          <div className="auth-logo-mobile">
            <Logo size={30} />
          </div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}
