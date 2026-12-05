import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, FlaskConical, ShieldCheck, XCircle } from 'lucide-react';
import api, { errMsg } from '../services/api';
import { useApi } from '../hooks/useApi';
import { ErrorState, PageLoader, Spinner } from '../components/ui';
import { formatPrice } from '../utils/format';

/**
 * MOCK payment page. Clearly labelled as a test: there are no card fields and
 * nothing sensitive is collected. The user chooses the simulated outcome.
 */
export default function Payment() {
  const { id } = useParams();
  const { data, loading, error, reload, setData } = useApi(`/orders/${id}`);
  const navigate = useNavigate();
  const [busy, setBusy] = useState('');

  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-16"><ErrorState message={error} onRetry={reload} /></div>;

  const order = data.order;
  if (order.paymentStatus === 'Paid' || order.paymentMethod !== 'mock_card') return <Navigate to={`/order-success/${order._id}`} replace />;
  if (order.orderStatus === 'Cancelled') return <Navigate to={`/account/orders/${order._id}`} replace />;

  const pay = async (outcome) => {
    setBusy(outcome);
    try {
      const { data: res } = await api.post(`/orders/${order._id}/pay`, { outcome });
      if (outcome === 'success') {
        toast.success('Payment successful');
        navigate(`/order-success/${order._id}`, { replace: true });
      } else {
        setData({ order: res.order });
        toast.error('Payment failed (simulated). You can try again.');
      }
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="container-x flex justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <FlaskConical className="size-4 shrink-0" />
          <span><strong>Test mode.</strong> This is a simulated payment for the demo. No real money moves and no card details are collected.</span>
        </div>

        <div className="card overflow-hidden">
          <div className="bg-ink p-6 text-cream">
            <p className="text-sm text-cream/60">Order {order.orderNumber}</p>
            <p className="mt-1 font-display text-4xl font-extrabold">{formatPrice(order.total)}</p>
            <p className="mt-1 text-sm text-cream/60">{order.items.length} item{order.items.length > 1 ? 's' : ''} · to {order.shippingAddress.city}</p>
          </div>

          <div className="space-y-4 p-6">
            {order.paymentStatus === 'Failed' && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                <XCircle className="size-4" /> Last attempt failed. Try again below.
              </div>
            )}
            <div className="flex items-center gap-3 rounded-2xl bg-cream p-4">
              <CreditCard className="size-6" />
              <div>
                <p className="font-semibold">Nestly Test Card</p>
                <p className="text-sm text-muted">Simulated card — choose an outcome</p>
              </div>
            </div>
            <button className="btn-accent w-full py-3.5 text-base" onClick={() => pay('success')} disabled={!!busy}>
              {busy === 'success' && <Spinner className="size-4" />} Simulate successful payment
            </button>
            <button className="btn-outline w-full" onClick={() => pay('failure')} disabled={!!busy}>
              {busy === 'failure' && <Spinner className="size-4" />} Simulate failed payment
            </button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" /> Your order is saved — you can pay later from My Orders.</p>
          </div>
        </div>
        <Link to={`/account/orders/${order._id}`} className="mt-4 block text-center text-sm font-medium text-muted hover:text-ink">View order details</Link>
      </div>
    </div>
  );
}
