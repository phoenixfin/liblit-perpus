"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LANG_COOKIE, LOCALES } from "@/lib/i18n";

export async function setLangAction(formData: FormData): Promise<void> {
  const l = String(formData.get("lang") ?? "");
  if (!(LOCALES as readonly string[]).includes(l)) return;
  (await cookies()).set(LANG_COOKIE, l, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}
