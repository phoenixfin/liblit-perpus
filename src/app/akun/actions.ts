"use server";

import { revalidatePath } from "next/cache";
import { memberLogin, circulate, addReview, getMyLists, myListsCall, type MyList } from "@/lib/hub";
import { setMemberSession, clearMemberSession, getMemberSession } from "@/lib/member-session";

export type State = { error?: string };

export async function loginAction(_prev: State, formData: FormData): Promise<State> {
  const memberCode = String(formData.get("memberCode") ?? "").trim();
  const pin = String(formData.get("pin") ?? "");
  const r = await memberLogin(memberCode, pin);
  if (r.error || !r.memberId) return { error: r.error || "Gagal masuk." };
  await setMemberSession(r.memberId);
  revalidatePath("/akun");
  return {};
}

export async function logoutAction() {
  await clearMemberSession();
  revalidatePath("/akun");
}

// Reservasi mandiri oleh anggota (self-service ala Libib) dari halaman detail.
export async function reserveOwnAction(biblioId: string): Promise<{ ok?: boolean; error?: string }> {
  const memberId = await getMemberSession();
  if (!memberId) return { error: "Masuk dulu ke akun anggotamu untuk memesan." };
  const r = await circulate({ action: "reserve", memberId, biblioId });
  if (r.error) return { error: r.error };
  return { ok: true };
}

// Perpanjang mandiri oleh anggota yang login.
export async function renewOwnAction(loanId: string): Promise<{ ok?: boolean; error?: string; dueDate?: string }> {
  const memberId = await getMemberSession();
  if (!memberId) return { error: "Sesi berakhir, masuk lagi." };
  const r = await circulate({ action: "renew", memberId, loanId });
  if (r.error) return { error: r.error };
  revalidatePath("/akun");
  return { ok: true, dueDate: r.dueDate };
}

// Ulasan & rating oleh anggota yang login.
export async function reviewAction(biblioId: string, rating: number | null, body: string): Promise<{ ok?: boolean; error?: string }> {
  const memberId = await getMemberSession();
  if (!memberId) return { error: "Masuk dulu untuk memberi ulasan." };
  const r = await addReview({ biblioId, memberId, rating, body });
  if (r.error) return { error: r.error };
  revalidatePath(`/buku/${biblioId}`);
  return { ok: true };
}

// ---------- Daftar bacaan pribadi ----------
export async function loadMyListsAction(biblioId: string): Promise<{ lists?: MyList[]; error?: string }> {
  const memberId = await getMemberSession();
  if (!memberId) return { error: "Masuk dulu." };
  try { return { lists: (await getMyLists(memberId, biblioId)).lists }; } catch (e) { return { error: (e as Error).message }; }
}
export async function myListAction(op: "create" | "del" | "add" | "remove", p: { listId?: string; title?: string; biblioId?: string }): Promise<{ ok?: boolean; id?: string; error?: string }> {
  const memberId = await getMemberSession();
  if (!memberId) return { error: "Masuk dulu." };
  try {
    const r = await myListsCall({ op, memberId, ...p });
    revalidatePath("/akun");
    return r.error ? { error: r.error } : { ok: true, id: r.id };
  } catch (e) { return { error: (e as Error).message }; }
}
