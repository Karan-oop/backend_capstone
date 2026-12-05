import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Field, Spinner } from '../../components/ui';
import AuthShell from './AuthShell';

export default function ResetPassword() {
  const { token } = useParams();
  const { applySession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password: form.password });
      const user = applySession(data);
      toast.success('Password updated — you’re signed in');
      navigate(user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  return (
    <AuthShell title="Set a new password" subtitle="Choose something you haven’t used before.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError} <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link>
          </div>
        )}
        <Field label="New password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} error={errors.password} />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} error={errors.confirm} />
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="size-4" />} Update password</button>
      </form>
    </AuthShell>
  );
}
