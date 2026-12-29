"use client";

import React, { useState } from "react";
import {
  Mail,
  Lock,
  Sparkles,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  CloudOff,
  User,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DeskPulseLogo } from "@/components/ui/BrandMarks";
import { cn } from "@/lib/utils";

type AuthMethod = "password" | "otp";
type PasswordMode = "signin" | "signup";

export function AuthForm({
  onSuccess,
  onContinueGuest,
  compact = false,
}: {
  onSuccess?: () => void;
  onContinueGuest: () => void;
  compact?: boolean;
}) {
  const configured = isSupabaseConfigured();
  const [method, setMethod] = useState<AuthMethod>("password");
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!configured) {
      setErrorMsg(
        "Supabase env vars aren't set yet. Add NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, or continue in Guest / Local Mode."
      );
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (method === "otp") {
        const redirectTo =
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setInfoMsg("Check your inbox for a one-time sign-in link!");
      } else if (passwordMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (data.session) {
          onSuccess?.();
        } else {
          setInfoMsg("Account created! Confirm your email link, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onSuccess?.();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("w-full", compact ? "p-5" : "p-6 sm:p-7")}>
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center">
        <DeskPulseLogo className="h-10 w-10 shadow-lg shadow-indigo-500/20" />
        <h1 className="mt-3 text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
          Welcome to {APP_CONFIG.name}
        </h1>
        <p className="mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
          Sign in to sync your Business Brain, Inbox, CRM Pipeline, Quotes &amp; Expenses across devices.
        </p>
      </div>

      {/* Method Switcher */}
      <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-white/[0.08] dark:bg-white/[0.04]">
        <button
          type="button"
          onClick={() => {
            setMethod("password");
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={cn(
            "rounded-lg py-1.5 text-xs font-medium transition-colors",
            method === "password"
              ? "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.12] dark:text-white"
              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          )}
        >
          Email &amp; Password
        </button>
        <button
          type="button"
          onClick={() => {
            setMethod("otp");
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={cn(
            "rounded-lg py-1.5 text-xs font-medium transition-colors",
            method === "otp"
              ? "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.12] dark:text-white"
              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          )}
        >
          Magic Link / OTP
        </button>
      </div>

      {/* Supabase Not Configured Notice */}
      {!configured && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
          <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div>
            <p className="font-semibold">Cloud auth not configured yet</p>
            <p className="mt-0.5 opacity-90">
              Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code className="font-mono">.env.local</code> to enable sync — or explore immediately in Guest Mode below.
            </p>
          </div>
        </div>
      )}

      {/* Auth Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Work Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@yourbusiness.com"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100"
            />
          </div>
        </div>

        {method === "password" && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Password
              </label>
              <button
                type="button"
                onClick={() =>
                  setPasswordMode((m) => (m === "signin" ? "signup" : "signin"))
                }
                className="text-[10.5px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {passwordMode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={passwordMode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/10 transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {loading ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {loading
            ? "Please wait..."
            : method === "otp"
            ? "Send One-Time Magic Link"
            : passwordMode === "signup"
            ? "Create Cloud Account"
            : "Sign In to Cloud Workspace"}
        </button>
      </form>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-zinc-200 dark:bg-white/[0.08]" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          or
        </span>
        <span className="h-px flex-1 bg-zinc-200 dark:bg-white/[0.08]" />
      </div>

      {/* Guest / Local Mode CTA */}
      <button
        type="button"
        onClick={onContinueGuest}
        className="group inline-flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 transition-all hover:border-indigo-500/40 hover:bg-indigo-500/[0.04] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-indigo-500/40"
      >
        <span className="inline-flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-emerald-500" />
          Continue in Guest / Local Mode
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
      </button>
      <p className="mt-2 text-center text-[10px] text-zinc-400">
        Guest Mode saves everything locally in your browser. Sync anytime later!
      </p>
    </div>
  );
}
