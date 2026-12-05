import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, fieldErrors } from '../services/api';
import { Field, Spinner } from './ui';
import { runValidation, validators as v } from '../utils/format';

const EMPTY = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false };

/** Create or edit an address. Calls onSaved(address) after a successful save. */
export default function AddressForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const editing = !!initial?._id;

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = runValidation(form, {
      fullName: [v.required('Full name'), v.minLen('Full name', 2)],
      phone: [v.required('Phone'), v.phone],
      line1: [v.required('Address line 1'), v.minLen('Address line 1', 3)],
      city: [v.required('City')],
      state: [v.required('State')],
      postalCode: [v.required('PIN code'), v.pin],
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const { label, fullName, phone, line1, line2, city, state, postalCode, country, isDefault } = form;
    const payload = { label, fullName, phone, line1, line2, city, state, postalCode, country, isDefault };
    try {
      const { data } = editing ? await api.put(`/addresses/${initial._id}`, payload) : await api.post('/addresses', payload);
      toast.success(editing ? 'Address updated' : 'Address saved');
      onSaved?.(data.address);
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="fullName" value={form.fullName} onChange={onChange} error={errors.fullName} autoComplete="name" />
      <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={onChange} error={errors.phone} autoComplete="tel" />
      <Field label="Address line 1" name="line1" value={form.line1} onChange={onChange} error={errors.line1} className="sm:col-span-2" placeholder="House no., street" autoComplete="address-line1" />
      <Field label="Address line 2 (optional)" name="line2" value={form.line2} onChange={onChange} className="sm:col-span-2" placeholder="Landmark, area" autoComplete="address-line2" />
      <Field label="City" name="city" value={form.city} onChange={onChange} error={errors.city} autoComplete="address-level2" />
      <Field label="State" name="state" value={form.state} onChange={onChange} error={errors.state} autoComplete="address-level1" />
      <Field label="PIN code" name="postalCode" inputMode="numeric" maxLength={6} value={form.postalCode} onChange={onChange} error={errors.postalCode} autoComplete="postal-code" />
      <Field label="Label" name="label" as="select" value={form.label} onChange={onChange}>
        <option>Home</option>
        <option>Work</option>
        <option>Other</option>
      </Field>
      <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={onChange} className="size-4 accent-[var(--color-ink)]" />
        Make this my default address
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />} {editing ? 'Save changes' : 'Save address'}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
