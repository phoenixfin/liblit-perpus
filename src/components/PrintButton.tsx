"use client";
export function PrintButton({ label = "Cetak 🖨️" }: { label?: string }) {
  return <button type="button" onClick={() => window.print()} className="btn-primary no-print">{label}</button>;
}
