import pkg from "../../../../package.json";
import next from "next/package.json";

// Dipakai hub (Aliansi → Pantau Situs) untuk mengecek situs hidup & versinya.
export function GET() {
  return Response.json({ app: "perpus-web", version: pkg.version, next: next.version }, { headers: { "cache-control": "no-store" } });
}
