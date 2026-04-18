import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Store } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuth, type SignupRole } from "@/lib/auth";
import { ThemeSegment } from "@/components/ThemeSegment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SIGNUP_ROLE: SignupRole = "OWNER";

export function SignupPage() {
  const { user, signUp, configured } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) void navigate({ to: "/" });
  }, [user, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await signUp(email, password, fullName, SIGNUP_ROLE);
      toast.success("Account created. Check your email to confirm, then sign in.");
      void navigate({ to: "/login" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row dark:bg-zinc-950">
      <div className="relative hidden flex-1 flex-col justify-between bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 p-10 text-white lg:flex">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">
            SC
          </div>
          <h2 className="mt-10 max-w-md text-3xl font-semibold leading-tight">
            Get your shop verified and start accepting payments.
          </h2>
          <p className="mt-4 max-w-sm text-sm text-emerald-100">
            Create your owner account, finish KYC, and your store goes live.
          </p>
        </div>
        <p className="text-xs text-emerald-200">© {new Date().getFullYear()} ScanPay</p>
      </div>

      <div className="relative flex flex-1 flex-col justify-center px-6 py-12 sm:px-10 lg:px-16">
        <div className="absolute right-4 top-4 sm:right-10 lg:right-16">
          <ThemeSegment />
        </div>
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Create account</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            We'll email you a confirmation link.
          </p>

          {!configured ? (
            <div className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Supabase is not configured. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your <code>.env</code> file.
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label>Account type</Label>
              <div className="flex items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  <Store className="h-4 w-4" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Shop owner
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Manage stores, products, and KYC. To shop instead, use the piNgo mobile app.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-600/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {SIGNUP_ROLE}
                </span>
              </div>
              <input type="hidden" name="role" value={SIGNUP_ROLE} readOnly />
            </div>
            <div className="space-y-2">
              <Label htmlFor="full-name">Full name</Label>
              <Input
                id="full-name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={busy}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                minLength={8}
                required
              />
              <p className="text-xs text-zinc-500">Minimum 8 characters.</p>
            </div>
            <Button type="submit" className="w-full" disabled={busy || !configured}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" />
                  Creating…
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-violet-600 hover:underline dark:text-violet-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
