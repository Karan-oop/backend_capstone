import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { ErrorState, PageLoader, ProductImage } from '../components/ui';
import { formatDate, formatPrice } from '../utils/format';

export default function OrderSuccess() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(`/orders/${id}`);

  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-16"><ErrorState message={error} onRetry={reload} /></div>;
  const o = data.order;
  const eta = new Date(new Date(o.createdAt).getTime() + 5 * 86400000);

  return (
    <div className="container-x flex justify-center py-14">
      <div className="w-full max-w-xl text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-lime">
          <CheckCircle2 className="size-10" />
        </div>
        <h1 className="mt-6 text-4xl font-extrabold uppercase sm:text-5xl">Order confirmed!</h1>
        <p className="mt-2 text-muted">
          Thanks for shopping with Nestly. Your order <strong className="text-ink">{o.orderNumber}</strong> has been placed.
        </p>

        <div className="card mt-8 p-6 text-left">
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div><p className="text-muted">Payment</p><p className="font-semibold">{o.paymentMethod === 'cod' ? 'Cash on delivery' : `Paid · ${o.paymentRef}`}</p></div>
            <div><p className="text-muted">Total</p><p className="font-semibold">{formatPrice(o.total)}</p></div>
            <div><p className="text-muted">Estimated delivery</p><p className="font-semibold">{formatDate(eta, { day: 'numeric', month: 'short' })}</p></div>
          </div>
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {o.items.map((i, k) => (
              <li key={k} className="flex items-center gap-3 py-3">
                <ProductImage src={i.image} alt="" className="size-12 rounded-xl" />
                <span className="flex-1 truncate text-sm">{i.name} × {i.quantity}</span>
                <span className="text-sm font-semibold">{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={`/account/orders/${o._id}`} className="btn-primary">Track order</Link>
          <Link to="/shop" className="btn-outline">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
