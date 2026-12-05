import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Badge, EmptyState, ErrorState, PageLoader, Pagination } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';

const TABS = ['', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const q = params.get('q') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(q);

  const qs = new URLSearchParams({ page: String(page) });
  if (status) qs.set('status', status);
  if (q) qs.set('q', q);
  const { data, loading, error, reload } = useApi(`/orders?${qs}`);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k); }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  return (
    <>
      <AdminHeader title="Orders" subtitle={data ? `${data.total} order${data.total === 1 ? '' : 's'}` : ' '} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t || 'all'} className={`chip shrink-0 py-2 ${status === t ? 'chip-active' : ''}`} onClick={() => update({ status: t })}>{t || 'All'}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); update({ q: search.trim() }); }} className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number…" className="input pl-10" aria-label="Search orders" />
        </form>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.orders.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No orders found" message="Nothing matches this filter." />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base min-w-[760px]">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id} className="hover:bg-cream">
                    <td><Link to={`/admin/orders/${o._id}`} className="font-semibold hover:underline">{o.orderNumber}</Link></td>
                    <td><p>{o.user?.name || 'Deleted user'}</p><p className="text-xs text-muted">{o.user?.email}</p></td>
                    <td className="text-muted">{formatDate(o.createdAt)}</td>
                    <td className="tabular-nums">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td><Badge tone={o.paymentStatus}>{o.paymentMethod === 'cod' ? `COD · ${o.paymentStatus}` : o.paymentStatus}</Badge></td>
                    <td><Badge>{o.orderStatus}</Badge></td>
                    <td className="text-right font-semibold tabular-nums">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </>
  );
}
