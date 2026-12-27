import { storeImage } from "../media.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";
import { query as q, init, transaction } from "../db.js";
import { settings, statuses } from "../seed.js";
const app = express(),
  secret = process.env.SESSION_SECRET || randomBytes(48).toString("hex");
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.PAGES_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const crossOriginCookie = !!process.env.PAGES_ORIGIN;
const cookieOptions = {
  httpOnly: true,
  secure:
    crossOriginCookie ||
    !!process.env.VERCEL ||
    process.env.NODE_ENV === "production",
  sameSite: (crossOriginCookie ? "none" : "strict") as "none" | "strict",
  path: "/api",
};
app.use((req, r, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    r.set("Access-Control-Allow-Origin", origin);
    r.set("Vary", "Origin");
    r.set("Access-Control-Allow-Credentials", "true");
    r.set("Access-Control-Allow-Headers", "Content-Type");
    r.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    if (req.method === "OPTIONS") return r.sendStatus(204);
  }
  next();
});
if (
  (process.env.VERCEL || process.env.NODE_ENV === "production") &&
  (process.env.SESSION_SECRET || "").length < 32
)
  throw Error("Set SESSION_SECRET");
if (process.env.VERCEL) app.set("trust proxy", 1);
const limit = (limit: number) =>
  rateLimit({
    limit,
    windowMs: 60000,
    message: { error: "Please try again in a minute." },
  });
let ready: Promise<void>;
app.use(express.json({ limit: "3mb" }), limit(150), async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && !req.is("application/json"))
    return res.sendStatus(415);
  await (ready ??= init());
  next();
});
const name = z.string().trim().min(1).max(120),
  phone = z
    .string()
    .trim()
    .regex(/^\+?[0-9 -]{9,25}$/)
    .refine((s) => s.replace(/\D/g, "").length >= 9),
  note = z.string().trim().max(1500),
  id = name.max(40);
const customer = z.object({ name, phone });
async function notify(subject: string, data: unknown) {
  if (process.env.SMTP_URL && process.env.NOTIFY_EMAIL)
    try {
      await nodemailer
        .createTransport(process.env.SMTP_URL)
        .sendMail({
          from: process.env.MAIL_FROM,
          to: process.env.NOTIFY_EMAIL,
          subject,
          text: JSON.stringify(data, null, 2),
        });
    } catch {
      console.warn("Notification failed");
    }
}
app.get("/api/site", async (_, r) =>
  r.json({
    settings: {
      ...settings,
      ...JSON.parse(
        (await q("select content from restaurant_settings"))[0].content,
      ),
    },
    items: await q("select * from menu_items order by position_no,name"),
    categories: await q("select * from menu_categories order by id"),
    gallery: await q("select * from gallery_images order by name"),
    reviews: await q("select * from reviews where approved=1"),
  }),
);
app.post("/api/contact", limit(6), async (req, r) => {
  const d = customer.extend({ message: note.min(1) }).parse(req.body);
  await q("insert into contact_messages values (?,?,?,?,?)", [
    randomUUID(),
    d.name,
    d.phone,
    d.message,
    new Date().toISOString(),
  ]);
  await notify("Ckays inquiry", d);
  r.json({ ok: true });
});
app.post("/api/orders", limit(10), async (req, r) => {
  const d = customer
    .extend({
      service: z.enum(["Delivery", "Takeaway", "Dine-in"]),
      method: z.enum(["Cash", "M-Pesa"]),
      address: note,
      notes: note,
      items: z
        .array(
          z.object({
            id,
            qty: z.number().int().min(1).max(50),
            price: z.number().nullable(),
          }),
        )
        .min(1)
        .max(40),
    })
    .parse(req.body);
  if (
    (d.service === "Delivery" && !d.address) ||
    new Set(d.items.map((i) => i.id)).size !== d.items.length
  )
    return r.status(400).json({ error: "Check address and items." });
  const number = randomUUID(),
    cid = randomUUID(),
    created = new Date().toISOString();
  let total: number | null = 0;
  const lines: any[] = [];
  await transaction(async (c) => {
    const items = await q(
      "select id,name,price from menu_items where available=1",
      [],
      c,
    );
    for (const l of d.items) {
      const item = items.find((i) => i.id === l.id);
      if (!item || item.price !== l.price) throw Error("Menu changed");
      lines.push({ ...item, qty: l.qty });
      total =
        item.price === null || total === null
          ? null
          : total + item.price * l.qty;
    }
    await q("insert into customers values (?,?,?)", [cid, d.name, d.phone], c);
    await q(
      "insert into orders values (?,?,?,?,?,?,?,?)",
      [number, cid, d.service, d.address, d.notes, total, "Pending", created],
      c,
    );
    for (const l of lines)
      await q(
        "insert into order_items values (?,?,?,?,?,?)",
        [randomUUID(), number, l.id, l.name, l.price, l.qty],
        c,
      );
    await q(
      "insert into payments values (?,?,?,?)",
      [randomUUID(), number, d.method, "Unpaid"],
      c,
    );
  });
  const result = {
    ...d,
    id: number,
    total,
    items: lines,
    status: "Pending",
    created,
  };
  await notify("New Ckays order", result);
  r.json(result);
});
app.post("/api/login", limit(5), async (req, r) => {
  const { email, password } = z
    .object({ email: z.email(), password: z.string().max(72) })
    .parse(req.body);
  const [a] = await q(
    "select users.id,digest from users join admins on admins.user_id=users.id where email=? and role='admin'",
    [email],
  );
  if (!a || !(await bcrypt.compare(password, a.digest)))
    return r.status(401).json({ error: "Invalid login" });
  r.cookie("ck", jwt.sign({ sub: a.id }, secret, { expiresIn: "4h" }), cookieOptions)
    .json({ ok: true });
});
app.post("/api/logout", (_, r) =>
  r.clearCookie("ck", cookieOptions).json({ ok: true }),
);
async function authenticate(req: any, r: any, next: any) {
  try {
    const uid = jwt.verify(
      req.headers.cookie?.match(/(?:^|; )ck=([^;]+)/)?.[1] || "",
      secret,
    ).sub;
    if (
      (await q("select id from admins where user_id=? and role='admin'", [uid]))
        .length
    ) {
      r.locals.uid = uid;
      return next();
    }
  } catch {}
  r.status(401).json({ error: "Sign in to continue" });
}
app.post("/api/password/change", authenticate, async (req, r) => {
  const { currentPassword, newPassword } = z
    .object({
      currentPassword: z.string().max(72),
      newPassword: z.string().min(14).max(72),
    })
    .parse(req.body);
  const [user] = await q("select digest from users where id=?", [r.locals.uid]);
  if (!user || !(await bcrypt.compare(currentPassword, user.digest)))
    return r.status(401).json({ error: "Current password is incorrect" });
  await q("update users set digest=? where id=?", [
    await bcrypt.hash(newPassword, 12),
    r.locals.uid,
  ]);
  r.json({ ok: true });
});
app.use("/api/admin", authenticate);
app.get("/api/admin", async (_, r) =>
  r.json({
    orders: await q(
      "select o.*,c.name,c.phone,p.method from orders o join customers c on o.customer=c.id join payments p on p.order_id=o.id order by created desc",
    ),
    lines: await q("select * from order_items"),
    messages: await q("select * from contact_messages order by created desc"),
  }),
);
const image = z
  .string()
  .max(2000000)
  .regex(/^(\/[^/]|https:\/\/|data:image\/(jpeg|png|webp);base64,)/);
