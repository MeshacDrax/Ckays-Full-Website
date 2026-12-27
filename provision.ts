import { init, query, transaction } from "./db.js";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const test = process.argv.includes("test");
const email = z.email().parse(
  test ? process.env.TEST_ADMIN_EMAIL || "test@ckays.local" : process.env.ADMIN_EMAIL,
);
const pass = z
  .string()
  .min(14)
  .max(72)
  .parse(
    test
      ? process.env.TEST_ADMIN_PASSWORD || "Ckays-Test!2026"
      : process.env.ADMIN_PASSWORD,
  );
await init();
await transaction(async (c) => {
  if (test) {
    const [existing] = await query("select id from users where email=?", [email], c);
    const uid = existing?.id;
    if (uid) {
      await query("update users set digest=? where id=?", [await bcrypt.hash(pass, 12), uid], c);
      if (!(await query("select id from admins where user_id=?", [uid], c)).length)
        await query("insert into admins values (?,?,?)", [randomUUID(), uid, "admin"], c);
    } else {
      const newUid = randomUUID();
      await query("insert into users values (?,?,?)", [newUid, email, await bcrypt.hash(pass, 12)], c);
      await query("insert into admins values (?,?,?)", [randomUUID(), newUid, "admin"], c);
    }
  } else {
    const uid = randomUUID();
    await query("insert into users values (?,?,?)", [uid, email, await bcrypt.hash(pass, 12)], c);
    await query("insert into admins values (?,?,?)", [randomUUID(), uid, "admin"], c);
  }
});
process.exit();
