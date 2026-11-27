"use client";

import { useFormStatus } from "react-dom";

export function SignInButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}
    className="min-h-11 rounded-lg bg-[#4934ad] px-4 font-semibold text-white hover:bg-[#3b2899] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:opacity-60">
    {pending ? "Signing in…" : "Sign in"}
  </button>;
}
