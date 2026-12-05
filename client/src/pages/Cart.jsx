import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import OrderSummary from '../components/OrderSummary';
import { ConfirmDialog, EmptyState, PageLoader, ProductImage } from '../components/ui';
import { formatPrice } from '../utils/format';

export default function Cart() {
  const { cart, cartLoading, updateQty, removeItem } = useShop();
  const navigate = useNavigate();
  const [toRemove, setToRemove] = useState(null);
  const [busyId, setBusyId] = useState(null);

  if (cartLoading && !cart.items.length) return <PageLoader />;

  const blocked = cart.items.some((i) => !i.inStock);

  const changeQty = async (id, q) => {
    setBusyId(id);
    await updateQty(id, q);
    setBusyId(null);
  };

  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-4xl font-extrabold uppercase sm:text-6xl">Your cart</h1>

      {cart.items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          message="Looks like you haven’t added anything yet."
          action={<Link to="/shop" className="btn-primary">Start shopping</Link>}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-4">
            {cart.items.map((item) => {
              const p = item.product;
              const max = Math.min(p.stock, 20);
              return (
                <li key={item._id} className={`card flex gap-4 p-4 transition ${busyId === item._id ? 'opacity-60' : ''}`}>
                  <Link to={`/product/${p.slug}`} className="shrink-0">
                    <ProductImage src={p.images[0]} alt={p.name} className="size-24 rounded-2xl sm:size-28" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link to={`/product/${p.slug}`} className="font-semibold hover:underline">{p.name}</Link>
                        <p className="mt-0.5 text-sm text-muted">
                          {[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold">{formatPrice(item.lineTotal)}</p>
                    </div>
                    {!item.inStock && (
                      <p className="mt-1 text-sm font-medium text-red-600">
                        {p.stock === 0 ? 'Out of stock — please remove it' : `Only ${p.stock} left — reduce quantity`}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-line">
                        <button className="grid size-9 cursor-pointer place-items-center disabled:opacity-40" disabled={item.quantity <= 1 || busyId} onClick={() => changeQty(item._id, item.quantity - 1)} aria-label="Decrease quantity">
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button className="grid size-9 cursor-pointer place-items-center disabled:opacity-40" disabled={item.quantity >= max || busyId} onClick={() => changeQty(item._id, item.quantity + 1)} aria-label="Increase quantity">
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="hidden text-xs text-muted sm:block">{formatPrice(p.price)} each</span>
                      <button onClick={() => setToRemove(item)} className="btn-ghost btn-sm text-red-600 hover:bg-red-50">
                        <Trash2 className="size-4" /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="lg:sticky lg:top-32 lg:self-start">
            <OrderSummary {...cart} showFreeHint>
              <button className="btn-primary w-full py-3.5" disabled={blocked} onClick={() => navigate('/checkout')}>
                Checkout <ArrowRight className="size-4" />
              </button>
              {blocked && <p className="mt-2 text-center text-xs text-red-600">Fix stock issues above to continue.</p>}
              <Link to="/shop" className="mt-3 block text-center text-sm font-medium text-muted hover:text-ink">Continue shopping</Link>
            </OrderSummary>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toRemove}
        title="Remove item?"
        message={toRemove ? `Remove “${toRemove.product.name}” from your cart?` : ''}
        confirmLabel="Remove"
        onConfirm={async () => { await removeItem(toRemove._id); setToRemove(null); }}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}
