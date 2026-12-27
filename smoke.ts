import assert from "node:assert/strict";
import { chromium } from "playwright";
import express from "express";
import { randomUUID } from "node:crypto";
process.env.LOCAL_DB = ":memory:";
delete process.env.MYSQL_URL;
delete process.env.SMTP_URL;
const { default: app } = await import("./api/index.js");
const { init, query } = await import("./db.js");
const { default: bcrypt } = await import("bcryptjs");
const password = randomUUID();
await init();
await query("insert into users values (?,?,?)", [
  "1",
  "test@example.com",
  await bcrypt.hash(password, 10),
]);
await query("insert into admins values (?,?,?)", ["1", "1", "admin"]);
app.use(express.static("dist"));
app.get("/{*path}", (_, r) => r.sendFile(process.cwd() + "/dist/index.html"));
const server = app.listen(3199, "127.0.0.1");
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 820 } });
  p.setDefaultTimeout(4000);
  const url = "http://127.0.0.1:3199";
  const req = p.request;
  assert.equal((await req.get(url + "/api/admin")).status(), 401);
  const post = (path, data) => req.post(url + "/api/" + path, { data });
  assert.ok(
    (await post("login", { email: "test@example.com", password })).ok(),
  );
  const item = (await (await req.get(url + "/api/site")).json()).items[0];
  assert.ok(
    (
      await post("admin", {
        table: "menu_items",
        key: item.id,
        data: { ...item, price: 420 },
      })
    ).ok(),
  );
  for (const page of [
    "",
    "gallery",
    "about",
    "reviews",
    "contact",
    "order",
    "admin",
    "menu",
  ]) {
    await p.goto(url + "/" + page, { waitUntil: "domcontentloaded" });
    await p.locator("section").first().waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page,
    );
  }
  await p.getByText("Add to cart").first().click();
  await p.reload();
  await p.getByText("View Cart").click();
  await p.getByLabel("Increase").click();
  await p.fill("[name=name]", "Test guest");
  await p.fill("[name=phone]", "0700000000");
  await p.selectOption("[name=service]", "Delivery");
  await p.fill("[name=address]", "Test address");
  await p.getByText("Confirm order").click();
  await p.getByText("Order received", { exact: false }).waitFor();
  const details = async () => (await req.get(url + "/api/admin")).json();
  const order = (await details()).orders[0];
  assert.equal(order.total, 840);
  assert.ok(
    (
      await post("admin", {
        table: "orders",
        key: order.id,
        data: { status: "Ready" },
      })
    ).ok(),
  );
  assert.equal((await details()).orders[0].status, "Ready");
  assert.ok(
    (
      await post("contact", {
        name: "Test",
        phone: "0700000000",
        message: "test",
      })
    ).ok(),
  );
  assert.equal((await details()).messages.length, 1);
  console.log("Smoke checks passed");
} finally {
  await b.close();
  server.close();
}
