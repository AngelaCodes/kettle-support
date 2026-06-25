import ChatWidget from "@/components/ChatWidget";
import Link from "next/link";

const PRODUCTS = [
  {
    sku: "KT-COFFEE-EH-12",
    name: "Ethiopia Hambela",
    note: "blueberry, jasmine, brown sugar",
    price: 22,
    img: "https://images.unsplash.com/photo-1559496417-e7f25cb247f3?w=900&q=80&auto=format&fit=crop",
  },
  {
    sku: "KT-COFFEE-CB-12",
    name: "Colombia Buesaco",
    note: "ripe peach, milk chocolate, almond",
    price: 22,
    img: "https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=900&q=80&auto=format&fit=crop",
  },
  {
    sku: "KT-COFFEE-KE-12",
    name: "Kenya Kirinyaga AA",
    note: "black currant, lime, brown sugar",
    price: 24,
    img: "https://images.unsplash.com/photo-1494314671902-399b18174975?w=900&q=80&auto=format&fit=crop",
  },
  {
    sku: "KT-COFFEE-GU-12",
    name: "Guatemala Huehuetenango",
    note: "cocoa, dried apricot, walnut",
    price: 20,
    img: "https://images.unsplash.com/photo-1442550528053-c431ecb55509?w=900&q=80&auto=format&fit=crop",
  },
];

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1400&q=85&auto=format&fit=crop";
const ROAST_CLUB_IMAGE =
  "https://images.unsplash.com/photo-1542181961-9590d0c79dab?w=1600&q=85&auto=format&fit=crop";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      {/* Top bar */}
      <header className="rule-b">
        <div className="max-w-[1100px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="display-i text-3xl leading-none">kettle</span>
            <span className="display-i text-3xl leading-none">.</span>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="#shop" className="tag text-ink hover:text-blueprint">Shop</Link>
            <Link href="#roast-club" className="tag text-ink hover:text-blueprint">Roast Club</Link>
            <Link href="/admin" className="tag text-mute hover:text-blueprint">Support ops →</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-[1100px] mx-auto px-6 pt-16 pb-20 grid grid-cols-12 gap-8 items-end">
        <div className="col-span-12 md:col-span-6 space-y-8">
          <div className="space-y-2">
            <div className="tag text-mute">est. 2021 · brooklyn ny</div>
            <h1 className="display text-[80px] md:text-[108px] leading-[0.92] tracking-tightish">
              Beans <span className="display-i">roasted</span>
              <br />
              this <span className="display-i">week</span>.
            </h1>
          </div>
          <p className="text-lg leading-relaxed max-w-[440px] text-ink">
            Specialty coffee shipped within 48 hours of roast, plus the kitchenware
            we use ourselves. No mystery, no markup theater.
          </p>
          <div className="flex items-center gap-4 pt-2">
            <Link
              href="#shop"
              className="hairline bg-ink text-paper px-5 py-3 tag hover:bg-blueprint transition-colors shadow-hard"
            >
              shop coffee →
            </Link>
            <Link href="#roast-club" className="tag text-ink underline underline-offset-4 decoration-1">
              or join the roast club
            </Link>
          </div>
        </div>

        {/* Hero photograph */}
        <div className="col-span-12 md:col-span-6 relative">
          <div className="hairline relative shadow-hard">
            <img
              src={HERO_IMAGE}
              alt="A pour-over of fresh coffee in soft natural light."
              className="w-full aspect-[4/5] object-cover block"
              loading="eager"
            />
            {/* Caption plate */}
            <figcaption className="absolute bottom-0 left-0 right-0 bg-paper rule px-4 py-2 flex items-center justify-between">
              <span className="tag text-mute">plate 044</span>
              <span className="trace">ethiopia hambela / pour-over / 06:42 am</span>
            </figcaption>
          </div>

          {/* Floating spec callout */}
          <aside className="absolute -left-4 top-6 hidden md:block">
            <div className="hairline bg-paper px-3 py-2 shadow-hard rotate-[-1.5deg]">
              <div className="tag text-mute">batch</div>
              <div className="trace mt-0.5">EH-0624-A</div>
              <div className="trace text-mute mt-1">roasted 3d ago</div>
            </div>
          </aside>
        </div>
      </section>

      {/* Spec sheet — quote band */}
      <section className="rule-b rule">
        <div className="max-w-[1100px] mx-auto px-6 py-10 grid grid-cols-12 gap-6 items-center">
          <div className="col-span-12 md:col-span-1 tag text-mute">qc log</div>
          <div className="col-span-12 md:col-span-8">
            <p className="display-i text-3xl md:text-4xl leading-tight">
              "Tastes like a peach you found in a jasmine bush."
            </p>
          </div>
          <div className="col-span-12 md:col-span-3 text-right">
            <div className="trace text-mute">— inez park, head roaster</div>
            <div className="trace text-mute mt-1">this morning, 06:11</div>
          </div>
        </div>
      </section>

      {/* Shop grid */}
      <section id="shop">
        <div className="max-w-[1100px] mx-auto px-6 py-16">
          <div className="flex items-baseline justify-between mb-10">
            <h2 className="display text-5xl">This week's roast</h2>
            <span className="tag text-mute">4 origins · ships mon/wed/fri</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PRODUCTS.map((p, i) => (
              <article key={p.sku} className="hairline bg-paper hover:bg-card transition-colors group">
                <div className="relative aspect-square overflow-hidden border-b border-ink">
                  <img
                    src={p.img}
                    alt={`${p.name} — ${p.note}.`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <span className="absolute top-2 left-2 tag bg-paper px-1.5 py-0.5 hairline">
                    no. {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="p-5 space-y-3">
                  <div className="trace text-mute">{p.sku}</div>
                  <div>
                    <h3 className="display text-2xl leading-tight">{p.name}</h3>
                    <p className="text-sm text-mute mt-1">{p.note}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 rule">
                    <span className="trace">${p.price}.00 · 12oz</span>
                    <button className="tag text-blueprint hover:text-ink">add →</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Roast Club */}
      <section id="roast-club" className="rule">
        <div className="max-w-[1100px] mx-auto px-6 py-16 grid grid-cols-12 gap-8">
          <div className="col-span-12 md:col-span-5 space-y-4">
            <span className="tag text-mute">membership</span>
            <h2 className="display text-5xl leading-tight">
              The <span className="display-i">Roast Club</span>.
            </h2>
            <p className="text-lg leading-relaxed max-w-[440px]">
              A rotating bag of whatever we're most excited about that week. Pause,
              skip, or cancel from your dashboard. No emails to write.
            </p>
            <div className="hairline bg-paper p-4 mt-4">
              <div className="tag mb-2">how it works</div>
              <div className="rule pt-3 space-y-2 text-[14px]">
                <div className="grid grid-cols-[24px_1fr] gap-3">
                  <span className="trace text-mute">01</span>
                  <span>Pick a cadence — weekly, biweekly, monthly.</span>
                </div>
                <div className="grid grid-cols-[24px_1fr] gap-3">
                  <span className="trace text-mute">02</span>
                  <span>We pick the bean. Swap or skip anytime.</span>
                </div>
                <div className="grid grid-cols-[24px_1fr] gap-3">
                  <span className="trace text-mute">03</span>
                  <span>Free shipping. Cancel in two clicks.</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 pt-3">
              <button className="hairline bg-ink text-paper px-5 py-3 tag hover:bg-blueprint transition-colors shadow-hard">
                start a club · $22/mo →
              </button>
            </div>
          </div>

          <div className="col-span-12 md:col-span-7 relative">
            <div className="hairline shadow-hard">
              <img
                src={ROAST_CLUB_IMAGE}
                alt="A wooden tray with whole beans and a brewing kettle in soft morning light."
                className="w-full aspect-[5/4] object-cover block"
                loading="lazy"
              />
              <figcaption className="rule px-4 py-2 bg-paper flex items-center justify-between">
                <span className="tag text-mute">field test · january</span>
                <span className="trace">12oz / monthly cadence / kit included</span>
              </figcaption>
            </div>
          </div>
        </div>
      </section>

      {/* Support footer */}
      <section className="rule">
        <div className="max-w-[1100px] mx-auto px-6 py-10 grid grid-cols-12 gap-6 items-end">
          <div className="col-span-12 md:col-span-8">
            <p className="display text-4xl leading-tight">
              Need a hand? <span className="display-i">Juno</span> is in the bottom-right corner.
            </p>
            <p className="text-sm text-mute mt-3">
              Our AI takes the first shift on orders, returns, subscriptions, and login. Anything
              tender or weird gets handed to a human.
            </p>
          </div>
          <div className="col-span-12 md:col-span-4 text-right">
            <Link href="/admin" className="tag underline underline-offset-4 decoration-1">
              support ops console →
            </Link>
          </div>
        </div>
      </section>

      <footer className="rule py-8">
        <div className="max-w-[1100px] mx-auto px-6 flex items-center justify-between">
          <span className="display-i text-2xl">kettle<span className="not-italic">.</span></span>
          <span className="tag text-mute">© 2026 · brooklyn ny · demo mode</span>
        </div>
      </footer>

      <ChatWidget />
    </main>
  );
}
