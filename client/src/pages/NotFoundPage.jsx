import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';

export default function NotFoundPage() {
  return (
    <div className="spinner-page notfound">
      <Logo size={36} />
      <h1>404</h1>
      <p className="muted">We couldn't find that page.</p>
      <Link className="btn btn-primary" to="/">
        Back to dashboard
      </Link>
    </div>
  );
}
