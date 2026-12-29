"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl",
              "bg-white/95 text-zinc-900 border-zinc-200/80 dark:bg-zinc-900/90 dark:text-zinc-100 dark:border-white/10"
            )}
          >
            <span className="mt-0.5 shrink-0">
              {t.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : t.tone === "error" ? (
                <AlertCircle className="h-4 w-4 text-rose-500" />
              ) : t.tone === "warning" ? (
                <AlertCircle className="h-4 w-4 text-amber-500" />
              ) : (
                <Info className="h-4 w-4 text-indigo-500" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {t.description}
                </p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded-md p-0.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
