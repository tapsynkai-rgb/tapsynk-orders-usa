import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PackageCheck } from "lucide-react";
import { isFulfillmentAdminEmail, isSupabaseConfigured } from "@/lib/env";
import { getUser } from "@/lib/supabase/server";
import { signIn } from "./actions";
import { SignInButton } from "./SignInButton";

export const metadata: Metadata = { title: "Staff sign-in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const configured = isSupabaseConfigured();
  const { error } = await searchParams;
  if (configured) {
    const { user } = await getUser();
    if (isFulfillmentAdminEmail(user?.email)) redirect("/orders");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[#f8fafc] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <div className="flex items-center gap-2.5 text-sm font-bold text-slate-700">
          <span className="grid size-9 place-items-center rounded-lg bg-[#4934ad] text-white"><PackageCheck aria-hidden="true" size={19} /></span>
          TapSynk India
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">Orders staff sign-in</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Use your TapSynk fulfillment account to open the order queue.</p>
        {!configured ? (
          <p role="alert" className="mt-6 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The Orders app needs its Supabase and staff settings.</p>
        ) : (
          <form action={signIn} className="mt-6 grid gap-4">
            {error === "sign-in" && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not sign in. Check your credentials and fulfillment access.</p>}
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">Email
              <input name="email" type="email" autoComplete="username" required maxLength={254}
                className="min-h-11 rounded-lg border border-slate-300 px-3 font-normal focus-visible:outline-2 focus-visible:outline-violet-600" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">Password
              <input name="password" type="password" autoComplete="current-password" required maxLength={512}
                className="min-h-11 rounded-lg border border-slate-300 px-3 font-normal focus-visible:outline-2 focus-visible:outline-violet-600" />
            </label>
            <SignInButton />
          </form>
        )}
      </section>
    </main>
  );
}
