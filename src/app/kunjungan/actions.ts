"use server";

import { checkinVisit } from "@/lib/hub";

export async function checkinAction(input: { passportNumber?: string; memberCode?: string; name?: string; room?: string }) {
  const r = await checkinVisit(input);
  if (r.error) return { error: r.error };
  return { ok: true, name: r.name, today: r.today, total: r.total, passport: r.passport };
}
