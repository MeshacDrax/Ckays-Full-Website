export async function api(path: string, data?: any) {
  if (path === "site") {
    const res = await fetch(import.meta.env.BASE_URL + "static-site.json");
    if (!res.ok) throw Error("Could not load Ckays");
    return res.json();
  }
  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
  if (
    typeof location !== "undefined" &&
    location.hostname.endsWith(".github.io") &&
    !apiBase
  )
    throw Error(
      "Admin and online features require the deployed API. Configure PAGES_API_URL in GitHub Actions.",
    );
  const url = apiBase ? apiBase + "/api/" + path : "/api/" + path;
  const res = await fetch(
    url,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          credentials: apiBase ? "include" : "same-origin",
        }
      : apiBase
        ? { credentials: "include" }
        : {},
  );
  const value = await res.json().catch(() => ({
    error: "API unavailable. Check the Pages API configuration.",
  }));
  if (!res.ok) throw Error(value.error || "Try again");
  return value;
}
export const money = (n: number | null) =>
  n == null ? "Price to confirm" : "Ksh " + n.toLocaleString();
export const code = (o: any) => "#" + o.id.slice(0, 8).toUpperCase();
