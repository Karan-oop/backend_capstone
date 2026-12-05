import { formatPrice, FREE_SHIPPING_ABOVE } from '../utils/format';

/** Subtotal / shipping / tax / total block used by cart, checkout and order pages. */
export default function OrderSummary({ subtotal, shipping, tax, total, children, showFreeHint = false }) {
  const remaining = FREE_SHIPPING_ABOVE - subtotal;
  return (
    <div className="card p-6">
      <h2 className="text-xl font-bold">Order summary</h2>
      {showFreeHint && subtotal > 0 && remaining > 0 && (
        <div className="mt-4 rounded-2xl bg-accent-soft p-3 text-sm">
          Add <strong>{formatPrice(remaining)}</strong> more for free shipping.
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_ABOVE) * 100)}%` }} />
          </div>
        </div>
      )}
      <dl className="mt-5 space-y-3 text-sm">
        <Row label="Subtotal" value={formatPrice(subtotal)} />
        <Row label="Shipping" value={shipping === 0 ? <span className="font-semibold text-emerald-700">Free</span> : formatPrice(shipping)} />
        <Row label="GST (18%)" value={formatPrice(tax)} />
        <div className="border-t border-line pt-3">
          <Row label={<span className="text-base font-bold text-ink">Total</span>} value={<span className="font-display text-2xl font-extrabold">{formatPrice(total)}</span>} />
        </div>
      </dl>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
