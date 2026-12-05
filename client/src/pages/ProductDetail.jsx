import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronRight, Heart, Minus, Plus, RotateCcw, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import api, { errMsg } from '../services/api';
import ProductCard from '../components/ProductCard';
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, ProductImage, Spinner, Stars } from '../components/ui';
import { discountPct, formatDate, formatPrice } from '../utils/format';
import NotFound from './NotFound';

export default function ProductDetail() {
  const { slug } = useParams();
  const { data, loading, error, status, reload } = useApi(`/products/${slug}`);

  if (loading) return <PageLoader />;
  if (status === 404) return <NotFound message="This product doesn’t exist or is no longer available." />;
  if (error) return <div className="container-x py-16"><ErrorState message={error} onRetry={reload} /></div>;
  return <ProductView key={data.product._id} product={data.product} related={data.related} />;
}

function ProductView({ product, related }) {
  const { user } = useAuth();
  const { addToCart, wishIds, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [active, setActive] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState(product.colors[0] || '');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [sizeError, setSizeError] = useState('');

  const off = discountPct(product.price, product.comparePrice);
  const soldOut = product.stock === 0;
  const isCustomer = user?.role === 'customer';

  const requireLogin = () => {
    navigate('/login', { state: { from: location.pathname } });
    toast('Please sign in to continue', { icon: '🔒' });
  };

  const onAdd = async (buyNow = false) => {
    if (!user) return requireLogin();
    if (product.sizes.length && !size) return setSizeError('Please select a size');
    setAdding(true);
    const ok = await addToCart({ productId: product._id, quantity: qty, size, color });
    setAdding(false);
    if (ok && buyNow) navigate('/checkout');
  };

  return (
    <div className="container-x py-8">
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link to={`/shop?category=${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {product.images.length > 1 && (
            <div className="flex gap-3 sm:flex-col">
              {product.images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setActive(i)}
                  className={`size-20 cursor-pointer overflow-hidden rounded-2xl border-2 ${i === active ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  aria-label={`Show image ${i + 1}`}
                >
                  <ProductImage src={src} alt="" className="size-full" />
                </button>
              ))}
            </div>
          )}
          <div className="relative flex-1 overflow-hidden rounded-[2rem] bg-sand">
            <ProductImage src={product.images[active]} alt={product.name} className="aspect-square w-full" />
            {off > 0 && !soldOut && <span className="absolute left-5 top-5 rounded-full bg-accent px-3 py-1 text-sm font-bold text-white">-{off}%</span>}
          </div>
        </div>

        {/* Info */}
        <div>
          <p className="text-sm font-medium text-muted">{product.brand}</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-tight sm:text-5xl">{product.name}</h1>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <Stars value={product.rating} />
            <a href="#reviews" className="text-muted hover:text-ink">
              {product.numReviews ? `${product.rating.toFixed(1)} · ${product.numReviews} review${product.numReviews > 1 ? 's' : ''}` : 'No reviews yet'}
            </a>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-display text-4xl font-extrabold">{formatPrice(product.price)}</span>
            {off > 0 && (
              <>
                <span className="text-lg text-muted line-through">{formatPrice(product.comparePrice)}</span>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-semibold text-accent">Save {off}%</span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">Inclusive of all taxes calculated at checkout</p>

          <p className={`mt-4 text-sm font-semibold ${soldOut ? 'text-red-600' : product.stock <= 5 ? 'text-accent' : 'text-emerald-700'}`}>
            {soldOut ? 'Out of stock' : product.stock <= 5 ? `Hurry — only ${product.stock} left` : 'In stock'}
          </p>

          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-medium">Colour: <span className="text-muted">{color}</span></p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button key={c} onClick={() => setColor(c)} className={`chip px-4 py-2 text-sm ${color === c ? 'chip-active' : ''}`}>{c}</button>
                ))}
              </div>
            </div>
          )}

          {product.sizes.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-medium">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => { setSize(s); setSizeError(''); }}
                    className={`grid h-11 min-w-11 cursor-pointer place-items-center rounded-xl border px-3 text-sm font-semibold transition ${
                      size === s ? 'border-ink bg-ink text-cream' : 'border-line bg-white hover:border-ink'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {sizeError && <p className="field-error">{sizeError}</p>}
            </div>
          )}

          {user?.role === 'admin' ? (
            <div className="mt-8 rounded-2xl bg-sand p-4 text-sm">
              You’re signed in as admin. <Link to={`/admin/products/${product._id}/edit`} className="font-semibold underline">Edit this product</Link>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-line bg-white">
                <button className="grid size-11 cursor-pointer place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || soldOut} aria-label="Decrease quantity"><Minus className="size-4" /></button>
                <span className="w-8 text-center font-semibold" aria-live="polite">{qty}</span>
                <button className="grid size-11 cursor-pointer place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(product.stock, 20, q + 1))} disabled={qty >= Math.min(product.stock, 20) || soldOut} aria-label="Increase quantity"><Plus className="size-4" /></button>
              </div>
              <button className="btn-primary flex-1 py-3.5" onClick={() => onAdd(false)} disabled={soldOut || adding}>
                {adding ? <Spinner className="size-4" /> : <ShoppingBag className="size-4" />} {soldOut ? 'Sold out' : 'Add to cart'}
              </button>
              <button
                className="btn-outline size-12 shrink-0 p-0"
                onClick={() => (user ? isCustomer && toggleWishlist(product._id) : requireLogin())}
                aria-label="Toggle wishlist"
              >
                <Heart className={`size-5 ${wishIds.has(product._id) ? 'fill-accent text-accent' : ''}`} />
              </button>
              {!soldOut && (
                <button className="btn-accent w-full py-3.5" onClick={() => onAdd(true)} disabled={adding}>Buy now</button>
              )}
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm"><Truck className="size-5 shrink-0" /> Free delivery over ₹999</div>
            <div className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm"><RotateCcw className="size-5 shrink-0" /> Cancel anytime before shipping</div>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h2 className="mb-2 font-sans text-sm font-semibold uppercase tracking-wider text-muted">Description</h2>
            <p className="leading-relaxed text-ink/80">{product.description}</p>
          </div>
        </div>
      </div>

      <Reviews product={product} />

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 text-3xl font-extrabold">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Reviews({ product }) {
  const { user } = useAuth();
  const { data, loading, reload } = useApi(`/products/${product._id}/reviews`);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const mine = data?.reviews.find((r) => r.user?._id === user?._id);
  useEffect(() => {
    if (mine) { setRating(mine.rating); setComment(mine.comment); }
  }, [mine]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error('Please choose a star rating');
    setSaving(true);
    try {
      await api.post(`/products/${product._id}/reviews`, { rating, comment });
      toast.success(mine ? 'Review updated' : 'Thanks for your review!');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/products/${product._id}/reviews/${toDelete}`);
      toast.success('Review deleted');
      setToDelete(null);
      setRating(0); setComment('');
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <section id="reviews" className="mt-20 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <h2 className="text-3xl font-extrabold">Reviews</h2>
        <div className="mt-4 flex items-center gap-3">
          <span className="font-display text-5xl font-extrabold">{product.rating ? product.rating.toFixed(1) : '–'}</span>
          <div>
            <Stars value={product.rating} size="size-4" />
            <p className="text-sm text-muted">{product.numReviews} review{product.numReviews === 1 ? '' : 's'}</p>
          </div>
        </div>

        {user?.role === 'customer' && (
          <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
            <p className="font-semibold">{mine ? 'Update your review' : 'Write a review'}</p>
            <Stars value={rating} size="size-6" onChange={setRating} />
            <textarea className="input min-h-24" maxLength={1000} placeholder="What did you think? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Review comment" />
            <button className="btn-primary w-full" disabled={saving}>{saving && <Spinner className="size-4" />} Submit review</button>
            <p className="text-xs text-muted">Only customers who have received this product can review it.</p>
          </form>
        )}
      </div>

      <div className="space-y-4">
        {loading ? (
          <Spinner />
        ) : data?.reviews.length ? (
          data.reviews.map((r) => (
            <article key={r._id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-full bg-sand font-bold">{r.user?.name?.[0] || '?'}</div>
                  <div>
                    <p className="text-sm font-semibold">{r.user?.name || 'Deleted user'}</p>
                    <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Stars value={r.rating} />
                  {(r.user?._id === user?._id || user?.role === 'admin') && (
                    <button onClick={() => setToDelete(r._id)} className="cursor-pointer rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-red-600" aria-label="Delete review">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </div>
              {r.comment && <p className="mt-3 text-sm leading-relaxed text-ink/80">{r.comment}</p>}
            </article>
          ))
        ) : (
          <EmptyState title="No reviews yet" message="Be the first to share your thoughts after your order arrives." />
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete review?"
        message="This review will be permanently removed."
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
