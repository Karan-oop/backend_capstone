import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Banknote, ChevronDown, CreditCard, Plus, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import AddressForm from '../components/AddressForm';
import { PageLoader, ProductImage, Spinner } from '../components/ui';
import { formatDate, formatPrice, FREE_SHIPPING_ABOVE } from '../utils/format';

const PAYMENT_METHODS = [
  { value: 'mock_card', icon: CreditCard, title: 'Card', tag: 'Test mode', desc: 'Simulated on the next screen — no card details needed' },
  { value: 'cod', icon: Banknote, title: 'Cash on delivery', desc: 'Pay in cash when your order arrives' },
];

export default function Checkout() {
  const { user } = useAuth();
  const { cart, cartLoading, refreshCart } = useShop();
  const { data, loading, reload } = useApi('/addresses');
  const navigate = useNavigate();
  const [addressId, setAddressId] = useState('');
  const [adding, setAdding] = useState(false);
  const [method, setMethod] = useState('mock_card');
  const [placing, setPlacing] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const addresses = useMemo(() => data?.addresses || [], [data]);
  useEffect(() => {
    if (!addressId && addresses.length) setAddressId((addresses.find((a) => a.isDefault) || addresses[0])._id);
    if (!loading && addresses.length === 0) setAdding(true);
  }, [addresses, addressId, loading]);

  if (loading || (cartLoading && !cart.items.length)) return <PageLoader />;
  if (!placing && cart.items.length === 0) return <Navigate to="/cart" replace />;

  const etaFrom = new Date(Date.now() + 3 * 86400000);
  const etaTo = new Date(Date.now() + 5 * 86400000);
  const ctaLabel = method === 'cod' ? 'Place order' : 'Continue to payment';
  const canPlace = !!addressId && !adding && !placing;

  const placeOrder = async () => {
    if (!addressId) return toast.error('Please add a delivery address');
    setPlacing(true);
    try {
      const { data: res } = await api.post('/orders', { addressId, paymentMethod: method });
      await refreshCart();
      navigate(method === 'mock_card' ? `/payment/${res.order._id}` : `/order-success/${res.order._id}`, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      await refreshCart();
      setPlacing(false);
    }
  };

  const summary = (
    <>
      <ul className="space-y-4">
        {cart.items.map((i) => (
          <li key={i._id} className="flex items-center gap-3">
            <div className="relative shrink-0">
              <ProductImage src={i.product.images[0]} alt="" className="size-16 rounded-2xl" />
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-cream">
                {i.quantity}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{i.product.name}</p>
              <p className="text-xs text-muted">{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(' · ') || `${formatPrice(i.product.price)} each`}</p>
            </div>
            <p className="text-sm font-semibold tabular-nums">{formatPrice(i.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Subtotal · {cart.count} item{cart.count > 1 ? 's' : ''}</dt><dd className="tabular-nums">{formatPrice(cart.subtotal)}</dd></div>
        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd>{cart.shipping === 0 ? <span className="font-semibold text-emerald-700">Free</span> : formatPrice(cart.shipping)}</dd>
        </div>
        <div className="flex justify-between"><dt className="text-muted">GST (18%)</dt><dd className="tabular-nums">{formatPrice(cart.tax)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-2xl font-extrabold tabular-nums">{formatPrice(cart.total)}</dd>
        </div>
      </dl>
      {cart.shipping > 0 && (
        <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-xs">
          Add {formatPrice(FREE_SHIPPING_ABOVE - cart.subtotal)} more for free shipping. <Link to="/shop" className="font-semibold underline">Keep shopping</Link>
        </p>
      )}
    </>
  );

  return (
    <div className="container-x">
      {/* Mobile: collapsible summary at the top so the total is never hidden */}
      <div className="card mb-4 lg:hidden">
        <button
          className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-sm font-semibold"
          onClick={() => setSummaryOpen((o) => !o)}
          aria-expanded={summaryOpen}
        >
          <span className="flex items-center gap-1.5">
            {summaryOpen ? 'Hide' : 'Show'} order summary <ChevronDown className={`size-4 transition ${summaryOpen ? 'rotate-180' : ''}`} />
          </span>
          <span className="font-display text-lg font-extrabold">{formatPrice(cart.total)}</span>
        </button>
        {summaryOpen && <div className="border-t border-line px-5 py-5">{summary}</div>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_400px] lg:gap-10">
        <div className="card divide-y divide-line">
          {/* Contact */}
          <section className="flex flex-wrap items-center justify-between gap-2 p-5 sm:p-6">
            <div>
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">Contact</h2>
              <p className="mt-1 text-sm"><span className="font-medium">{user.name}</span> · {user.email}</p>
            </div>
            <span className="text-xs text-muted">Order updates go here</span>
          </section>

          {/* Address */}
          <section className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Delivery address</h2>
              {!adding && addresses.length > 0 && (
                <button className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-accent hover:underline" onClick={() => setAdding(true)}>
                  <Plus className="size-4" /> Add new
                </button>
              )}
            </div>

            {adding ? (
              <div className="rounded-2xl bg-cream p-4 sm:p-5">
                <AddressForm
                  initial={{ isDefault: addresses.length === 0 }}
                  onSaved={(a) => { setAdding(false); setAddressId(a._id); reload(); }}
                  onCancel={addresses.length ? () => setAdding(false) : undefined}
                />
              </div>
            ) : (
              <div className="space-y-2.5" role="radiogroup" aria-label="Delivery address">
                {addresses.map((a) => (
                  <OptionRow key={a._id} name="address" checked={addressId === a._id} onChange={() => setAddressId(a._id)}>
                    <p className="text-sm font-semibold">
                      {a.fullName}
                      <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-muted">{a.label}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{a.line1}{a.line2 && `, ${a.line2}`}, {a.city}, {a.state} {a.postalCode}</p>
                    <p className="text-sm text-muted">{a.phone}</p>
                  </OptionRow>
                ))}
              </div>
            )}
          </section>

          {/* Delivery */}
          <section className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold">Delivery</h2>
            <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-cream p-4">
              <Truck className="size-5 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold">Standard delivery</p>
                <p className="text-sm text-muted">Arrives {formatDate(etaFrom, { weekday: 'short', day: 'numeric', month: 'short' })} – {formatDate(etaTo, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
              </div>
              <span className="text-sm font-semibold">{cart.shipping === 0 ? 'Free' : formatPrice(cart.shipping)}</span>
            </div>
          </section>

          {/* Payment */}
          <section className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold">Payment</h2>
            <div className="space-y-2.5" role="radiogroup" aria-label="Payment method">
              {PAYMENT_METHODS.map(({ value, icon: Icon, title, tag, desc }) => (
                <OptionRow key={value} name="method" checked={method === value} onChange={() => setMethod(value)} trailing={<Icon className="size-5 text-muted" />}>
                  <p className="text-sm font-semibold">
                    {title}
                    {tag && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">{tag}</span>}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{desc}</p>
                </OptionRow>
              ))}
            </div>
          </section>

          {/* Desktop CTA lives in the summary; this one is for tablets where the summary is collapsed */}
          <section className="hidden p-5 sm:block sm:p-6 lg:hidden">
            <button className="btn-accent w-full py-3.5 text-base" onClick={placeOrder} disabled={!canPlace}>
              {placing && <Spinner className="size-4" />} {ctaLabel} · {formatPrice(cart.total)}
            </button>
          </section>
        </div>

        {/* Desktop summary */}
        <aside className="card hidden p-6 lg:sticky lg:top-6 lg:block">
          <h2 className="mb-5 text-lg font-bold">Order summary</h2>
          {summary}
          <button className="btn-accent mt-6 w-full py-3.5 text-base" onClick={placeOrder} disabled={!canPlace}>
            {placing && <Spinner className="size-4" />} {ctaLabel}
          </button>
          <TrustRow />
        </aside>
      </div>

      <div className="mt-6 lg:hidden"><TrustRow /></div>

      {/* Phone: sticky bottom bar keeps total + CTA in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 p-3 backdrop-blur sm:hidden">
        <button className="btn-accent w-full py-3.5 text-base" onClick={placeOrder} disabled={!canPlace}>
          {placing && <Spinner className="size-4" />} {ctaLabel} · {formatPrice(cart.total)}
        </button>
      </div>
    </div>
  );
}

/** Selectable row with a visible radio dot (selection isn't shown by border alone). */
function OptionRow({ name, checked, onChange, trailing, children }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${checked ? 'border-ink bg-cream' : 'border-line hover:border-ink/40'}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${checked ? 'border-ink' : 'border-line'}`} aria-hidden>
        {checked && <span className="size-2.5 rounded-full bg-ink" />}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      {trailing}
    </label>
  );
}

function TrustRow() {
  return (
    <ul className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] text-muted">
      <li className="flex flex-col items-center gap-1"><ShieldCheck className="size-4" /> Secure checkout</li>
      <li className="flex flex-col items-center gap-1"><RotateCcw className="size-4" /> Cancel before shipping</li>
      <li className="flex flex-col items-center gap-1"><Truck className="size-4" /> Free over ₹999</li>
    </ul>
  );
}
