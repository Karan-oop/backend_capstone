import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Badge, ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination, ProductImage } from '../../components/ui';
import { formatPrice } from '../../utils/format';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const q = params.get('q') || '';
  const status = params.get('status') || '';
  const category = params.get('category') || '';
  const lowStock = params.get('lowStock') === 'true';
  const [search, setSearch] = useState(q);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const qs = new URLSearchParams({ page: String(page) });
  if (q) qs.set('q', q);
  if (status) qs.set('status', status);
  if (category) qs.set('category', category);
  if (lowStock) qs.set('lowStock', 'true');
  const { data, loading, error, reload } = useApi(`/products/admin/all?${qs}`);
  const cats = useApi('/categories');

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k); }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/products/${toDelete._id}`);
      toast.success(`Deleted “${toDelete.name}”`);
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Products"
        subtitle={data ? `${data.total} product${data.total === 1 ? '' : 's'}` : ' '}
        action={<Link to="/admin/products/new" className="btn-primary"><Plus className="size-4" /> Add product</Link>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form onSubmit={(e) => { e.preventDefault(); update({ q: search.trim() }); }} className="relative min-w-60 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, brand…" className="input pl-10" aria-label="Search products" />
        </form>
        <select className="input w-auto" value={category} onChange={(e) => update({ category: e.target.value })} aria-label="Filter by category">
          <option value="">All categories</option>
          {cats.data?.categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="input w-auto" value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
        <button className={`chip py-2.5 ${lowStock ? 'chip-active' : ''}`} onClick={() => update({ lowStock: lowStock ? '' : 'true' })}>Low stock (≤5)</button>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.products.length === 0 ? (
        <EmptyState icon={Package} title="No products match" message="Try clearing filters, or add a new product." action={<Link to="/admin/products/new" className="btn-primary">Add product</Link>} />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base min-w-[720px]">
              <thead>
                <tr><th>Product</th><th>Category</th><th className="text-right">Price</th><th className="text-right">Stock</th><th>Status</th><th className="text-right">Actions</th></tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p._id} className="hover:bg-cream">
                    <td>
                      <div className="flex items-center gap-3">
                        <ProductImage src={p.images[0]} alt="" className="size-12 shrink-0 rounded-xl" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{p.name}</p>
                          <p className="text-xs text-muted">{p.brand}{p.featured && ' · ★ Featured'}</p>
                        </div>
                      </div>
                    </td>
                    <td>{p.category?.name}</td>
                    <td className="text-right tabular-nums">{formatPrice(p.price)}</td>
                    <td className={`text-right font-semibold tabular-nums ${p.stock === 0 ? 'text-red-600' : p.stock <= 5 ? 'text-accent' : ''}`}>{p.stock}</td>
                    <td><Badge>{p.status}</Badge></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p._id}/edit`} className="rounded-full p-2 hover:bg-sand" aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></Link>
                        <button onClick={() => setToDelete(p)} className="cursor-pointer rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${p.name}`}><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete product?"
        message={toDelete ? `“${toDelete.name}” will be permanently deleted and removed from all carts and wishlists. Past orders keep their copy. This can’t be undone.` : ''}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
