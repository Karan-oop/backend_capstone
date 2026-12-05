import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import OrderTimeline from '../../components/OrderTimeline';
import OrderSummary from '../../components/OrderSummary';
import { Badge, ConfirmDialog, ErrorState, PageLoader, ProductImage, Spinner } from '../../components/ui';
import { formatDateTime, formatPrice } from '../../utils/format';

const NEXT = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload, setData } = useApi(`/orders/${id}`);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const o = data.order;
  const next = NEXT[o.orderStatus];
  const unpaidCard = o.paymentMethod === 'mock_card' && o.paymentStatus !== 'Paid';

  const setStatus = async (status) => {
    setBusy(status);
    try {
      const { data: res } = await api.patch(`/orders/${o._id}/status`, { status, note: note.trim() || undefined });
      setData({ order: res.order });
      setNote('');
      toast.success(`Order marked ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
      setConfirmCancel(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="size-4" /> Orders</Link>

      <div className="card p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold">{o.orderNumber}</h1>
            <p className="text-sm text-muted">Placed {formatDateTime(o.createdAt)} by {o.user?.name} ({o.user?.email})</p>
          </div>
          <div className="flex gap-2"><Badge>{o.orderStatus}</Badge><Badge tone={o.paymentStatus}>{o.paymentStatus}</Badge></div>
        </div>
        <OrderTimeline order={o} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-bold">Items</h2>
            <ul className="divide-y divide-line">
              {o.items.map((i, k) => (
                <li key={k} className="flex items-center gap-4 py-3">
                  <ProductImage src={i.image} alt="" className="size-14 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-sm text-muted">{formatPrice(i.price)} × {i.quantity}{i.size && ` · ${i.size}`}{i.color && ` · ${i.color}`}</p>
                  </div>
                  <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 text-sm">
            <h2 className="mb-2 text-lg font-bold">Shipping address</h2>
            <p>{o.shippingAddress.fullName} · {o.shippingAddress.phone}</p>
            <p className="text-muted">{o.shippingAddress.line1}{o.shippingAddress.line2 && `, ${o.shippingAddress.line2}`}</p>
            <p className="text-muted">{o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.postalCode}, {o.shippingAddress.country}</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-bold">Update status</h2>
            {next.length === 0 ? (
              <p className="mt-2 text-sm text-muted">This order is {o.orderStatus.toLowerCase()} — no further changes.</p>
            ) : (
              <>
                {unpaidCard && o.orderStatus === 'Placed' && (
                  <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Waiting for the customer’s payment. It can be confirmed once paid.</p>
                )}
                <textarea className="input mt-4 min-h-20" placeholder="Optional note (e.g. courier & tracking no.)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} aria-label="Status note" />
                <div className="mt-3 flex flex-wrap gap-2">
                  {next.filter((s) => s !== 'Cancelled').map((s) => (
                    <button key={s} className="btn-primary flex-1" disabled={!!busy || (s === 'Confirmed' && unpaidCard)} onClick={() => setStatus(s)}>
                      {busy === s && <Spinner className="size-4" />} Mark {s.toLowerCase()}
                    </button>
                  ))}
                  {next.includes('Cancelled') && (
                    <button className="btn-outline text-red-600" disabled={!!busy} onClick={() => setConfirmCancel(true)}>Cancel order</button>
                  )}
                </div>
              </>
            )}
          </div>
          <OrderSummary subtotal={o.subtotal} shipping={o.shipping} tax={o.tax} total={o.total}>
            <p className="text-sm text-muted">{o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Card (test mode)'}{o.paymentRef && ` · ${o.paymentRef}`}</p>
          </OrderSummary>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        message={`Stock will be returned to inventory${o.paymentStatus === 'Paid' ? ' and the payment marked refunded' : ''}. This can’t be undone.`}
        confirmLabel="Cancel order"
        busy={busy === 'Cancelled'}
        onConfirm={() => setStatus('Cancelled')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
