"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isFulfillmentAdminEmail, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const credentials = z.object({
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(512),
});

export async function signIn(form: FormData) {
  if (!isSupabaseConfigured()) redirect("/login");
  const email = form.get("email");
  const parsed = credentials.safeParse({ email: typeof email === "string" ? email.trim() : email, password: form.get("password") });
  if (!parsed.success || !isFulfillmentAdminEmail(parsed.data.email)) redirect("/login?error=sign-in");

  const auth = await createClient();
  const { data, error } = await auth.auth.signInWithPassword(parsed.data);
  if (error || !data.user || !isFulfillmentAdminEmail(data.user.email)) {
    if (data.session) await auth.auth.signOut({ scope: "local" });
    redirect("/login?error=sign-in");
  }
  redirect("/orders");
}

export async function signOut() {
  const auth = await createClient();
  const { error } = await auth.auth.signOut({ scope: "local" });
  if (error) redirect("/orders?error=sign-out");
  redirect("/login");
}
