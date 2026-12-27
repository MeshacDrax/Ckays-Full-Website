import { writeFileSync, readFileSync } from "node:fs";
const url =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:5173");
const base = new URL(url).origin;
writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /cart\nDisallow: /confirmation\nSitemap: " +
    base +
    "/sitemap.xml\n",
);
writeFileSync(
  "dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ["", "menu", "about", "gallery", "contact", "reviews", "order"]
      .map((p) => "<url><loc>" + base + "/" + p + "</loc></url>")
      .join("") +
    "</urlset>",
);
writeFileSync(
  "dist/index.html",
  readFileSync("dist/index.html", "utf8").replace(
    'content="/hero.webp"',
    'content="' + base + '/hero.webp"',
  ),
);
