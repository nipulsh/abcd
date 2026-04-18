import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth";
import { ThemeSegment } from "@/components/ThemeSegment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginPage() {
  const { user, signIn, sendPasswordReset, configured } = useAuth();
  const navigate = useNavigate();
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
      await signIn(email, password);
      toast.success("Welcome back");
      void navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  async function onForgot() {
    try {
      await sendPasswordReset(email);
      toast.success("Reset email sent. Check your inbox.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reset email");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row dark:bg-zinc-950">
      <div className="relative hidden flex-1 flex-col justify-between bg-gradient-to-br from-violet-600 via-violet-700 to-indigo-900 p-10 text-white lg:flex">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">
            SC
          </div>
          <h2 className="mt-10 max-w-md text-3xl font-semibold leading-tight">
            ScanPay — onboard your shop in minutes.
          </h2>
          <p className="mt-4 max-w-sm text-sm text-violet-100">
            Sign in to manage your store, run KYC verification, and connect payouts.
          </p>
        </div>
        <p className="text-xs text-violet-200">© {new Date().getFullYear()} ScanPay</p>
      </div>

      <div className="relative flex flex-1 flex-col justify-center px-6 py-12 sm:px-10 lg:px-16">
        <div className="absolute right-4 top-4 sm:right-10 lg:right-16">
          <ThemeSegment />
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600 text-sm font-bold text-white">
              SC
            </div>
            <h1 className="mt-4 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Admin Console</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Sign in to continue</p>
          </div>

          <div className="hidden lg:block">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Sign in</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Use your shop owner account</p>
          </div>

          {!configured ? (
            <div className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Supabase is not configured. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your <code>.env</code> file.
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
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
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => void onForgot()}
                  className="text-xs text-violet-600 hover:underline dark:text-violet-400"
                >
                  Forgot?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy || !configured}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
            New here?{" "}
            <Link to="/signup" className="font-medium text-violet-600 hover:underline dark:text-violet-400">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
