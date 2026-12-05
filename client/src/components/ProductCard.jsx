import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { ProductImage } from './ui';
import { discountPct, formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { wishIds, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const off = discountPct(product.price, product.comparePrice);
  const saved = wishIds.has(product._id);
  const soldOut = product.stock === 0;

  const onHeart = (e) => {
    e.preventDefault();
    if (!user) return navigate('/login', { state: { from: `/product/${product.slug}` } });
    if (user.role !== 'customer') return;
    toggleWishlist(product._id);
  };

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-sand">
        <ProductImage
          src={product.images?.[0]}
          alt={product.name}
          className={`size-full transition duration-500 group-hover:scale-105 ${soldOut ? 'opacity-60 grayscale' : ''}`}
        />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {soldOut ? (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-cream">Sold out</span>
          ) : off > 0 ? (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">-{off}%</span>
          ) : null}
          {!soldOut && product.stock <= 5 && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink">Only {product.stock} left</span>
          )}
        </div>
        {user?.role !== 'admin' && (
          <button
            onClick={onHeart}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="absolute right-3 top-3 grid size-9 cursor-pointer place-items-center rounded-full bg-white/90 shadow-sm transition hover:scale-110"
          >
            <Heart className={`size-4 ${saved ? 'fill-accent text-accent' : 'text-ink'}`} />
          </button>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-xs text-muted">{product.brand || product.category?.name}</p>
          <h3 className="truncate font-sans text-sm font-semibold">{product.name}</h3>
          {product.numReviews > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Star className="size-3 fill-accent text-accent" /> {product.rating.toFixed(1)} ({product.numReviews})
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold">{formatPrice(product.price)}</p>
          {off > 0 && <p className="text-xs text-muted line-through">{formatPrice(product.comparePrice)}</p>}
        </div>
      </div>
    </Link>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-3xl bg-sand" />
          <div className="mt-3 h-3 w-1/3 rounded bg-sand" />
          <div className="mt-2 h-4 w-2/3 rounded bg-sand" />
        </div>
      ))}
    </div>
  );
}
