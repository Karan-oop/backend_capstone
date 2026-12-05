import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard';
import { ErrorState, ProductImage, SectionHeading } from '../components/ui';

const HERO_IMG = 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=1200&q=80&auto=format&fit=crop';
const HERO_IMG_2 = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80&auto=format&fit=crop';
const PROMO_IMG = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&q=80&auto=format&fit=crop';

export default function Home() {
  const featured = useApi('/products?featured=true&limit=8');
  const latest = useApi('/products?sort=newest&limit=4');
  const cats = useApi('/categories');

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="container-x pt-8 sm:pt-12">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-ink p-8 text-cream sm:p-12 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-3 py-1 text-xs font-semibold">
                <span className="size-1.5 rounded-full bg-lime" /> New season drop
              </span>
              <h1 className="mt-6 text-5xl font-extrabold uppercase leading-[0.9] sm:text-7xl xl:text-8xl">
                Everyday
                <br />
                <span className="text-accent">essentials,</span>
                <br />
                made better.
              </h1>
              <p className="mt-6 max-w-md text-cream/70">
                Sneakers, staples and small luxuries — curated, honestly priced and delivered free over ₹999.
              </p>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link to="/shop" className="btn-accent px-7 py-3.5 text-base">
                Shop the collection <ArrowRight className="size-4" />
              </Link>
              <Link to="/shop?sort=popular" className="btn border border-cream/20 px-6 py-3.5 text-base text-cream hover:bg-cream/10">
                Bestsellers
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <Link to="/shop?category=footwear" className="group relative min-h-64 overflow-hidden rounded-[2rem] bg-accent">
              <ProductImage src={HERO_IMG} alt="White low-top sneaker" className="absolute inset-0 size-full transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl bg-white/90 px-4 py-3 backdrop-blur">
                <div>
                  <p className="text-xs text-muted">Footwear</p>
                  <p className="font-display text-lg font-bold">Built to move</p>
                </div>
                <span className="grid size-10 place-items-center rounded-full bg-ink text-cream transition group-hover:rotate-45">
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
            </Link>
            <Link to="/shop?category=accessories" className="group relative min-h-64 overflow-hidden rounded-[2rem] bg-lime">
              <ProductImage src={HERO_IMG_2} alt="Minimal wrist watch" className="absolute inset-0 size-full transition duration-700 group-hover:scale-105" />
              <span className="absolute left-4 top-4 rounded-full bg-lime px-3 py-1 text-xs font-bold text-ink">Up to 25% off</span>
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl bg-white/90 px-4 py-3 backdrop-blur">
                <div>
                  <p className="text-xs text-muted">Accessories</p>
                  <p className="font-display text-lg font-bold">Finishing touches</p>
                </div>
                <span className="grid size-10 place-items-center rounded-full bg-ink text-cream transition group-hover:rotate-45">
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Marquee ---------- */}
      <div className="mt-12 overflow-hidden border-y border-line bg-white py-4">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-bold uppercase">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['Free shipping over ₹999', 'Secure checkout', '7-day returns', 'New arrivals weekly', 'Rated 4.8 by customers'].map((t) => (
              <span key={`${k}-${t}`} className="flex items-center gap-10">
                {t} <span className="size-2 rounded-full bg-accent" />
              </span>
            ))
          )}
        </div>
      </div>

      {/* ---------- Categories ---------- */}
      <section className="container-x mt-20">
        <SectionHeading eyebrow="Browse" title="Shop by category" action={<Link to="/shop" className="btn-outline">View all <ArrowRight className="size-4" /></Link>} />
        {cats.error ? (
          <ErrorState message={cats.error} onRetry={cats.reload} />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
            {(cats.data?.categories || Array.from({ length: 6 }, (_, i) => ({ _id: i }))).map((c) => (
              <Link key={c._id} to={c.slug ? `/shop?category=${c.slug}` : '#'} className="group w-40 shrink-0 snap-start sm:w-auto">
                <div className="aspect-square overflow-hidden rounded-3xl bg-sand">
                  {c.image && <ProductImage src={c.image} alt={c.name} className="size-full transition duration-500 group-hover:scale-105" />}
                </div>
                <p className="mt-3 font-semibold">{c.name || ' '}</p>
                {c.slug && <p className="text-xs text-muted">{c.productCount} products</p>}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ---------- Featured ---------- */}
      <section className="container-x mt-20">
        <SectionHeading eyebrow="Handpicked" title="Featured this week" />
        {featured.loading ? (
          <ProductGridSkeleton />
        ) : featured.error ? (
          <ErrorState message={featured.error} onRetry={featured.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {featured.data.products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>

      {/* ---------- Promo banner ---------- */}
      <section className="container-x mt-20">
        <div className="grid overflow-hidden rounded-[2rem] bg-accent-soft md:grid-cols-2">
          <div className="flex flex-col justify-center p-8 sm:p-14">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Audio & Tech</p>
            <h2 className="mt-3 text-4xl font-extrabold uppercase leading-none sm:text-6xl">Hear every<br />detail.</h2>
            <p className="mt-4 max-w-sm text-muted">Wireless, noise-cancelling and up to 40 hours of battery. Upgrade your daily soundtrack.</p>
            <Link to="/shop?category=audio-tech" className="btn-primary mt-8 w-fit px-7 py-3.5">Explore tech <ArrowRight className="size-4" /></Link>
          </div>
          <div className="relative min-h-72">
            <ProductImage src={PROMO_IMG} alt="Yellow wireless headphones" className="absolute inset-0 size-full" />
          </div>
        </div>
      </section>

      {/* ---------- Latest ---------- */}
      <section className="container-x mt-20">
        <SectionHeading eyebrow="Just in" title="New arrivals" action={<Link to="/shop?sort=newest" className="btn-outline">See more <ArrowRight className="size-4" /></Link>} />
        {latest.loading ? (
          <ProductGridSkeleton count={4} />
        ) : latest.error ? (
          <ErrorState message={latest.error} onRetry={latest.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {latest.data.products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>

      {/* ---------- Perks ---------- */}
      <section className="container-x mt-20 grid gap-4 sm:grid-cols-3">
        {[
          [Truck, 'Free delivery', 'On every order above ₹999'],
          [RotateCcw, 'Easy returns', 'Cancel any order before it ships'],
          [ShieldCheck, 'Secure checkout', 'Encrypted accounts, simulated payments'],
        ].map(([Icon, t, d]) => (
          <div key={t} className="card flex items-center gap-4 p-6">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream"><Icon className="size-5" /></div>
            <div>
              <p className="font-semibold">{t}</p>
              <p className="text-sm text-muted">{d}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
