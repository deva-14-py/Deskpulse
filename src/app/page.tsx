"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import { OverviewModule } from "@/components/modules/OverviewModule";
import { InboxModule } from "@/components/modules/InboxModule";
import { PipelineModule } from "@/components/modules/PipelineModule";
import { FollowUpModule } from "@/components/modules/FollowUpModule";
import { InvoiceModule } from "@/components/modules/InvoiceModule";
import { ExpensesModule } from "@/components/modules/ExpensesModule";
import { StudioModule } from "@/components/modules/StudioModule";
import { BrainModule } from "@/components/modules/BrainModule";

export default function HomePage() {
  const { activeModule, hydrated } = useApp();

  const renderModule = () => {
    switch (activeModule) {
      case "overview":
        return <OverviewModule />;
      case "inbox":
        return <InboxModule />;
      case "pipeline":
        return <PipelineModule />;
      case "followup":
        return <FollowUpModule />;
      case "invoices":
        return <InvoiceModule />;
      case "expenses":
        return <ExpensesModule />;
      case "studio":
        return <StudioModule />;
      case "brain":
        return <BrainModule />;
    }
  };

  return (
    <AppShell>
      {hydrated ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeModule}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderModule()}
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="space-y-4">
          <div className="h-12 w-64 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-white/[0.05]" />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bento-card h-28 animate-pulse"
              />
            ))}
          </div>
          <div className="bento-card h-[340px] animate-pulse" />
        </div>
      )}
    </AppShell>
  );
}
