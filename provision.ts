import { init, query, transaction } from "./db.js";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const email = z.email().parse(process.env.ADMIN_EMAIL),
  pass = z.string().min(14).max(72).parse(process.env.ADMIN_PASSWORD);
await init();
const uid = randomUUID();
await transaction(async (c) => {
  await query(
    "insert into users values (?,?,?)",
    [uid, email, await bcrypt.hash(pass, 12)],
    c,
  );
  await query(
    "insert into admins values (?,?,?)",
    [randomUUID(), uid, "admin"],
    c,
  );
});
process.exit();
