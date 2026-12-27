import mysql from "mysql2/promise";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { categories, dishes, settings } from "./seed.js";
if (
  (process.env.VERCEL || process.env.NODE_ENV === "production") &&
  !process.env.MYSQL_URL
)
  throw Error("Set MYSQL_URL");
const pool = process.env.MYSQL_URL
  ? mysql.createPool(process.env.MYSQL_URL)
  : null;
const local = pool
  ? null
  : new DatabaseSync(process.env.LOCAL_DB || "dev.sqlite");
type Conn = mysql.PoolConnection;
export async function query(
  sql: string,
  params: any[] = [],
  conn?: Conn,
): Promise<any[]> {
  if (pool) return (await (conn || pool).execute(sql, params))[0] as any;
  return local!.prepare(sql).all(...params);
}
let queue = Promise.resolve();
export async function transaction(fn: (c?: Conn) => Promise<void>) {
  if (!pool) {
    const task = queue.then(async () => {
      local!.exec("BEGIN");
      try {
        await fn();
        local!.exec("COMMIT");
      } catch (e) {
        local!.exec("ROLLBACK");
        throw e;
      }
    });
    queue = task.catch(() => {});
    return task;
  }
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    await fn(c);
    await c.commit();
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
const tables = {
  users: "email varchar(190) unique, digest varchar(100)",
  admins:
    "user_id varchar(40) unique, role varchar(20), foreign key(user_id) references users(id)",
  menu_categories: "name varchar(120) unique",
  menu_items:
    "category varchar(40), name varchar(120), description text, price int, available int, image mediumtext, position_no int default 99, foreign key(category) references menu_categories(id)",
  customers: "name varchar(120), phone varchar(30)",
  orders:
    "customer varchar(40), service varchar(30), address text, notes text, total int, status varchar(30), created varchar(30), foreign key(customer) references customers(id)" +
    (pool ? ", index(status,created)" : ""),
  order_items:
    "order_id varchar(40), item varchar(40), name varchar(120), price int, qty int, foreign key(order_id) references orders(id), foreign key(item) references menu_items(id) on delete set null",
  payments:
    "order_id varchar(40) unique, method varchar(30), state varchar(20), foreign key(order_id) references orders(id)",
  reviews:
    "author varchar(120), content text, stars int, posted varchar(30), approved int default 0",
  gallery_images: "name varchar(120), category varchar(120), image mediumtext",
  restaurant_settings: "content mediumtext",
  contact_messages:
    "name varchar(120), phone varchar(30), message text, created varchar(30)",
};
export async function init() {
  for (const [table, cols] of Object.entries(tables))
    await query(
      "create table if not exists " +
        table +
        " (id varchar(40) primary key," +
        cols +
        ")",
    );
  if (!(await query("select id from restaurant_settings")).length)
    await transaction(async (c) => {
      const insert = (t: string, p: any[]) =>
        query(
          "insert into " + t + " values (" + p.map(() => "?").join(",") + ")",
          p,
          c,
        );
      await insert("restaurant_settings", ["main", JSON.stringify(settings)]);
      for (const [i, n] of categories.entries())
        await insert("menu_categories", [String(i), n]);
      for (const [i, [name, description, k]] of dishes.entries()) {
        await insert("menu_items", [
          String(i),
          String(k),
          name,
          description,
          null,
          1,
          "/" + i + ".webp",
          i,
        ]);
        await insert("gallery_images", [
          randomUUID(),
          name,
          ["Coffee", "Breakfast", "Meals", "Meals", "Desserts"][k],
          "/" + i + ".webp",
        ]);
      }
    });
}
