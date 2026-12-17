"use client";

import { createContext, useContext, useMemo } from "react";
import { makeT, type Locale, type TFn } from "@/lib/dict";

// Komponen klien memakai useT() — bahasa diteruskan dari server (cookie) lewat provider di layout.
const Ctx = createContext<Locale>("id");

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}

export function useT(): TFn {
  const l = useContext(Ctx);
  return useMemo(() => makeT(l), [l]);
}
