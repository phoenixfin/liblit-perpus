import type { Metadata } from "next";
import { Kiosk } from "@/components/Kiosk";

export const metadata: Metadata = { title: "Pinjam Mandiri" };

export default function KioskPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-center text-3xl font-bold">Pinjam Mandiri 📚</h1>
      <p className="mt-1 text-center text-sm" style={{ color: "var(--muted)" }}>Masuk dengan nomor anggota & PIN, lalu scan barcode buku yang ingin dipinjam.</p>
      <Kiosk />
    </div>
  );
}
