import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { Logo } from '../components/Navbar';

const STEPS = ['Cart', 'Details', 'Payment', 'Done'];

/**
 * Distraction-free shell for checkout and payment: no store nav, promo bar or footer,
 * just the logo, a way back, a progress stepper and a security cue.
 */
export default function CheckoutLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const current = pathname.startsWith('/payment') ? 2 : 1;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-cream">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Logo />
          <span className="flex items-center gap-1.5 text-sm font-medium text-muted">
            <Lock className="size-4" /> <span className="hidden sm:inline">Secure</span> checkout
          </span>
        </div>
      </header>

      <div className="container-x flex flex-wrap items-center justify-between gap-4 py-5">
        {current === 1 ? (
          <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
            <ArrowLeft className="size-4" /> Back to cart
          </Link>
        ) : (
          <span />
        )}
        <ol className="flex items-center gap-2 text-xs font-semibold sm:text-sm" aria-label="Checkout progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2" aria-current={i === current ? 'step' : undefined}>
              {i > 0 && <span className={`h-px w-4 sm:w-8 ${i <= current ? 'bg-ink' : 'bg-line'}`} aria-hidden />}
              <span
                className={`grid size-6 place-items-center rounded-full text-[11px] ${
                  i < current ? 'bg-ink text-cream' : i === current ? 'bg-accent text-white' : 'border border-line bg-white text-muted'
                }`}
              >
                {i < current ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={i === current ? 'text-ink' : 'hidden text-muted sm:inline'}>{s}</span>
            </li>
          ))}
        </ol>
      </div>

      <main className="flex-1 pb-28 lg:pb-16"><Outlet /></main>

      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Test store · payments are simulated · <Link to="/" className="underline hover:text-ink">Return to shop</Link>
      </footer>
    </div>
  );
}
