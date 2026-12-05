import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, fieldErrors } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Badge, Field, Spinner } from '../../components/ui';
import { formatDate, runValidation, validators as v } from '../../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwBusy, setPwBusy] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    const errs = runValidation(form, {
      name: [v.required('Name'), v.minLen('Name', 2)],
      phone: [(val) => (val.trim() ? v.phone(val) : '')],
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const { data } = await api.put('/auth/profile', { name: form.name.trim(), phone: form.phone.trim() });
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const errs = runValidation(pw, {
      currentPassword: [v.required('Current password')],
      newPassword: [v.required('New password'), v.minLen('New password', 6)],
      confirm: [(val, all) => (val === all.newPassword ? '' : 'Passwords do not match')],
    });
    setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setPwBusy(true);
    try {
      await api.put('/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setPwBusy(false);
    }
  };

  const onPw = (e) => { setPw((p) => ({ ...p, [e.target.name]: e.target.value })); setPwErrors((x) => ({ ...x, [e.target.name]: '' })); };

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="mb-6 flex items-center gap-4">
          <div className="grid size-16 place-items-center rounded-full bg-ink font-display text-2xl font-bold text-cream">{user.name[0]}</div>
          <div>
            <p className="text-lg font-bold">{user.name}</p>
            <p className="text-sm text-muted">{user.email}</p>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted"><Badge>{user.role}</Badge> Member since {formatDate(user.createdAt)}</div>
          </div>
        </div>
        <form onSubmit={saveProfile} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="name" value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors({}); }} error={errors.name} />
          <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={(e) => { setForm((f) => ({ ...f, phone: e.target.value })); setErrors({}); }} error={errors.phone} />
          <Field label="Email" name="email" value={user.email} disabled hint="Email can’t be changed" className="sm:col-span-2" />
          <div className="sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />} Save changes</button></div>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="mb-1 text-xl font-bold">Change password</h2>
        <p className="mb-5 text-sm text-muted">Passwords are hashed with bcrypt — we never store them in plain text.</p>
        <form onSubmit={changePassword} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={onPw} error={pwErrors.currentPassword} className="sm:col-span-2" />
          <Field label="New password" name="newPassword" type="password" autoComplete="new-password" value={pw.newPassword} onChange={onPw} error={pwErrors.newPassword} />
          <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" value={pw.confirm} onChange={onPw} error={pwErrors.confirm} />
          <div className="sm:col-span-2"><button className="btn-primary" disabled={pwBusy}>{pwBusy && <Spinner className="size-4" />} Update password</button></div>
        </form>
      </section>
    </div>
  );
}
