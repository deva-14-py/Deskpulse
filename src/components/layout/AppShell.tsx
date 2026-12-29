"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Inbox,
  Kanban,
  Radar,
  FileText,
  ReceiptText,
  Sparkles,
  Settings,
  Sun,
  Moon,
  Search,
  Mic,
  PanelLeftClose,
  PanelLeft,
  Menu,
  X,
  Cloud,
  CloudUpload,
  LogIn,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { useApp } from "@/components/providers/AppProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { DeskPulseLogo } from "@/components/ui/BrandMarks";
import { LiveAIStatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import type { ModuleId } from "@/types";

interface NavItem {
  id: ModuleId;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", short: "Brief", icon: LayoutDashboard },
  { id: "inbox", label: "AI Inbox", short: "Inbox", icon: Inbox },
  { id: "pipeline", label: "Pipeline", short: "CRM", icon: Kanban },
  { id: "followup", label: "Follow-Up Radar", short: "Radar", icon: Radar },
  { id: "invoices", label: "Quotes & Invoices", short: "Quotes", icon: FileText },
  { id: "expenses", label: "Expenses", short: "Bills", icon: ReceiptText },
  { id: "studio", label: "Review & Marketing", short: "Studio", icon: Sparkles },
  { id: "brain", label: "Business Brain", short: "Brain", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeModule,
    setActiveModule,
    stats,
    aiStage,
    aiStatus,
    setCommandOpen,
    setQuickAIOpen,
    authUser,
    setAuthModalOpen,
    cloudSyncStatus,
    syncLocalToAccount,
    signOut,
    state,
  } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const badgeCount = (id: ModuleId): number | null => {
    if (id === "inbox" && stats.unreadCount > 0) return stats.unreadCount;
    if (id === "pipeline" && stats.pipelineCount > 0) return stats.pipelineCount;
    if (id === "followup" && stats.coldFollowUpCount > 0) return stats.coldFollowUpCount;
    return null;
  };

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Row */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-zinc-200/80 px-3.5 dark:border-white/[0.06]",
          collapsed && !isMobile ? "justify-center" : "justify-between"
        )}
      >
        <button
          onClick={() => {
            setActiveModule("overview");
            if (isMobile) setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 overflow-hidden text-left"
        >
          <DeskPulseLogo className="h-7 w-7 shrink-0" />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold tracking-tight text-zinc-900 dark:text-white">
                {APP_CONFIG.name}
              </p>
              <p className="truncate font-mono text-[9.5px] uppercase tracking-wider text-zinc-400">
                AI Command Center
              </p>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="hidden rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 lg:inline-flex dark:hover:bg-white/10 dark:hover:text-zinc-200"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand Trigger When Collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center pt-3">
          <button
            onClick={() => setCollapsed(false)}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            aria-label="Expand sidebar"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 p-2.5">
        {(!collapsed || isMobile) && (
          <p className="px-2.5 pb-1.5 pt-2 font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-400">
            Workspace
          </p>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const count = badgeCount(item.id);

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveModule(item.id);
                if (isMobile) setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                "group relative flex w-full items-center rounded-xl text-left text-[13px] font-medium transition-colors",
                collapsed && !isMobile ? "justify-center p-2.5" : "justify-between px-3 py-2",
                isActive
                  ? "text-zinc-900 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={isMobile ? "mobileActiveNav" : "desktopActiveNav"}
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-xl border border-zinc-200/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-white/[0.07]"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5 truncate">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive
                      ? "text-indigo-500 dark:text-indigo-400"
                      : "text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200"
                  )}
                />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </span>

              {count !== null && (!collapsed || isMobile) && (
                <span
                  className={cn(
                    "relative z-10 flex h-4.5 min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-semibold",
                    item.id === "followup"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                  )}
                >
                  {count}
                </span>
              )}
              {count !== null && collapsed && !isMobile && (
                <span
                  className={cn(
                    "absolute right-1.5 top-1.5 h-2 w-2 rounded-full",
                    item.id === "followup" ? "bg-amber-500" : "bg-indigo-500"
                  )}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Account & Cloud Sync Card */}
      <div className="space-y-2 border-t border-zinc-200/80 p-2.5 dark:border-white/[0.06]">
        {collapsed && !isMobile ? (
          <button
            onClick={() => (authUser ? void syncLocalToAccount() : setAuthModalOpen(true))}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 bg-zinc-50 text-zinc-600 transition-colors hover:border-indigo-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
            title={authUser ? `${authUser.email} — Synced` : "Sign In / Cloud Sync"}
          >
            {cloudSyncStatus === "saving" || cloudSyncStatus === "hydrating" ? (
              <RefreshCw className="h-4 w-4 animate-spin text-indigo-500" />
            ) : authUser ? (
              <Cloud className="h-4 w-4 text-emerald-500" />
            ) : (
              <LogIn className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        ) : (
          <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/80 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/25 to-emerald-500/25 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-200">
                {authUser
                  ? (authUser.email?.[0] ?? "U").toUpperCase()
                  : state.brain.businessName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                  {authUser ? authUser.email : state.brain.businessName}
                </p>
                <p className="flex items-center gap-1 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                  <span
                    className={cn(
                      "inline-block h-1.5 w-1.5 shrink-0 rounded-full",
                      cloudSyncStatus === "synced"
                        ? "bg-emerald-500"
                        : cloudSyncStatus === "saving" || cloudSyncStatus === "hydrating"
                        ? "animate-pulse bg-indigo-500"
                        : cloudSyncStatus === "error"
                        ? "bg-rose-500"
                        : "bg-amber-500"
                    )}
                  />
                  {authUser
                    ? cloudSyncStatus === "saving"
                      ? "Saving to cloud..."
                      : cloudSyncStatus === "hydrating"
                      ? "Loading cloud..."
                      : cloudSyncStatus === "synced"
                      ? "Cloud synced"
                      : cloudSyncStatus === "error"
                      ? "Offline fallback"
                      : "Ready to sync"
                    : "Guest · Local Mode"}
                </p>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              {authUser ? (
                <>
                  <button
                    onClick={() => void syncLocalToAccount()}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-500/12 px-2 py-1 text-[10.5px] font-medium text-indigo-600 transition-colors hover:bg-indigo-500/20 dark:text-indigo-300"
                  >
                    <CloudUpload className="h-3 w-3" />
                    Sync Local
                  </button>
                  <button
                    onClick={() => void signOut()}
                    title="Sign out"
                    className="inline-flex items-center justify-center rounded-lg border border-zinc-200 px-2 py-1 text-[10.5px] text-zinc-500 hover:text-rose-500 dark:border-white/10 dark:text-zinc-400"
                  >
                    <LogOut className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <LogIn className="h-3 w-3" />
                  Sign In / Cloud Sync
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen w-full bg-[#F6F6F9] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Ambient Radial Aura (subtle Linear/Raycast feel) */}
      <div className="no-print pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[280px] left-[22%] h-[520px] w-[720px] rounded-full bg-indigo-500/[0.07] blur-[120px] dark:bg-indigo-500/[0.11]" />
        <div className="absolute right-[-120px] top-[18%] h-[420px] w-[420px] rounded-full bg-emerald-500/[0.045] blur-[120px] dark:bg-emerald-500/[0.06]" />
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "no-print sticky top-0 z-30 hidden h-screen shrink-0 border-r border-zinc-200/80 bg-white/75 backdrop-blur-2xl transition-[width] duration-200 ease-out lg:block dark:border-white/[0.06] dark:bg-[#0C0C0F]/80",
          collapsed ? "w-[68px]" : "w-[238px]"
        )}
      >
        {navContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-[256px] border-r border-zinc-200 bg-white dark:border-white/10 dark:bg-[#0C0C0F]"
            >
              {navContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Command Header */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-zinc-200/80 bg-[#F6F6F9]/80 px-4 backdrop-blur-2xl sm:px-6 dark:border-white/[0.06] dark:bg-[#09090B]/75">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="inline-flex rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 lg:hidden dark:hover:bg-white/10"
              aria-label="Open navigation"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <button
              onClick={() => setCommandOpen(true)}
              className="group flex items-center gap-2.5 rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-1.5 text-xs text-zinc-500 shadow-sm transition-all hover:border-zinc-300 sm:w-64 md:w-72 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/[0.16]"
            >
              <Search className="h-3.5 w-3.5 text-zinc-400" />
              <span className="hidden flex-1 text-left sm:inline">Search or jump to...</span>
              <kbd className="hidden rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setQuickAIOpen(true)}
              title="Open Voice / Rough-Text Quick AI Bar (Ctrl+J)"
              className="group relative inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-600 shadow-[0_0_20px_-6px_rgba(99,102,241,0.55)] transition-all hover:border-indigo-500/60 hover:bg-indigo-500/20 dark:text-indigo-200"
            >
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Quick AI</span>
              <kbd className="hidden rounded border border-indigo-500/25 bg-indigo-500/10 px-1 py-0.5 font-mono text-[9.5px] sm:inline">
                ⌘J
              </kbd>
            </button>

            <div className="hidden sm:block">
              <LiveAIStatusBadge stage={aiStage} mode={aiStatus.mode} />
            </div>
            <div className="sm:hidden">
              <LiveAIStatusBadge stage={aiStage} mode={aiStatus.mode} compact />
            </div>

            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/80 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/[0.18] dark:hover:text-white"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Page Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-20 sm:px-6 sm:py-6 sm:pb-20">
          {children}
        </main>
      </div>

      {/* Subtle Floating Quick AI Action Trigger (Bottom Right) */}
      <button
        onClick={() => setQuickAIOpen(true)}
        className="no-print group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-white shadow-[0_8px_30px_-6px_rgba(99,102,241,0.65)] backdrop-blur-xl transition-all hover:scale-[1.03] hover:bg-indigo-600 dark:bg-indigo-600/90 dark:hover:bg-indigo-500"
        title="Open Quick AI Voice / Text Action Bar (Ctrl+J)"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
        </span>
        <Mic className="h-3.5 w-3.5" />
        <span>Quick AI</span>
        <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9.5px] text-white/90">
          Ctrl+J
        </kbd>
      </button>
    </div>
  );
}
