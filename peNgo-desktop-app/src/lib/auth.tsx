import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { supabase, SUPABASE_CONFIGURED } from "@/lib/supabase";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
};

/**
 * Role written into the `User` table on signup.
 * Desktop is the shop-owner portal, so the only accepted value is `"OWNER"`
 * — but it's a parameter so the form can show it explicitly and the call site
 * has no hidden defaults.
 */
export type SignupRole = "OWNER";

type AuthContextValue = {
  user: AdminUser | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role: SignupRole,
  ) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toAdminUser(u: User | null | undefined): AdminUser | null {
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = typeof meta.full_name === "string" ? meta.full_name : "";
  const email = u.email ?? "";
  const fallback = email.includes("@") ? email.slice(0, email.indexOf("@")) : email;
  return {
    id: u.id,
    email,
    name: fullName || fallback || "Admin",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      setLoading(false);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!SUPABASE_CONFIGURED) {
      throw new Error("Supabase is not configured. Check VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.");
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) throw new Error("Enter your email and password.");
    const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
    if (error) throw new Error(error.message);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, role: SignupRole) => {
      if (!SUPABASE_CONFIGURED) {
        throw new Error("Supabase is not configured. Check VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.");
      }
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedName = fullName.trim();
      if (!trimmedEmail || password.length < 8) {
        throw new Error("Email and a password (min 8 characters) are required.");
      }
      if (role !== "OWNER") {
        throw new Error("Desktop signup only supports the OWNER role.");
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { data: { full_name: trimmedName, role } },
      });
      if (error) throw new Error(error.message);

      const newUser = data.user;
      if (newUser) {
        const { error: insertError } = await supabase.from("User").insert({
          id: newUser.id,
          email: trimmedEmail,
          name: trimmedName || null,
          role,
        });
        if (insertError && insertError.code !== "23505") {
          console.warn("[auth] failed to insert User profile row:", insertError.message);
        }
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (!SUPABASE_CONFIGURED) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!SUPABASE_CONFIGURED) {
      throw new Error("Supabase is not configured.");
    }
    const trimmed = email.trim();
    if (!trimmed) throw new Error("Enter your email first.");
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed);
    if (error) throw new Error(error.message);
  }, []);

  const user = useMemo(() => toAdminUser(session?.user ?? null), [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      configured: SUPABASE_CONFIGURED,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
    }),
    [user, session, loading, signIn, signUp, signOut, sendPasswordReset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
