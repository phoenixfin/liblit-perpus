"use client";

import { useActionState } from "react";
import type { State } from "@/app/kelola/actions";

// Form generik ber-state (untuk aksi Kelola): menampilkan error/sukses inline.
export function StateForm({
  action,
  children,
  submit = "Simpan",
}: {
  action: (prev: State, fd: FormData) => Promise<State>;
  children: React.ReactNode;
  submit?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4">
      {children}
      {state.error && (
        <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
        {pending ? "Menyimpan…" : submit}
      </button>
    </form>
  );
}
