import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';
import { EmptyState } from '../components/ui';

export default function Wishlist() {
  const { wishlist } = useShop();

  return (
    <div className="container-x py-10">
      <h1 className="text-4xl font-extrabold uppercase sm:text-6xl">Wishlist</h1>
      <p className="mb-8 mt-2 text-muted">{wishlist.length} saved item{wishlist.length === 1 ? '' : 's'}</p>
      {wishlist.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          message="Tap the heart on any product to save it for later."
          action={<Link to="/shop" className="btn-primary">Discover products</Link>}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {wishlist.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
