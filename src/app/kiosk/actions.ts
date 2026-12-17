"use server";

import { kioskCall } from "@/lib/hub";

// Kiosk self-checkout: publik, tapi SETIAP panggilan memverifikasi nomor anggota + PIN di hub
// (dibatasi laju). Hanya op status/checkout/renew yang diteruskan — tidak ada aksi staf.
export async function kioskAction(memberCode: string, pin: string, op: "status" | "checkout" | "renew", arg?: string) {
  try {
    return await kioskCall({
      memberCode, pin, op,
      ...(op === "checkout" ? { barcode: arg } : {}),
      ...(op === "renew" ? { loanId: arg } : {}),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
}
