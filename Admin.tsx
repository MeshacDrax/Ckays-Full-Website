import { useEffect, useState } from "react";
import { api, money, code } from "./util";
import { statuses } from "./seed";
const labels = {
  overview: "Overview",
  orders: "Orders",
  menu_items: "Menu",
  menu_categories: "Categories",
  gallery_images: "Gallery",
  settings: "Settings",
  messages: "Inquiries",
  reviews: "Reviews",
  password: "Password",
};
export default function Admin({ site }) {
  const [data, set] = useState<any>(),
    [table, tab] = useState(sessionStorage.tab || "overview"),
    [row, edit] = useState<any>(),
    [error, msg] = useState(""),
    [status, filter] = useState(""),
    [date, day] = useState(""),
    [busy, wait] = useState(false);
  async function run(fn) {
    wait(true);
    msg("");
    try {
      await fn();
    } catch (e: any) {
      msg(e.message);
    } finally {
      wait(false);
    }
  }
  async function load() {
    set(await api("admin"));
  }
  useEffect(() => {
    load().catch(() => set(null));
  }, []);
  const save = (value, remove = false) =>
    run(async () => {
      await api("admin", { table, key: value.id, data: value, remove });
      if (table === "orders") await load();
      else location.reload();
    });
  if (!data)
    return (
      <section>
        {data === undefined ? (
          "Loading…"
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget));
              run(async () => {
                await api("login", d);
                await load();
              });
            }}
          >
            <h2>Staff sign in</h2>
            <input required name="email" type="email" placeholder="Email" />
            <input
              required
              type="password"
              name="password"
              placeholder="Password"
            />
            <button className="btn" disabled={busy}>
              Sign in
            </button>
            {error}
          </form>
        )}
      </section>
    );
  const { orders, lines, messages } = data;
  const completed = orders.filter((o) => o.status === "Completed");
  const popular: Record<string, number> = {};
  for (const l of lines)
    if (orders.some((o) => o.id === l.order_id && o.status !== "Cancelled"))
      popular[l.name] = (popular[l.name] || 0) + l.qty;
  const records = {
    reviews: site.reviews,
    menu_items: site.items,
    menu_categories: site.categories,
    gallery_images: site.gallery,
  }[table];
  const draft = table === "settings" ? row || site.settings : row;
  return (
    <section>
      <div className="row">
        <h2>Dashboard</h2>
        <button
          onClick={() =>
            run(async () => {
              await api("logout", {});
              set(null);
            })
          }
        >
          Sign out
        </button>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {Object.entries(labels).map(([k, v]) => (
          <button
            className={"btn " + (table === k ? "" : "light")}
            key={k}
            onClick={() => {
              sessionStorage.tab = k;
              tab(k);
              edit(null);
              msg("");
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <b role="alert">{error}</b>
      {table === "password" && (
        <form
          className="max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              if (d.newPassword !== d.confirmPassword)
                throw Error("New passwords do not match");
              await api("password/change", {
                currentPassword: d.currentPassword,
                newPassword: d.newPassword,
              });
              msg("Password changed successfully.");
              e.currentTarget.reset();
            });
          }}
        >
          <h3>Change password</h3>
          <input
            required
            type="password"
            name="currentPassword"
            placeholder="Current password"
          />
          <input
            required
            minLength={14}
            maxLength={72}
            type="password"
            name="newPassword"
            placeholder="New password"
          />
          <input
            required
            minLength={14}
            maxLength={72}
            type="password"
            name="confirmPassword"
            placeholder="Confirm new password"
          />
          <button className="btn" disabled={busy}>
            Change password
          </button>
        </form>
      )}
      {table === "overview" && (
        <>
          <h3>
            {orders.length} orders ·{" "}
            {orders.filter((o) => o.status === "Pending").length} pending ·{" "}
            {completed.length} completed
          </h3>
          <p>
            Completed sales {money(completed.reduce((a, o) => a + o.total, 0))}{" "}
            · {completed.filter((o) => o.total === null).length} unpriced
          </p>
          <h3>Popular items</h3>
          {Object.entries(popular)
            .sort((a, b) => b[1] - a[1])
            .map(([n, v]) => (
              <p key={n}>
                {n} × {v}
              </p>
            ))}
        </>
      )}
      {table === "messages" &&
        messages.map((m) => (
          <article className="p-5" key={m.id}>
            {m.created} · {m.name} · {m.phone}
            <p>{m.message}</p>
          </article>
        ))}
      {table === "orders" && (
        <>
          <div className="row">
            <input type="date" onChange={(e) => day(e.target.value)} />
            <select onChange={(e) => filter(e.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button onClick={() => run(load)}>Refresh</button>
          </div>
          {orders
            .filter(
              (o) =>
                (!status || status === o.status) &&
                new Date(o.created)
                  .toLocaleDateString("sv-SE", { timeZone: "Africa/Nairobi" })
                  .startsWith(date),
            )
            .map((o) => (
              <article key={o.id} className="p-6 my-4">
                <h3>
                  {code(o)} · {o.service} · {money(o.total)} · {o.method}
                </h3>
                {o.created} · {o.name} · {o.phone} · {o.address}
                <p>
                  {lines
                    .filter((i) => i.order_id === o.id)
                    .map((i) => i.qty + " × " + i.name)
                    .join(", ")}
                </p>
                <p>{o.notes}</p>
                <select
                  disabled={busy}
                  value={o.status}
                  onChange={(e) => save({ ...o, status: e.target.value })}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </article>
            ))}
        </>
      )}
      {records && !draft && (
        <>
          <button
            className="btn"
            onClick={() =>
              edit(
                table === "reviews"
                  ? {
                      author: "",
                      content: "",
                      stars: 5,
                      posted: "",
                      approved: 1,
                    }
                  : table === "menu_items"
                    ? {
                        name: "",
                        description: "",
                        price: null,
                        available: 1,
                        category: site.categories[0]?.id || "",
                        image: "",
                      }
                    : table === "menu_categories"
                      ? { name: "" }
                      : { name: "", category: "", image: "" },
              )
            }
          >
            Add new
          </button>
          {records.map((i) => (
            <div key={i.id} className="row py-4 border-b">
              <b>{i.name || i.content}</b>
              <button onClick={() => edit(i)}>Edit</button>
              <button
                onClick={() =>
                  confirm("Delete " + i.name + "?") && save(i, true)
                }
              >
                Delete
              </button>
            </div>
          ))}
        </>
      )}
      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
        >
          {Object.keys(draft)
            .filter((k) => !["id", "position_no", "approved"].includes(k))
            .map((k) => {
              const change = (v) => edit({ ...draft, [k]: v });
              return (
                <label key={k}>
                  {k === "price" ? "Price in Ksh (optional)" : k}
                  {k === "available" ? (
                    <input
                      className="!w-auto ml-2"
                      type="checkbox"
                      checked={!!draft[k]}
                      onChange={(e) => change(+e.target.checked)}
                    />
                  ) : k === "category" && table === "menu_items" ? (
                    <select
                      value={draft[k]}
                      onChange={(e) => change(e.target.value)}
                    >
                      {site.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : k === "image" || k === "hero" ? (
                    <>
                      {draft[k] && <img width="120" src={draft[k]} />}
                      <input
                        type="file"
                        accept="image/jpeg,image/webp,image/png"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          if (f.size > 1450000)
                            return msg("Choose an image under 1.45 MB");
                          const reader = new FileReader();
                          reader.onload = () => change(reader.result);
                          reader.readAsDataURL(f);
                        }}
                      />
                      <input
                        placeholder="Image URL"
                        value={draft[k].startsWith("data:") ? "" : draft[k]}
                        onChange={(e) => change(e.target.value)}
                      />
                    </>
                  ) : (
                    <input
                      type={k === "stars" || k === "price" ? "number" : "text"}
                      value={draft[k] ?? ""}
                      onChange={(e) =>
                        change(
                          k === "stars" || k === "price"
                            ? e.target.value
                              ? +e.target.value
                              : null
                            : e.target.value,
                        )
                      }
                    />
                  )}
                </label>
              );
            })}
          <button className="btn" disabled={busy}>
            {table === "reviews"
              ? "Approve and publish verified review"
              : "Save changes"}
          </button>
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
          {error}
        </form>
      )}
    </section>
  );
}
