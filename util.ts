export async function api(path: string, data?: any) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const value = await res.json();
  if (!res.ok) throw Error(value.error || "Try again");
  return value;
}
export const money = (n: number | null) =>
  n == null ? "Price to confirm" : "Ksh " + n.toLocaleString();
export const code = (o: any) => "#" + o.id.slice(0, 8).toUpperCase();
