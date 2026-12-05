const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

export const formatPrice = (n) => inr.format(Number(n) || 0);

export const formatDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : '';

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

export const discountPct = (price, compare) => (compare > price ? Math.round(((compare - price) / compare) * 100) : 0);

export const FREE_SHIPPING_ABOVE = 999;

/** Simple client-side validators mirroring the server rules. Each returns an error string or ''. */
export const validators = {
  required: (label) => (v) => (String(v ?? '').trim() ? '' : `${label} is required`),
  email: (v) => (/^\S+@\S+\.\S+$/.test(String(v).trim()) ? '' : 'Enter a valid email address'),
  minLen: (label, n) => (v) => (String(v ?? '').trim().length >= n ? '' : `${label} must be at least ${n} characters`),
  phone: (v) => (/^[+]?[0-9\s-]{7,15}$/.test(String(v).trim()) ? '' : 'Enter a valid phone number'),
  pin: (v) => (/^[0-9]{6}$/.test(String(v).trim()) ? '' : 'PIN code must be 6 digits'),
};

/** Runs { field: [validator...] } rules against values; returns { field: message } for failures. */
export function runValidation(values, rules) {
  const errors = {};
  for (const [field, fns] of Object.entries(rules)) {
    for (const fn of fns) {
      const msg = fn(values[field], values);
      if (msg) { errors[field] = msg; break; }
    }
  }
  return errors;
}
