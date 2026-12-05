import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Badge, ErrorState, PageLoader, ProductImage } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';

export default function Dashboard() {
  const { data, loading, error, reload } = useApi('/admin/stats');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data.stats;
  const pending = (s.statusCounts.Placed || 0) + (s.statusCounts.Confirmed || 0);

  return (
    <>
      <AdminHeader title="Dashboard" subtitle="Store performance at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={IndianRupee} label="Revenue (paid)" value={formatPrice(s.revenue)} />
        <Stat icon={ShoppingCart} label="Total orders" value={s.orders} sub={`${pending} need action`} to="/admin/orders?status=Placed" />
        <Stat icon={Users} label="Customers" value={s.customers} to="/admin/users" />
        <Stat icon={Package} label="Products" value={s.products} sub={`${s.lowStock.length} low on stock`} to="/admin/products" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <RevenueChart series={s.series} />
        <div className="card p-6">
          <h2 className="text-lg font-bold">Orders by status</h2>
          <ul className="mt-4 space-y-3">
            {['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((st) => {
              const n = s.statusCounts[st] || 0;
              return (
                <li key={st}>
                  <Link to={`/admin/orders?status=${st}`} className="flex items-center gap-3 text-sm hover:underline">
                    <span className="w-24"><Badge>{st}</Badge></span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
                      <span className="block h-full rounded-full bg-ink" style={{ width: `${s.orders ? (n / s.orders) * 100 : 0}%` }} />
                    </span>
                    <span className="w-8 text-right font-semibold tabular-nums">{n}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-6 pb-2">
            <h2 className="text-lg font-bold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-medium text-muted hover:text-ink">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {s.recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-cream">
                    <td><Link to={`/admin/orders/${o._id}`} className="font-semibold hover:underline">{o.orderNumber}</Link></td>
                    <td>{o.user?.name || '—'}</td>
                    <td className="text-muted">{formatDate(o.createdAt)}</td>
                    <td><Badge>{o.orderStatus}</Badge></td>
                    <td className="text-right font-semibold">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><AlertTriangle className="size-4 text-accent" /> Low stock</h2>
            {s.lowStock.length === 0 ? (
              <p className="mt-3 text-sm text-muted">All products are well stocked.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {s.lowStock.map((p) => (
                  <li key={p._id} className="flex items-center gap-3 py-2.5">
                    <ProductImage src={p.images?.[0]} alt="" className="size-10 rounded-lg" />
                    <Link to={`/admin/products/${p._id}/edit`} className="flex-1 truncate text-sm hover:underline">{p.name}</Link>
                    <span className={`text-sm font-bold ${p.stock === 0 ? 'text-red-600' : 'text-accent'}`}>{p.stock === 0 ? 'Out' : `${p.stock} left`}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card p-6">
            <h2 className="text-lg font-bold">Top sellers</h2>
            <ol className="mt-3 space-y-2.5">
              {s.topProducts.map((p, i) => (
                <li key={p._id} className="flex items-center gap-3 text-sm">
                  <span className="w-4 font-bold text-muted">{i + 1}</span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="font-semibold tabular-nums">{p.sold} sold</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, sub, to }) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <span className="grid size-9 place-items-center rounded-xl bg-cream"><Icon className="size-4" /></span>
      </div>
      <p className="mt-3 font-display text-3xl font-extrabold tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </>
  );
  return to ? <Link to={to} className="card block p-5 transition hover:border-ink">{body}</Link> : <div className="card p-5">{body}</div>;
}

/** Single-series bar chart: revenue per day over the last 14 days. Hover a bar for exact values; a table view is available. */
function RevenueChart({ series }) {
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(...series.map((d) => d.revenue), 1);
  const nice = niceCeil(max);
  const ticks = [0, nice / 2, nice];
  const total = series.reduce((a, d) => a + d.revenue, 0);

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Daily order value · last 14 days</h2>
          <p className="text-sm text-muted">{formatPrice(total)} across {series.reduce((a, d) => a + d.orders, 0)} orders (excl. cancelled)</p>
        </div>
        <button className="btn-ghost btn-sm" onClick={() => setAsTable((t) => !t)}>{asTable ? 'Show chart' : 'Show table'}</button>
      </div>

      {asTable ? (
        <div className="mt-4 max-h-72 overflow-y-auto">
          <table className="table-base">
            <thead><tr><th>Date</th><th className="text-right">Orders</th><th className="text-right">Value</th></tr></thead>
            <tbody>
              {series.map((d) => (
                <tr key={d.date}><td>{formatDate(d.date)}</td><td className="text-right tabular-nums">{d.orders}</td><td className="text-right tabular-nums">{formatPrice(d.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 flex gap-3">
          {/* y axis */}
          <div className="relative h-56 w-12 shrink-0 text-right text-[11px] text-muted">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ bottom: `${(t / nice) * 100}%`, transform: 'translateY(50%)' }}>
                {t >= 1000 ? `₹${t / 1000}k` : `₹${t}`}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-56">
              {ticks.map((t) => (
                <div key={t} className="absolute inset-x-0 border-t border-line/70" style={{ bottom: `${(t / nice) * 100}%` }} aria-hidden />
              ))}
              <div className="absolute inset-0 flex items-end gap-0.5" role="img" aria-label="Bar chart of daily order value">
                {series.map((d, i) => (
                  <div
                    key={d.date}
                    className="group relative flex h-full flex-1 cursor-default items-end justify-center"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  >
                    <div
                      className={`w-full max-w-7 rounded-t-[4px] transition-colors ${hover === i ? 'bg-accent-dark' : 'bg-accent'}`}
                      style={{ height: d.revenue ? `max(${(d.revenue / nice) * 100}%, 3px)` : 0 }}
                    />
                    {hover === i && (
                      <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-xs text-cream shadow-lg"
                        style={{ bottom: `${(d.revenue / nice) * 100}%` }}>
                        <p className="font-semibold">{formatDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                        <p className="tabular-nums">{formatPrice(d.revenue)} · {d.orders} order{d.orders === 1 ? '' : 's'}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex gap-0.5 text-[11px] text-muted">
              {series.map((d, i) => (
                <span key={d.date} className="flex-1 text-center">{i % 2 === 0 ? formatDate(d.date, { day: 'numeric', month: 'short' }) : ''}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function niceCeil(n) {
  const pow = 10 ** Math.floor(Math.log10(n));
  const m = n / pow;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow;
}