const schemas = {
  reviews: z.object({
    author: note.max(120),
    content: note.min(1),
    stars: z.number().int().min(1).max(5),
    posted: note.max(30),
    approved: z.literal(1),
  }),
  menu_items: z.object({
    name,
    description: note,
    category: id,
    price: z.number().int().positive().max(1000000).nullable(),
    available: z.literal([0, 1]),
    image,
  }),
  menu_categories: z.object({ name }),
  gallery_images: z.object({ name, category: name, image }),
};
app.post("/api/admin", async (req, r) => {
  const { table, key, remove, data } = z
    .object({
      table: z.enum([
        "orders",
        "reviews",
        "settings",
        "menu_items",
        "menu_categories",
        "gallery_images",
      ]),
      key: id.optional(),
      remove: z.boolean().optional(),
      data: z.any(),
    })
    .parse(req.body);
  if (table === "orders")
    await q("update orders set status=? where id=?", [
      z.enum(statuses).parse(data.status),
      id.parse(key),
    ]);
  else if (table === "settings") {
    const clean = Object.fromEntries(
      Object.keys(settings).map((k) => [
        k,
        (k === "hero"
          ? image
          : k.endsWith("Url")
            ? z.union([z.literal(""), z.url({ protocol: /^https$/ })])
            : k === "phone"
              ? phone
              : settings[k]
                ? note.min(1)
                : note
        ).parse(data[k]),
      ]),
    );
    clean.hero = await storeImage(clean.hero);
    await q("update restaurant_settings set content=? where id=?", [
      JSON.stringify(clean),
      "main",
    ]);
  } else if (remove)
    await q("delete from " + table + " where id=?", [id.parse(key)]);
  else {
    const row = schemas[table].parse(data),
      cols = Object.keys(row);
    if ("image" in row) row.image = await storeImage(image.parse(row.image));
    if (key)
      await q(
        "update " +
          table +
          " set " +
          cols.map((k) => k + "=?").join(",") +
          " where id=?",
        [...Object.values(row), key],
      );
    else
      await q(
        "insert into " +
          table +
          " (id," +
          cols.join(",") +
          ") values (?" +
          ",?".repeat(cols.length) +
          ")",
        [randomUUID(), ...Object.values(row)],
      );
  }
  r.json({ ok: true });
});
app.use(((e, req, r, next) => {
  console.error(e.code || e.name);
  r.status(400).json({
    error: ["Configure Cloudinary for uploads", "Image upload failed"].includes(
      e.message,
    )
      ? e.message
      : e.message === "Menu changed"
        ? "Menu changed. Refresh before ordering."
        : "Check your entries, image size and linked categories, then retry.",
  });
}) as express.ErrorRequestHandler);
export default app;
