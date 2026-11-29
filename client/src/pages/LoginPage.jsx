import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError } from '../api/client.js';
import { validateLoginForm } from '../utils/validation.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateLoginForm(form);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setSubmitError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue to your workspace."
      footer={
        <>
          New to TaskFlow? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {submitError && <div className="error-banner" role="alert">{submitError}</div>}

        <FormField
          label="Email"
          error={errors.email}
          render={(p) => (
            <input {...p} type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
          )}
        />
        <FormField
          label="Password"
          error={errors.password}
          render={(p) => (
            <div className="input-with-action">
              <input {...p} type={showPw ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={set('password')} placeholder="Your password" />
              <button type="button" className="icon-btn" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          )}
        />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy && <Loader2 className="spin" size={16} />} Log in
        </button>
      </form>
    </AuthShell>
  );
}
