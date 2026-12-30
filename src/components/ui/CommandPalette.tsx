"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  LayoutDashboard,
  Inbox,
  Kanban,
  Radar,
  FileText,
  ReceiptText,
  Sparkles,
  Settings,
  Zap,
  Mic,
  Sun,
  Moon,
  ArrowRight,
  RotateCcw,
  CloudUpload,
  LogIn,
  LogOut,
  Compass,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { SIMULATOR_SCENARIOS } from "@/data/seed";
import type { ModuleId } from "@/types";

interface CommandAction {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setQuickAIOpen,
    setActiveModule,
    triggerSimulatedEnquiry,
    resetAllData,
    setSelectedEnquiryId,
    authUser,
    setAuthModalOpen,
    syncLocalToAccount,
    signOut,
    demoTourActive,
    startDemoTour,
    exitDemoTour,
    state,
  } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!commandOpen) setQuery("");
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [commandOpen, setCommandOpen]);

  const actions = useMemo<CommandAction[]>(() => {
    const go = (id: ModuleId) => () => {
      setActiveModule(id);
      setCommandOpen(false);
    };
    const scenario = SIMULATOR_SCENARIOS[0];
    return [
      { id: "nav-overview", label: "Overview / Morning Brief", group: "Navigate", hint: "G O", icon: <LayoutDashboard className="h-4 w-4" />, run: go("overview") },
      { id: "nav-inbox", label: "Unified AI Inbox", group: "Navigate", hint: "G I", icon: <Inbox className="h-4 w-4" />, run: go("inbox") },
      { id: "nav-pipeline", label: "Lead CRM Pipeline", group: "Navigate", hint: "CRM", icon: <Kanban className="h-4 w-4" />, run: go("pipeline") },
      { id: "nav-followup", label: "Follow-Up Radar", group: "Navigate", hint: "G F", icon: <Radar className="h-4 w-4" />, run: go("followup") },
      { id: "nav-invoices", label: "Quick Quote / Invoice Maker", group: "Navigate", hint: "G Q", icon: <FileText className="h-4 w-4" />, run: go("invoices") },
      { id: "nav-expenses", label: "Expenses & Bill Photo Scanner", group: "Navigate", hint: "Bills", icon: <ReceiptText className="h-4 w-4" />, run: go("expenses") },
      { id: "nav-studio", label: "Review & Marketing Studio", group: "Navigate", hint: "G S", icon: <Sparkles className="h-4 w-4" />, run: go("studio") },
      { id: "nav-brain", label: "Business Brain (Settings)", group: "Navigate", hint: "G B", icon: <Settings className="h-4 w-4" />, run: go("brain") },
      {
        id: "act-tour",
        label: demoTourActive ? "Exit Demo Tour Mode" : "Try Interactive Demo Tour",
        group: "Quick Actions",
        hint: "Guided",
        icon: <Compass className="h-4 w-4 text-purple-400" />,
        run: () => {
          setCommandOpen(false);
          if (demoTourActive) {
            exitDemoTour(false);
          } else {
            startDemoTour();
          }
        },
      },
      {
        id: "act-quick-ai",
        label: "Open Quick AI Voice / Text Bar",
        group: "Quick Actions",
        hint: "Ctrl+J",
        icon: <Mic className="h-4 w-4 text-indigo-400" />,
        run: () => {
          setCommandOpen(false);
          setQuickAIOpen(true);
        },
      },
      {
        id: "act-sim",
        label: "Trigger New Simulated Enquiry",
        group: "Quick Actions",
        hint: "AI Demo",
        icon: <Zap className="h-4 w-4 text-indigo-400" />,
        run: () => {
          setCommandOpen(false);
          const pick =
            SIMULATOR_SCENARIOS[Math.floor(Math.random() * SIMULATOR_SCENARIOS.length)] ?? scenario;
          void triggerSimulatedEnquiry(pick);
        },
      },
      {
        id: "act-theme",
        label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`,
        group: "Quick Actions",
        icon: theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
        run: () => {
          toggleTheme();
          setCommandOpen(false);
        },
      },
      {
        id: "act-cloud",
        label: authUser ? "Sync Local Data to Cloud Account" : "Sign In / Cloud Sync",
        group: "Account & Cloud",
        hint: authUser ? "Supabase" : "Auth",
        icon: authUser ? (
          <CloudUpload className="h-4 w-4 text-emerald-400" />
        ) : (
          <LogIn className="h-4 w-4 text-indigo-400" />
        ),
        run: () => {
          setCommandOpen(false);
          if (authUser) {
            void syncLocalToAccount();
          } else {
            setAuthModalOpen(true);
          }
        },
      },
      ...(authUser
        ? [
            {
              id: "act-signout",
              label: "Sign Out to Guest / Local Mode",
              group: "Account & Cloud",
              icon: <LogOut className="h-4 w-4 text-rose-400" />,
              run: () => {
                setCommandOpen(false);
                void signOut();
              },
            },
          ]
        : []),
      {
        id: "act-reset",
        label: "Reset Demo Workspace Data",
        group: "Quick Actions",
        icon: <RotateCcw className="h-4 w-4" />,
        run: () => {
          resetAllData();
          setCommandOpen(false);
        },
      },
      ...state.enquiries.slice(0, 4).map((enq) => ({
        id: `enq-${enq.id}`,
        label: `${enq.customerName} — ${enq.extracted.service}`,
        group: "Recent Enquiries",
        hint: enq.channel,
        icon: <Inbox className="h-4 w-4 text-emerald-400" />,
        run: () => {
          setSelectedEnquiryId(enq.id);
          setActiveModule("inbox");
          setCommandOpen(false);
        },
      })),
    ];
  }, [authUser, demoTourActive, exitDemoTour, resetAllData, setActiveModule, setAuthModalOpen, setCommandOpen, setQuickAIOpen, setSelectedEnquiryId, signOut, startDemoTour, state.enquiries, syncLocalToAccount, theme, toggleTheme, triggerSimulatedEnquiry]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  const groups = useMemo(() => {
    const map = new Map<string, CommandAction[]>();
    for (const item of filtered) {
      map.set(item.group, [...(map.get(item.group) ?? []), item]);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <div className="no-print fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setCommandOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#111116]/95"
          >
            <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3.5 dark:border-white/[0.07]">
              <Search className="h-4 w-4 text-zinc-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search modules, trigger AI enquiry, jump to lead..."
                className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
              />
              <kbd className="rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400">
                ESC
              </kbd>
            </div>
            <div className="max-h-[360px] overflow-y-auto p-2">
              {groups.length === 0 ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                  No matching commands found.
                </p>
              ) : (
                groups.map(([group, items]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      {group}
                    </p>
                    {items.map((item) => (
                      <button
                        key={item.id}
                        onClick={item.run}
                        className="group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className="text-zinc-400 transition-colors group-hover:text-indigo-500">
                            {item.icon}
                          </span>
                          <span className="truncate text-[13px] font-medium">{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11px] text-zinc-400">
                          {item.hint && <span className="font-mono">{item.hint}</span>}
                          <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                        </span>
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
