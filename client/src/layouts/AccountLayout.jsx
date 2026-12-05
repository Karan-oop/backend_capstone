import { NavLink, Outlet } from 'react-router-dom';
import { MapPin, Package, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccountLayout() {
  const { user, isAdmin } = useAuth();
  const tabs = [
    !isAdmin && { to: '/account/orders', label: 'Orders', icon: Package },
    { to: '/account/profile', label: 'Profile & security', icon: UserRound },
    !isAdmin && { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  ].filter(Boolean);

  return (
    <div className="container-x py-10">
      <p className="text-sm text-muted">Hello, {user.name.split(' ')[0]} 👋</p>
      <h1 className="mb-8 text-4xl font-extrabold uppercase sm:text-6xl">My account</h1>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-ink text-cream' : 'bg-white hover:bg-sand'}`
              }
            >
              <Icon className="size-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  );
}
