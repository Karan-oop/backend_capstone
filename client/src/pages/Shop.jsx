import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal, X } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard';
import { EmptyState, ErrorState, Pagination } from '../components/ui';

const SORTS = [
  ['newest', 'Newest'],
  ['popular', 'Bestselling'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Top rated'],
];

const PRICE_PRESETS = [
  ['', '1000', 'Under ₹1,000'],
  ['1000', '3000', '₹1,000 – ₹3,000'],
  ['3000', '6000', '₹3,000 – ₹6,000'],
  ['6000', '', 'Above ₹6,000'],
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const cats = useApi('/categories');

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const inStock = params.get('inStock') === 'true';
  const page = Number(params.get('page')) || 1;

  const query = new URLSearchParams({ sort, page: String(page), limit: '12' });
  if (q) query.set('q', q);
  if (category) query.set('category', category);
  if (minPrice) query.set('minPrice', minPrice);
  if (maxPrice) query.set('maxPrice', maxPrice);
  if (inStock) query.set('inStock', 'true');
  const { data, loading, error, reload } = useApi(`/products?${query}`);

  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });
  useEffect(() => { setPriceDraft({ min: minPrice, max: maxPrice }); }, [minPrice, maxPrice]);

  /** Update URL params; any filter change resets to page 1. */
  const update = (changes, keepPage = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k); }
    if (!keepPage) next.delete('page');
    setParams(next);
  };

  const activeCat = cats.data?.categories.find((c) => c.slug === category);
  const hasFilters = q || category || minPrice || maxPrice || inStock;
  const title = q ? `Results for “${q}”` : activeCat ? activeCat.name : 'All products';

  const filters = (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-muted">Category</h3>
        <div className="flex flex-wrap gap-2">
          <button className={`chip ${!category ? 'chip-active' : ''}`} onClick={() => update({ category: '' })}>All</button>
          {cats.data?.categories.map((c) => (
            <button key={c._id} className={`chip ${category === c.slug ? 'chip-active' : ''}`} onClick={() => update({ category: c.slug })}>
              {c.name} <span className="opacity-60">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wider text-muted">Price</h3>
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map(([min, max, label]) => (
            <button
              key={label}
              className={`chip ${minPrice === min && maxPrice === max ? 'chip-active' : ''}`}
              onClick={() => update({ minPrice: min, maxPrice: max })}
            >
              {label}
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update({ minPrice: priceDraft.min, maxPrice: priceDraft.max });
          }}
        >
          <input type="number" min="0" placeholder="Min" aria-label="Minimum price" className="input py-2" value={priceDraft.min} onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))} />
          <span className="text-muted">–</span>
          <input type="number" min="0" placeholder="Max" aria-label="Maximum price" className="input py-2" value={priceDraft.max} onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))} />
          <button className="btn-primary btn-sm py-2.5">Go</button>
        </form>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="text-sm font-medium">In stock only</span>
        <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={inStock} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} />
      </label>

      {hasFilters && (
        <button className="btn-outline w-full" onClick={() => setParams(new URLSearchParams({ sort }))}>Clear all filters</button>
      )}
    </div>
  );

  return (
    <div className="container-x py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Shop</p>
          <h1 className="text-4xl font-extrabold uppercase sm:text-6xl">{title}</h1>
          {activeCat?.description && <p className="mt-2 text-muted">{activeCat.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-outline lg:hidden" onClick={() => setShowFilters(true)}>
            <SlidersHorizontal className="size-4" /> Filters
          </button>
          <label className="sr-only" htmlFor="sort">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => update({ sort: e.target.value })} className="input w-auto cursor-pointer rounded-full pr-8">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-32">{filters}</div>
        </aside>

        {showFilters && (
          <div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" onClick={() => setShowFilters(false)}>
            <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto bg-cream p-6" onClick={(e) => e.stopPropagation()}>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold">Filters</h2>
                <button onClick={() => setShowFilters(false)} aria-label="Close filters"><X className="size-5" /></button>
              </div>
              {filters}
            </div>
          </div>
        )}

        <section>
          {!loading && data && (
            <p className="mb-5 text-sm text-muted">
              Showing {data.products.length} of {data.total} product{data.total === 1 ? '' : 's'}
            </p>
          )}
          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              message="Try a different search term or remove some filters."
              action={<button className="btn-primary" onClick={() => setParams(new URLSearchParams())}>Reset filters</button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
                {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              <Pagination
                page={data.page}
                pages={data.pages}
                onChange={(p) => {
                  update({ page: String(p) }, true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
