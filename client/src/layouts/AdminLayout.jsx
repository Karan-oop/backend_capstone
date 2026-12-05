import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, FolderTree, LayoutDashboard, LogOut, Menu, Package, ShoppingCart, UserRound, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Navbar';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/users', label: 'Customers', icon: Users },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-ink p-5 text-cream">
      <Logo className="text-cream [&>span]:bg-cream [&>span]:text-ink" />
      <p className="mt-1 pl-10 text-xs uppercase tracking-widest text-cream/40">Admin</p>
      <nav className="mt-8 space-y-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-cream text-ink' : 'text-cream/70 hover:bg-cream/10 hover:text-cream'}`
            }
          >
            <Icon className="size-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-cream/10 pt-4">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/70 hover:bg-cream/10 hover:text-cream"><ExternalLink className="size-4" /> View store</Link>
        <Link to="/account/profile" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/70 hover:bg-cream/10 hover:text-cream"><UserRound className="size-4" /> {user.name}</Link>
        <button
          onClick={async () => { await logout(); navigate('/'); }}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cream/70 hover:bg-cream/10 hover:text-cream"
        >
          <LogOut className="size-4" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-64" onClick={(e) => e.stopPropagation()}>{sidebar}</div>
        </div>
      )}
      <div className="min-w-0">
        <header className="flex items-center gap-3 border-b border-line bg-cream px-4 py-3 lg:hidden">
          <button onClick={() => setOpen((o) => !o)} aria-label="Toggle admin menu">{open ? <X className="size-6" /> : <Menu className="size-6" />}</button>
          <span className="font-display text-lg font-bold">Admin</span>
        </header>
        <main className="p-4 sm:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

export function AdminHeader({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
