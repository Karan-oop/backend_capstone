import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CreditCard, Star } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import OrderTimeline from '../../components/OrderTimeline';
import OrderSummary from '../../components/OrderSummary';
import { Badge, ConfirmDialog, ErrorState, PageLoader, ProductImage } from '../../components/ui';
import { formatDateTime, formatPrice } from '../../utils/format';
import NotFound from '../NotFound';

export default function OrderDetail() {
  const { id } = useParams();
  const { data, loading, error, status, reload, setData } = useApi(`/orders/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader />;
  if (status === 404) return <NotFound message="We couldn’t find that order." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const o = data.order;
  const canCancel = ['Placed', 'Confirmed'].includes(o.orderStatus);
  const needsPayment = o.paymentMethod === 'mock_card' && o.paymentStatus !== 'Paid' && o.orderStatus !== 'Cancelled';

  const cancel = async () => {
    setBusy(true);
    try {
      const { data: res } = await api.patch(`/orders/${o._id}/cancel`);
      setData({ order: res.order });
      toast.success('Order cancelled');
      setConfirm(false);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="size-4" /> All orders</Link>

      <div className="card p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{o.orderNumber}</h2>
            <p className="text-sm text-muted">Placed {formatDateTime(o.createdAt)}</p>
          </div>
          <div className="flex gap-2"><Badge>{o.orderStatus}</Badge><Badge tone={o.paymentStatus}>{o.paymentStatus}</Badge></div>
        </div>
        <OrderTimeline order={o} />
        {(needsPayment || canCancel) && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-6">
            {needsPayment && <Link to={`/payment/${o._id}`} className="btn-accent"><CreditCard className="size-4" /> Complete payment</Link>}
            {canCancel && <button className="btn-outline text-red-600" onClick={() => setConfirm(true)}>Cancel order</button>}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card p-6">
          <h3 className="mb-4 text-lg font-bold">Items</h3>
          <ul className="divide-y divide-line">
            {o.items.map((i, k) => (
              <li key={k} className="flex items-center gap-4 py-3">
                <ProductImage src={i.image} alt="" className="size-16 rounded-xl" />
                <div className="min-w-0 flex-1">
                  {i.slug ? <Link to={`/product/${i.slug}`} className="font-medium hover:underline">{i.name}</Link> : <p className="font-medium">{i.name}</p>}
                  <p className="text-sm text-muted">{formatPrice(i.price)} × {i.quantity}{i.size && ` · ${i.size}`}{i.color && ` · ${i.color}`}</p>
                  {o.orderStatus === 'Delivered' && i.slug && (
                    <Link to={`/product/${i.slug}#reviews`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent"><Star className="size-3" /> Write a review</Link>
                  )}
                </div>
                <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-cream p-4 text-sm">
            <p className="mb-1 font-semibold">Delivering to</p>
            <p>{o.shippingAddress.fullName} · {o.shippingAddress.phone}</p>
            <p className="text-muted">{o.shippingAddress.line1}{o.shippingAddress.line2 && `, ${o.shippingAddress.line2}`}, {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.postalCode}</p>
          </div>
        </div>
        <div className="lg:self-start">
          <OrderSummary subtotal={o.subtotal} shipping={o.shipping} tax={o.tax} total={o.total}>
            <p className="text-sm text-muted">Payment: {o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Card (test mode)'}{o.paymentRef && ` · ${o.paymentRef}`}</p>
          </OrderSummary>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Cancel this order?"
        message={`Order ${o.orderNumber} will be cancelled${o.paymentStatus === 'Paid' ? ' and your payment refunded' : ''}. This can’t be undone.`}
        confirmLabel="Cancel order"
        busy={busy}
        onConfirm={cancel}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
