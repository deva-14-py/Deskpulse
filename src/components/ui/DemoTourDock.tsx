"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Settings,
  Inbox,
  Kanban,
  ReceiptText,
  FileText,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { DEMO_TOUR_STEPS } from "@/config/tour";
import { cn } from "@/lib/utils";
import type { ModuleId } from "@/types";

const STEP_ICONS: Partial<Record<ModuleId, React.ComponentType<{ className?: string }>>> = {
  brain: Settings,
  inbox: Inbox,
  pipeline: Kanban,
  expenses: ReceiptText,
  invoices: FileText,
  studio: Sparkles,
};

export function DemoTourDock() {
  const {
    demoTourActive,
    tourStepIndex,
    tourCardExpanded,
    nextTourStep,
    prevTourStep,
    exitDemoTour,
  } = useApp();

  const step = DEMO_TOUR_STEPS[tourStepIndex] ?? DEMO_TOUR_STEPS[0];
  const total = DEMO_TOUR_STEPS.length;
  const isFirst = tourStepIndex === 0;
  const isLast = tourStepIndex >= total - 1;
  const progressPct = Math.round(((tourStepIndex + 1) / total) * 100);
  const Icon = STEP_ICONS[step.id] ?? Sparkles;

  return (
    <AnimatePresence>
      {demoTourActive && tourCardExpanded && (
        <div className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-[85] flex justify-center px-4">
          {/* Gradient border shell (purple/fuchsia/indigo in dark mode, forest green in light mode) */}
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 28, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={cn(
              "pointer-events-auto w-full max-w-2xl rounded-2xl p-[1px]",
              "bg-emerald-800/40 shadow-[0_16px_48px_-14px_rgba(6,78,59,0.28)]",
              "dark:bg-gradient-to-r dark:from-purple-500/60 dark:via-fuchsia-500/40 dark:to-indigo-500/60 dark:shadow-[0_16px_55px_-12px_rgba(168,85,247,0.48)]"
            )}
          >
            <div
              className={cn(
                "relative overflow-hidden rounded-[15px] p-4 sm:p-5 backdrop-blur-xl",
                "bg-white/90 text-zinc-900",
                "dark:bg-[#0b0b12]/90 dark:text-zinc-100"
              )}
            >
              {/* Subtle ambient top sheen */}
              <div
                className={cn(
                  "pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl",
                  "bg-emerald-700/12 dark:bg-purple-500/20"
                )}
              />

              {/* Top XP Progress Bar & Counter */}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-wide",
                      "border-emerald-800/30 bg-emerald-800/10 text-emerald-900",
                      "dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-200"
                    )}
                  >
                    Step {tourStepIndex + 1} of {total}
                  </span>
                  <span className="hidden font-mono text-[10.5px] text-zinc-500 sm:inline dark:text-zinc-400">
                    {step.badge}
                  </span>
                </div>

                <button
                  onClick={() => exitDemoTour(false)}
                  aria-label="Skip Demo Tour"
                  className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Animated XP Bar */}
              <div className="relative z-10 mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-900/10 dark:bg-white/[0.08]">
                <motion.div
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  className={cn(
                    "h-full rounded-full",
                    "bg-gradient-to-r from-emerald-800 to-emerald-600",
                    "dark:from-purple-500 dark:via-fuchsia-400 dark:to-indigo-400"
                  )}
                />
              </div>

              {/* Content Body */}
              <div className="relative z-10 mt-4 flex items-start gap-3.5">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm",
                    "border-emerald-800/25 bg-emerald-800/10 text-emerald-800",
                    "dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-200"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold tracking-tight text-zinc-900 sm:text-[15px] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 sm:text-[12.5px] dark:text-zinc-300">
                    {step.description}
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-3 dark:border-white/[0.07]">
                <div className="flex items-center gap-2">
                  <button
                    onClick={prevTourStep}
                    disabled={isFirst}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.09]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    onClick={() => exitDemoTour(false)}
                    className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  >
                    Skip Tour
                  </button>
                </div>

                <button
                  onClick={nextTourStep}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all active:scale-[0.98]",
                    "bg-emerald-800 shadow-lg shadow-emerald-900/20 hover:bg-emerald-900",
                    "dark:bg-gradient-to-r dark:from-purple-600 dark:via-fuchsia-600 dark:to-indigo-600 dark:shadow-[0_0_24px_-4px_rgba(168,85,247,0.75)] dark:hover:brightness-110"
                  )}
                >
                  {isLast ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Finish &amp; Start Building
                    </>
                  ) : (
                    <>
                      Next Feature
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
