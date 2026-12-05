import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

const LINKS = [
  { to: '/shop', label: 'Shop all' },
  { to: '/shop?category=footwear', label: 'Footwear' },
  { to: '/shop?category=apparel', label: 'Apparel' },
  { to: '/shop?category=accessories', label: 'Accessories' },
  { to: '/shop?category=audio-tech', label: 'Tech' },
];

export function Logo({ className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight ${className}`}>
      <span className="relative grid size-8 place-items-center rounded-xl bg-ink text-base text-cream">
        N<span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-accent" />
      </span>
      nestly
    </Link>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart, wishlist } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef(null);

  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname, location.search]);
  useEffect(() => {
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop');
  };

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (to) => location.pathname + location.search === to;

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/85 backdrop-blur-md">
      <div className="bg-ink py-2 text-center text-xs font-medium text-cream">
        Free shipping on orders above ₹999 · Easy 7-day returns
      </div>
      <div className="container-x flex h-16 items-center gap-6">
        <button className="lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${isActive(l.to) ? 'bg-ink text-cream' : 'hover:bg-sand'}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={onSearch} className="ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <label className="relative block">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products…"
              className="w-full rounded-full border border-line bg-white py-2 pl-10 pr-4 text-sm focus:border-ink focus:outline-none"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {!isAdmin && (
            <>
              <IconLink to="/wishlist" label="Wishlist" count={wishlist.length}><Heart className="size-5" /></IconLink>
              <IconLink to="/cart" label="Cart" count={cart.count}><ShoppingBag className="size-5" /></IconLink>
            </>
          )}

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenu((m) => !m)}
                className="ml-1 grid size-9 cursor-pointer place-items-center rounded-full bg-ink text-sm font-bold text-cream"
                aria-label="Account menu"
                aria-expanded={menu}
              >
                {user.name?.[0]?.toUpperCase()}
              </button>
              {menu && (
                <div className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-xl">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <hr className="my-1 border-line" />
                  {isAdmin ? (
                    <MenuLink to="/admin" icon={LayoutDashboard}>Admin dashboard</MenuLink>
                  ) : (
                    <MenuLink to="/account/orders" icon={Package}>My orders</MenuLink>
                  )}
                  <MenuLink to="/account/profile" icon={User}>Profile & settings</MenuLink>
                  <button onClick={onLogout} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                    <LogOut className="size-4" /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-primary btn-sm ml-2">Sign in</Link>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-cream lg:hidden">
          <div className="container-x space-y-1 py-4">
            <form onSubmit={onSearch} className="mb-3 md:hidden">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input rounded-full" />
            </form>
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className="block rounded-xl px-3 py-2.5 font-medium hover:bg-sand">{l.label}</NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

function IconLink({ to, label, count, children }) {
  return (
    <Link to={to} className="relative grid size-10 place-items-center rounded-full hover:bg-sand" aria-label={`${label}${count ? ` (${count})` : ''}`}>
      {children}
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-[18px] text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sand">
      <Icon className="size-4" /> {children}
    </Link>
  );
}
