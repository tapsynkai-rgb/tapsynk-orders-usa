import "server-only";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Missing Orders environment variable " + name);
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
};

export const ordersCookieOptions = {
  name: "tapsynk-orders-usa-auth",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
export const TAPSYNK_PROFILE_TABLE = process.env.TAPSYNK_PROFILE_TABLE === "tapsynk_profiles" ? "tapsynk_profiles" : "profiles";

export function publicProfileOrigin() {
  const site = new URL(required("TAPSYNK_CARD_PROFILE_ORIGIN"));
  if (site.protocol !== "https:" && !(site.protocol === "http:" && site.hostname === "localhost")) {
    throw new Error("Use an HTTPS public profile origin.");
  }
  return site.origin;
}

const staff = new Set((process.env.ORDERS_STAFF_EMAILS ?? "").split(",")
  .map((email) => email.trim().toLowerCase()).filter(Boolean));

export function isFulfillmentAdminEmail(email: string | null | undefined) {
  return Boolean(email && staff.has(email.trim().toLowerCase()));
}

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.TAPSYNK_CARD_PROFILE_ORIGIN && staff.size);
}
