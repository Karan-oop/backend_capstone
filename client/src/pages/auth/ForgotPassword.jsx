import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { Field, Spinner } from '../../components/ui';
import { validators as v } from '../../utils/format';
import AuthShell from './AuthShell';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    const msg = v.required('Email')(email) || v.email(email);
    if (msg) return setError(msg);
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Forgot password?" subtitle="Enter your email and we’ll create a reset link.">
      {result ? (
        <div className="card p-6">
          <MailCheck className="size-8 text-accent" />
          <p className="mt-3 font-semibold">Check your inbox</p>
          <p className="mt-1 text-sm text-muted">{result.message}</p>
          {result.devResetLink && (
            <div className="mt-4 rounded-xl bg-accent-soft p-3 text-sm">
              <p className="font-semibold">Demo mode — no email service is connected.</p>
              <Link to={new URL(result.devResetLink).pathname} className="mt-1 inline-block font-semibold text-accent underline">
                Open the reset link →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field label="Email" name="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} error={error} />
          <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="size-4" />} Send reset link</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted"><Link to="/login" className="font-semibold text-ink underline">Back to sign in</Link></p>
    </AuthShell>
  );
}
