"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sun, Moon, ArrowLeft } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useApp } from "@/components/providers/AppProvider";
import { AuthForm } from "@/components/ui/AuthForm";

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { continueAsGuest, setAuthModalOpen } = useApp();

  const handleSuccess = () => {
    setAuthModalOpen(false);
    router.push("/");
  };

  const handleGuest = () => {
    continueAsGuest();
    router.push("/");
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F6F6F9] px-4 py-10 text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Ambient Radial Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[220px] left-[20%] h-[500px] w-[680px] rounded-full bg-indigo-500/[0.11] blur-[120px] dark:bg-indigo-500/[0.16]" />
        <div className="absolute bottom-[-180px] right-[10%] h-[420px] w-[420px] rounded-full bg-emerald-500/[0.08] blur-[120px]" />
      </div>

      {/* Top Bar */}
      <div className="fixed left-4 right-4 top-4 z-10 flex items-center justify-between sm:left-6 sm:right-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-600 backdrop-blur-xl transition-colors hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {APP_CONFIG.name}
        </Link>
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/80 text-zinc-600 backdrop-blur-xl transition-colors hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="bento-card relative z-10 w-full max-w-md overflow-hidden"
      >
        <AuthForm onSuccess={handleSuccess} onContinueGuest={handleGuest} />
      </motion.div>

      <p className="relative z-10 mt-6 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
        {APP_CONFIG.name} · Local-First + Supabase Cloud Sync
      </p>
    </div>
  );
}
