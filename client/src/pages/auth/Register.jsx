import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { errMsg, fieldErrors } from '../../services/api';
import { Field, Spinner } from '../../components/ui';
import { runValidation, validators as v } from '../../utils/format';
import AuthShell from './AuthShell';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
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
    const errs = runValidation(form, {
      name: [v.required('Name'), v.minLen('Name', 2)],
      email: [v.required('Email'), v.email],
      password: [v.required('Password'), v.minLen('Password', 6)],
      confirm: [(val, all) => (val === all.password ? '' : 'Passwords do not match')],
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const user = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="It takes less than a minute.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
        <Field label="Full name" name="name" autoComplete="name" value={form.name} onChange={onChange} error={errors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} error={errors.password} hint="At least 6 characters" />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} error={errors.confirm} />
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="size-4" />} Create account</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account? <Link to="/login" state={location.state} className="font-semibold text-ink underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
