import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';
import { Field, Spinner } from '../../components/ui';
import { runValidation, validators as v } from '../../utils/format';
import AuthShell from './AuthShell';

const DEMO = [
  ['Customer', 'aarav@nestly.dev', 'Customer@123'],
  ['Admin', 'admin@nestly.dev', 'Admin@123'],
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
    setFormError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = runValidation(form, { email: [v.required('Email'), v.email], password: [v.required('Password')] });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const from = location.state?.from;
      navigate(user.role === 'admin' ? (from?.startsWith('/admin') ? from : '/admin') : from || '/', { replace: true });
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Nestly account.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />
        <div>
          <Field label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={onChange} error={errors.password} />
          <Link to="/forgot-password" className="mt-2 inline-block text-sm font-medium text-muted hover:text-ink">Forgot password?</Link>
        </div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="size-4" />} Sign in</button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New to Nestly? <Link to="/register" state={location.state} className="font-semibold text-ink underline">Create an account</Link>
      </p>

      <div className="mt-8 rounded-2xl border border-dashed border-line bg-white p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Demo accounts</p>
        <div className="flex flex-wrap gap-2">
          {DEMO.map(([role, email, password]) => (
            <button key={role} type="button" className="chip" onClick={() => { setForm({ email, password }); setErrors({}); setFormError(''); }}>
              Fill {role}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
