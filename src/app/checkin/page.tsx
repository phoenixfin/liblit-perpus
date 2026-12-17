import { getConfig, getVisits } from "@/lib/hub";
import { cleanDesign } from "@/lib/design";
import { CheckinKiosk } from "@/components/CheckinKiosk";

export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: "Check-in" }; }

// Check-in pengunjung: untuk tablet/PC di meja depan, atau pengunjung lewat ponsel (QR di pintu).
export default async function CheckinPage() {
  const [cfg, visits] = await Promise.all([getConfig(), getVisits()]);
  const dz = cleanDesign(cfg.theme);
  return <CheckinKiosk initialToday={visits.today} rooms={dz.rooms} libName={cfg.theme.name || cfg.library.name} />;
}
