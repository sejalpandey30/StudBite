"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Flame, MailCheck, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("aarav.sharma@nitcampus.edu.in");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setOtpSent(true);
      showToast("Verification link sent to your college email!");
      return;
    }

    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collegeEmail: email }),
    });
    showToast("Signed in to NIT Campus Demo network");
    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-elevated sm:p-7">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-500 text-white">
            <Flame className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-ink">StudBite</span>
        </Link>

        <h1 className="mt-5 text-2xl font-extrabold text-ink">
          College Sign In
        </h1>
        <p className="mt-1 text-sm text-muted">
          Sign in with your verified campus email to join hostel demand bubbles.
        </p>

        {otpSent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-bold">
              <MailCheck className="h-4 w-4 text-emerald-700" />
              Check your college inbox
            </p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              We sent a one-click sign-in link to <strong>{email}</strong>.
              Clicking it verifies your campus identity and opens your feed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-700">
                College Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@nitcampus.edu.in"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
              />
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Verified domain check: @nitcampus.edu.in
              </p>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-saffron-600 disabled:opacity-60"
            >
              {loading ? "Sending / Entering..." : "Continue to StudBite"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-muted">
          Need to set your hostel zone &amp; budget?{" "}
          <Link href="/register" className="font-semibold text-saffron-600">
            Configure student profile
          </Link>
        </p>
      </div>
    </div>
  );
}
