import { Link } from 'react-router-dom';
import { Logo } from './Navbar';

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink text-cream">
      <div className="container-x grid gap-10 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo className="text-cream [&>span]:bg-cream [&>span]:text-ink" />
          <p className="mt-4 max-w-sm text-sm text-cream/60">
            Everyday essentials, thoughtfully made. A capstone full-stack demo store — payments are simulated and no real orders are shipped.
          </p>
        </div>
        <div>
          <h4 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider text-cream/50">Shop</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-accent">All products</Link></li>
            <li><Link to="/shop?category=footwear" className="hover:text-accent">Footwear</Link></li>
            <li><Link to="/shop?category=bags" className="hover:text-accent">Bags</Link></li>
            <li><Link to="/shop?category=beauty" className="hover:text-accent">Beauty</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider text-cream/50">Account</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/account/orders" className="hover:text-accent">My orders</Link></li>
            <li><Link to="/wishlist" className="hover:text-accent">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-accent">Cart</Link></li>
            <li><Link to="/account/profile" className="hover:text-accent">Settings</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-x flex flex-wrap justify-between gap-2 py-6 text-xs text-cream/50">
          <span>© {new Date().getFullYear()} Nestly. Capstone project.</span>
          <span>Product photos via Unsplash.</span>
        </div>
      </div>
    </footer>
  );
}
