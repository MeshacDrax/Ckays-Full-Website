import React, { useState as state } from "react";
import { createRoot } from "react-dom/client";
import {
  ShoppingBag,
  Menu,
  X,
  ArrowRight,
  MapPin,
  Phone,
  ChevronLeft,
  ChevronRight,
  Star,
  UtensilsCrossed,
  Bike,
  Plus,
  Minus,
  Trash2,
  Navigation,
  MessageCircle,
  Clock,
  Search,
  CheckCircle,
} from "lucide-react";
import { api, money, code } from "./util";
import Admin from "./Admin";
import "./style.css";
const root = createRoot(document.getElementById("root")!);
const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const route = (page = "") =>
  (import.meta.env.BASE_URL + page).replace(/\/+/g, "/");
const asset = (value?: string) =>
  value?.startsWith("/") ? import.meta.env.BASE_URL + value.slice(1) : value;
const pagePath = location.pathname.startsWith(base)
  ? location.pathname.slice(base.length).replace(/^\/+/, "")
  : location.pathname.replace(/^\/+/, "");
const path = pagePath || "home",
  pages = {
    home: "Home",
    menu: "Menu",
    about: "About Us",
    gallery: "Gallery",
    reviews: "Reviews",
    contact: "Contact",
  };
const brand = "Ckays Coffee House & Restaurant";
document.title = (pages[path] || path) + " | " + brand + " Eldoret";
function Logo() {
  return (
    <a className="logo" href={route()}>
      <svg
        width="54"
        height="58"
        viewBox="0 0 60 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      >
        <path d="M6 26 Q7 48 26 48 Q45 48 46 26 Q26 22 6 26ZM47 28C62 22 56 40 43 40M3 49Q26 59 51 49M20 20C11 13 27 12 23 4M30 20C21 13 42 10 32 1M37 20Q34 16 41 12" />
        <path d="M11 31q3 9 10 11" />
      </svg>
      <div>
        Ckays<small>Coffee House & Restaurant</small>
      </div>
    </a>
  );
}
function App({ site }) {
  const { settings: s, items, categories, gallery, reviews } = site;
  const [open, toggle] = state(false),
    [slide, show] = state(0),
    [filter, set] = state("All"),
    [search, find] = state(""),
    [photo, zoom] = state<any>(),
    [cart, save] = state<Record<string, number>>(
      JSON.parse(localStorage.cart || "{}"),
    ),
    [busy, wait] = state(false),
    [error, fail] = state(""),
    [sent, done] = state(false);
  const lines = items
      .filter((i) => cart[i.id])
      .map((i) => ({ ...i, qty: cart[i.id] })),
    count = lines.reduce((a, i) => a + i.qty, 0),
    total = lines.some((i) => i.price == null)
      ? null
      : lines.reduce((a, i) => a + i.qty * i.price, 0);
  function add(i, n) {
    const c = {
      ...cart,
      [i.id]: Math.min(50, Math.max(0, (cart[i.id] || 0) + n)),
    };
    save(c);
    localStorage.cart = JSON.stringify(c);
  }
  const phone = s.phone.replace(/\D/g, "").replace(/^0/, "254"),
    wa = "https://wa.me/" + phone + "?text=",
    pin = encodeURIComponent(s.plusCode),
    directions = "https://www.google.com/maps/dir/?api=1&destination=" + pin;
  const contact = (
    <>
      <a className="btn" href={directions}>
        <Navigation />
        Get Directions
      </a>
      <a className="btn light" href={"tel:+" + phone}>
        <Phone />
        Call Us
      </a>
    </>
  );
  const slides = [s.hero, items[0]?.image, items[2]?.image]
    .filter(Boolean)
    .map(asset);
  const hero = (
    <>
      <div
        className="hero"
        style={{ backgroundImage: 'url("' + slides[slide] + '")' }}
      >
        <div className="wrap">
          <div className="eyebrow">
            <MapPin size={17} /> Eldoret, Kenya
          </div>
          <h1>
            {s.headline.endsWith("Ckays") ? (
              <>
                {s.headline.slice(0, -5)}
                <em>Ckays</em>
              </>
            ) : (
              s.headline
            )}
          </h1>
          <p>{s.subtitle}</p>
          <div className="flex gap-4 flex-wrap">
            <a href={route("menu")} className="btn gold">
              Explore Our Menu <ArrowRight />
            </a>
            <a href={route("order")} className="btn border">
              <ShoppingBag /> Order Now
            </a>
            <a className="heroContact" href={route("contact")}>
              Contact Us
            </a>
          </div>
          <div className="slider">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={"Photo " + (i + 1)}
                className={i === slide ? "selected" : ""}
                onClick={() => show(i)}
              />
            ))}
          </div>
          <div className="arrows">
            {[ChevronLeft, ChevronRight].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? "Next photo" : "Previous photo"}
                onClick={() =>
                  show((slide + (i ? 1 : -1) + slides.length) % slides.length)
                }
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="high">
        <div className="wrap">
          {[
            [Star, "4.5", "103 Google reviews", "reviews"],
            [UtensilsCrossed, "Dine-in", "Relax & enjoy", "about"],
            [ShoppingBag, "Takeaway", "Grab & go", "order"],
            [Bike, "Delivery", "To your doorstep", "order"],
          ].map(([I, a, b, p]: any) => (
            <a key={a} href={"/" + p}>
              <I fill={a === "4.5" ? "currentColor" : "none"} />
              <div>
                <strong>
                  {a}
                  {a === "4.5" && <span> / 5</span>}
                </strong>
                <p>{b}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </>
  );
  const quantity = (i) => (
    <div className="qty">
      <button aria-label="Decrease" onClick={() => add(i, -1)}>
        <Minus />
      </button>
      {cart[i.id]}
      <button
        aria-label="Increase"
        disabled={cart[i.id] >= 50}
        onClick={() => add(i, 1)}
      >
        <Plus />
      </button>
    </div>
  );
  const cards = (list) => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((i) => (
        <article key={i.id}>
          <img loading="lazy" src={asset(i.image)} alt={i.name} />
          <div>
            <small>
              {categories.find((c) => c.id === i.category)?.name} ·{" "}
              {i.available ? "Available" : "Unavailable"}
            </small>
            <h3>{i.name}</h3>
            <p>{i.description}</p>
            <div className="row mt-5">
              <b>{money(i.price)}</b>
              {cart[i.id] ? (
                quantity(i)
              ) : (
                <button
                  className="btn"
                  disabled={!i.available}
                  onClick={() => add(i, 1)}
                >
                  <Plus />
                  Add to cart
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
      {!list.length && <p>No items here yet. Try another category.</p>}
    </div>
  );
  const tabs = (values) => (
    <div className="flex gap-2 flex-wrap my-7">
      {["All", ...values].map((v) => (
        <button
          key={v}
          className={"btn " + (filter === v ? "" : "light")}
          onClick={() => set(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
  const about = (
    <section className="split">
      <img src={asset(s.hero)} alt="Cappuccino and brownie" />
      <div>
        <label>About Us</label>
        <h2>More Than a Coffee House</h2>
        <p>{s.about}</p>
        {path === "home" ? (
          <a href={route("about")} className="link">
            Our story <ArrowRight />
          </a>
        ) : (
          <>
            <h3>Our mission</h3>
            <p>{s.mission}</p>
            <h3>Our vision</h3>
            <p>{s.vision}</p>
          </>
        )}
      </div>
    </section>
  );
  const galleryGrid = (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {gallery
        .filter((i) => filter === "All" || i.category === filter)
        .map((i) => (
          <button key={i.id} onClick={() => zoom(i)}>
            <img
              className="rounded-2xl w-full aspect-square object-cover"
              loading="lazy"
              src={asset(i.image)}
              alt={i.name}
            />
          </button>
        ))}
      {photo && (
        <dialog
          ref={(el) => {
            el?.showModal();
          }}
          onClose={() => zoom(null)}
          onClick={() => zoom(null)}
        >
          <button aria-label="Close">
            <X />
          </button>
          <img src={asset(photo.image)} alt={photo.name} />
          {photo.name}
        </dialog>
      )}
    </div>
  );
  const feedback = (
    <section className="text-center">
      <label>Guest feedback</label>
      <h2>What Our Guests Love</h2>
      <h3>★ 4.5 / 5 · 103 Google reviews</h3>
      <p>
        Guests highlight the warm hospitality, peaceful ambience, convenient
        location and variety of delicious dishes for the whole family.
      </p>
      {reviews.map((i) => (
        <blockquote key={i.id}>
          {i.content} — {i.author}, {i.stars}/5 · {i.posted}
        </blockquote>
      ))}
      <a
        className="link"
        href={
          s.reviewUrl ||
          "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(brand + " Eldoret")
        }
      >
        Find us on Google <ArrowRight />
      </a>
    </section>
  );
  const visit = (
    <section className="split">
      <div>
        <label>Contact Us</label>
        <h2>Visit Ckays Today</h2>
        <h3>{brand}</h3>
        <p>
          {s.location}
          <br />
          {s.plusCode} · Ksh 1–1,000 per person
          <br />
          Dine-in · Takeaway · Delivery
        </p>
        <p className="flex items-center gap-2 my-3">
          <Clock size={18} />
          {s.opening && "Opens " + s.opening + " · "}Closes {s.closing}
        </p>
        <a href={"tel:+" + phone}>{s.phone}</a> · <a href={wa}>WhatsApp</a>
        {s.email && <p>{s.email}</p>}
        {s.socialUrl && <a href={s.socialUrl}> Social media</a>}
        <div className="flex gap-2 flex-wrap my-5">
          {contact}
          <a className="btn gold" href={route("order")}>
            Order Online
          </a>
        </div>
      </div>
      <iframe
        title="Ckays location"
        loading="lazy"
        src={"https://maps.google.com/maps?q=" + pin + "&z=16&output=embed"}
      />
    </section>
  );
  const [service, choose] = state("Takeaway");
  function form(order = false) {
    return sent ? (
      <h3>Thanks, your inquiry has been received.</h3>
    ) : (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          fail("");
          try {
            const result = await api(order ? "orders" : "contact", {
              ...Object.fromEntries(new FormData(e.currentTarget)),
              ...(order
                ? {
                    items: lines.map(({ id, qty, price }) => ({
                      id,
                      qty,
                      price,
                    })),
                  }
                : {}),
            });
            if (order) {
              sessionStorage.receipt = JSON.stringify(result);
              localStorage.cart = "{}";
              location.assign(route("confirmation"));
            } else done(true);
          } catch (e: any) {
            fail(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        <h3>{order ? "Checkout" : "Send an inquiry"}</h3>
        <label>
          Your name
          <input required name="name" maxLength={120} />
        </label>
        <label>
          Phone number
          <input required type="tel" name="phone" pattern="[+]?[0-9 ]{9,20}" />
        </label>
        {order && (
          <>
            <label>
              Order type
              <select
                name="service"
                value={service}
                onChange={(e) => choose(e.target.value)}
              >
                <option>Takeaway</option>
                <option>Delivery</option>
                <option>Dine-in</option>
              </select>
            </label>
            <label hidden={service !== "Delivery"}>
              Delivery address
              <input required={service === "Delivery"} name="address" />
            </label>
            <label>
              Payment at handover
              <select name="method">
                <option>Cash</option>
                <option>M-Pesa</option>
              </select>
            </label>
          </>
        )}
        <label>
          {order ? "Special instructions" : "Message"}
          <textarea
            maxLength={1500}
            required={!order}
            name={order ? "notes" : "message"}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Sending…" : order ? "Confirm order" : "Send message"}
        </button>
      </form>
    );
  }
  const receipt = JSON.parse(sessionStorage.receipt || "null");
  const share = (l, o?) => (
    <a
      className="link"
      href={
        wa +
        encodeURIComponent(
          (o
            ? "Order " +
              code(o) +
              " " +
              [o.name, o.phone, o.service, o.address, o.method, o.notes].join(
                " ",
              )
            : "Hello Ckays, I would like to order") +
            "\n" +
            l.map((i) => i.qty + " × " + i.name).join("\n"),
        )
      }
    >
      <MessageCircle />
      {o ? "Share order on WhatsApp" : "Order via WhatsApp"}
    </a>
  );
  function content() {
    switch (path) {
      case "home":
        return (
          <>
            {hero}
            <section>
              <div className="row">
                <div>
                  <label className="kitchen">From our kitchen</label>
                  <h2>House Favourites</h2>
                </div>
                <a className="link" href={route("menu")}>
                  View Full Menu <ArrowRight />
                </a>
              </div>
              {cards(items.slice(0, 5))}
            </section>
            {about}
            {feedback}
            {visit}
          </>
        );
      case "menu":
      case "order":
        return (
          <section>
            <div className="row flex-wrap">
              <h2>{path === "menu" ? "Our Menu" : "Order Online"}</h2>
              <div className="flex gap-3 items-center">
                <Search />
                <input
                  placeholder="Search menu"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
              </div>
            </div>
            {s.glovoUrl && (
              <a className="link" href={s.glovoUrl}>
                Order on Glovo
              </a>
            )}
            {tabs(categories.map((c) => c.name))}
            {cards(
              items.filter(
                (i) =>
                  (filter === "All" ||
                    categories.some(
                      (c) => c.name === filter && c.id === i.category,
                    ) ||
                    (filter === "Desserts" && i.id === "4")) &&
                  (i.name + " " + i.description)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              ),
            )}
          </section>
        );
      case "about":
        return (
          <>
            {about}
            <section>
              <h2>Our Gallery</h2>
              {galleryGrid}
            </section>
          </>
        );
      case "gallery":
        return (
          <section>
            <h2>Gallery</h2>
            {tabs(new Set(gallery.map((i) => i.category)))}
            {galleryGrid}
          </section>
        );
      case "reviews":
        return feedback;
      case "contact":
        return (
          <>
            {visit}
            <section>{form()}</section>
          </>
        );
      case "cart":
        return (
          <section className="split">
            <div>
              <h2>Your Cart</h2>
              {!count && <p>Your cart is empty.</p>}
              {lines.map((i) => (
                <div className="row py-4 border-b flex-wrap" key={i.id}>
                  <div>
                    {i.name}
                    <p>{money(i.price == null ? null : i.price * i.qty)}</p>
                  </div>
                  {quantity(i)}
                  <button aria-label="Remove" onClick={() => add(i, -50)}>
                    <Trash2 />
                  </button>
                </div>
              ))}
              {!!count && (
                <>
                  <h3>Subtotal · {money(total)}</h3>
                  <p>
                    We’ll confirm any missing prices and delivery charges by
                    phone before preparation.
                  </p>
                  {share(lines)}
                </>
              )}
              <br />
              <a className="link" href={route("menu")}>
                Browse menu <ArrowRight />
              </a>
            </div>
            {!!count && form(true)}
          </section>
        );
      case "confirmation":
        return (
          <section>
            {receipt ? (
              <>
                <CheckCircle />
                <h2>Order received {code(receipt)}</h2>
                <h3>
                  {receipt.status} · {receipt.service}
                </h3>
                <p>
                  {receipt.name} · {receipt.phone} {receipt.address}
                </p>
                {receipt.items.map((i) => (
                  <p key={i.id}>
                    {i.qty} × {i.name} ·{" "}
                    {money(i.price == null ? null : i.price * i.qty)}
                  </p>
                ))}
                <h3>Total · {money(receipt.total)}</h3>
                <p>
                  {receipt.method} at handover · Delivery fees confirmed
                  separately
                </p>
                {share(receipt.items, receipt)}
              </>
            ) : (
              <a href={route("menu")}>Browse menu</a>
            )}
          </section>
        );
      case "admin":
        return <Admin site={site} />;
      default:
        return (
          <section>
            Page unavailable. <a href={route()}>Return home</a>
          </section>
        );
    }
  }
  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: brand,
          address: s.location,
          telephone: s.phone,
          image: s.hero,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: 4.5,
            reviewCount: 103,
          },
        })}
      </script>
      <header>
        <div className="wrap row">
          <Logo />
          <nav className={open ? "open" : ""}>
            {Object.entries(pages).map(([k, n]) => (
              <a
                className={path === k ? "active" : ""}
                key={k}
                href={route(k === "home" ? "" : k)}
              >
                {n}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-5">
            <a href={route("cart")} className="bag" aria-label={"Cart " + count}>
              <ShoppingBag />
              <b>{count}</b>
            </a>
            <a className="btn top" href={route("order")}>
              Order Now <ArrowRight />
            </a>
            <button
              className="mobile"
              aria-label="Navigation"
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {s.promotion && (
        <div className="text-center p-2 bg-amber-100">{s.promotion}</div>
      )}
      <main>{content()}</main>
      {count > 0 && ["menu", "home", "order"].includes(path) && (
        <a className="btn floating" href={route("cart")}>
          View Cart ({count}) <ArrowRight />
        </a>
      )}
      <a href={wa} className="whatsapp" aria-label="WhatsApp">
        <svg viewBox="0 0 32 32" width="34">
          <path
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            d="M5 23A13 13 0 1 1 10 27L3 29Z"
          />
          <path
            fill="white"
            d="M11 9q-5 3 1 10t11 3l.4-2-5-2-1.5 2q-4-2-5-5l2-2-2-4Z"
          />
        </svg>
      </a>
      <footer>
        <div className="wrap row flex-wrap">
          <Logo />
          <a href={route("contact")}>Contact Us</a>
          <a href={"tel:+" + phone}>{s.phone}</a>
          <a href={route("admin")}>Admin</a>
        </div>
      </footer>
    </>
  );
}
api("site")
  .then((site) => root.render(<App site={site} />))
  .catch(() => root.render(<a href="">Couldn’t load Ckays. Retry</a>));
