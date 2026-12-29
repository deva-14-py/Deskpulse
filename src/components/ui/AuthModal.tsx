"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ExternalLink } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { AuthForm } from "./AuthForm";

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, continueAsGuest } = useApp();

  useEffect(() => {
    if (!authModalOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") continueAsGuest();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [authModalOpen, continueAsGuest]);

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="no-print fixed inset-0 z-[110] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAuthModalOpen(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#111116]/95"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/70 px-4 py-2.5 dark:border-white/[0.06]">
              <Link
                href="/login"
                onClick={() => setAuthModalOpen(false)}
                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-zinc-400 transition-colors hover:text-indigo-500"
              >
                Open full sign-in page
                <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                onClick={continueAsGuest}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
                aria-label="Continue as guest"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <AuthForm
              compact
              onSuccess={() => setAuthModalOpen(false)}
              onContinueGuest={continueAsGuest}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
