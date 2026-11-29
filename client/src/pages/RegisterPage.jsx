import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError } from '../api/client.js';
import { validateRegisterForm } from '../utils/validation.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateRegisterForm(form);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setSubmitError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organising your work in under a minute."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {submitError && <div className="error-banner" role="alert">{submitError}</div>}

        <FormField
          label="Full name"
          error={errors.name}
          render={(p) => <input {...p} autoComplete="name" value={form.name} onChange={set('name')} placeholder="Asha Patel" />}
        />
        <FormField
          label="Email"
          error={errors.email}
          render={(p) => (
            <input {...p} type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
          )}
        />
        <FormField
          label="Password"
          hint="At least 8 characters, with a letter and a number."
          error={errors.password}
          render={(p) => (
            <div className="input-with-action">
              <input {...p} type={showPw ? 'text' : 'password'} autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Create a password" />
              <button type="button" className="icon-btn" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          )}
        />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy && <Loader2 className="spin" size={16} />} Create account
        </button>
      </form>
    </AuthShell>
  );
}
