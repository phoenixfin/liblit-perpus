import "server-only";
import { cookies } from "next/headers";
import { LOCALES, makeT, type Locale, type TFn } from "./dict";

export { LOCALES, makeT, bundle, type Locale, type TFn, type Key } from "./dict";
export const LANG_COOKIE = "lang";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return (LOCALES as readonly string[]).includes(v ?? "") ? (v as Locale) : "id";
}

export async function getT(): Promise<TFn> {
  return makeT(await getLocale());
}
