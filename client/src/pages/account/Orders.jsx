import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Package } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Badge, EmptyState, ErrorState, PageLoader, Pagination, ProductImage } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';

export default function Orders() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(`/orders/mine?page=${page}`);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.orders.length) {
    return (
      <EmptyState icon={Package} title="No orders yet" message="When you place an order it will show up here." action={<Link to="/shop" className="btn-primary">Shop now</Link>} />
    );
  }

  return (
    <div>
      <ul className="space-y-4">
        {data.orders.map((o) => (
          <li key={o._id}>
            <Link to={`/account/orders/${o._id}`} className="card flex flex-col gap-4 p-5 transition hover:border-ink sm:flex-row sm:items-center">
              <div className="flex -space-x-3">
                {o.items.slice(0, 3).map((i, k) => (
                  <ProductImage key={k} src={i.image} alt="" className="size-14 rounded-2xl border-2 border-white" />
                ))}
                {o.items.length > 3 && <span className="grid size-14 place-items-center rounded-2xl border-2 border-white bg-sand text-sm font-semibold">+{o.items.length - 3}</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.orderNumber}</p>
                <p className="text-sm text-muted">{formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{o.orderStatus}</Badge>
                {o.paymentStatus !== 'Paid' && o.orderStatus !== 'Cancelled' && <Badge tone={o.paymentStatus}>{o.paymentMethod === 'cod' ? 'COD' : `Payment ${o.paymentStatus.toLowerCase()}`}</Badge>}
              </div>
              <div className="flex items-center gap-2 sm:w-32 sm:justify-end">
                <span className="font-bold">{formatPrice(o.total)}</span>
                <ChevronRight className="size-4 text-muted" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </div>
  );
}
