// basePath aktif (untuk redirect() yang tidak otomatis memakai basePath Next).
// Harus sama dengan APP_BASE_PATH saat build & runtime.
export const BASE_PATH = process.env.APP_BASE_PATH || "";
export const path = (p: string) => `${BASE_PATH}${p}`;
