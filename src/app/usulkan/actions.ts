"use server";

import { createRequest } from "@/lib/hub";
import { getMemberSession } from "@/lib/member-session";

export type State = { error?: string; message?: string };

export async function requestBookAction(_prev: State, formData: FormData): Promise<State> {
  // Anti-spam tanpa captcha: kolom jebakan (honeypot) harus kosong, dan formulir tidak boleh dikirim < 3 detik setelah dimuat.
  const t0 = Number(formData.get("_t"));
  if (String(formData.get("website") ?? "") !== "" || !Number.isFinite(t0) || Date.now() - t0 < 3000) {
    return { message: "Terima kasih! Usulanmu tercatat dan akan ditinjau pustakawan. 🙏" };
  }
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Judul buku wajib diisi." };
  const memberId = (await getMemberSession()) ?? undefined;
  const r = await createRequest({
    title,
    author: String(formData.get("author") ?? "").trim() || undefined,
    isbn: String(formData.get("isbn") ?? "").trim() || undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
    memberId,
    requesterName: memberId ? undefined : String(formData.get("requesterName") ?? "").trim() || undefined,
    contact: memberId ? undefined : String(formData.get("contact") ?? "").trim() || undefined,
  });
  if (r.error) return { error: r.error };
  return { message: "Terima kasih! Usulanmu tercatat dan akan ditinjau pustakawan. 🙏" };
}
