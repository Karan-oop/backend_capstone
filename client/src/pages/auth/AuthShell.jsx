import { Logo } from '../../components/Navbar';
import { ProductImage } from '../../components/ui';

const IMG = 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1200&q=80&auto=format&fit=crop';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-extrabold">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden p-4 lg:block">
        <div className="relative size-full overflow-hidden rounded-[2rem] bg-ink">
          <ProductImage src={IMG} alt="" className="absolute inset-0 size-full opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" aria-hidden />
          <div className="absolute inset-x-8 bottom-8 text-cream">
            <p className="font-display text-5xl font-extrabold uppercase leading-none">Style that<br />keeps up.</p>
            <p className="mt-3 max-w-sm text-cream/80">Join Nestly to save favourites, check out faster and track every order.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
