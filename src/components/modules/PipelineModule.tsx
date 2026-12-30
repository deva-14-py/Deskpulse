"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  FileText,
  Inbox,
  Trash2,
  X,
  TrendingUp,
  Trophy,
  Target,
  BarChart3,
  GripVertical,
  ChevronRight,
  ChevronLeft,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { ChannelBadge, TemperatureBadge } from "@/components/ui/StatusBadge";
import { CURRENCY_SYMBOLS } from "@/config/app";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";
import type { Channel, LeadTemperature, PipelineLead, PipelineStage } from "@/types";

interface ColumnDef {
  id: PipelineStage;
  title: string;
  accent: string;
  dot: string;
  ring: string;
}

const COLUMNS: ColumnDef[] = [
  {
    id: "new_enquiry",
    title: "New Enquiry",
    accent: "text-indigo-600 dark:text-indigo-300",
    dot: "bg-indigo-500",
    ring: "ring-indigo-500/40 bg-indigo-500/[0.06]",
  },
  {
    id: "quoted",
    title: "Quoted",
    accent: "text-violet-600 dark:text-violet-300",
    dot: "bg-violet-500",
    ring: "ring-violet-500/40 bg-violet-500/[0.06]",
  },
  {
    id: "follow_up",
    title: "Follow-Up",
    accent: "text-amber-600 dark:text-amber-300",
    dot: "bg-amber-500",
    ring: "ring-amber-500/40 bg-amber-500/[0.06]",
  },
  {
    id: "won",
    title: "Won",
    accent: "text-emerald-600 dark:text-emerald-300",
    dot: "bg-emerald-500",
    ring: "ring-emerald-500/40 bg-emerald-500/[0.06]",
  },
  {
    id: "lost",
    title: "Lost",
    accent: "text-zinc-500 dark:text-zinc-400",
    dot: "bg-zinc-400",
    ring: "ring-zinc-400/40 bg-zinc-500/[0.06]",
  },
];

const STAGE_ORDER: PipelineStage[] = COLUMNS.map((c) => c.id);

export function PipelineModule() {
  const {
    state,
    stats,
    addLead,
    moveLeadStage,
    deleteLead,
    openInvoiceFromDraft,
    setSelectedEnquiryId,
    setActiveModule,
    setQuickAIOpen,
    startDemoTour,
    demoTourActive,
    pushToast,
  } = useApp();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add lead form state
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [service, setService] = useState(state.brain.services[0]?.name ?? "");
  const [value, setValue] = useState(String(state.brain.services[0]?.price ?? 3800));
  const [quantity, setQuantity] = useState("1");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [temperature, setTemperature] = useState<LeadTemperature>("hot");
  const [stage, setStage] = useState<PipelineStage>("new_enquiry");
  const [notes, setNotes] = useState("");

  const sym = CURRENCY_SYMBOLS[state.brain.currency] ?? "₹";

  const leadsByStage = useMemo(() => {
    const map: Record<PipelineStage, PipelineLead[]> = {
      new_enquiry: [],
      quoted: [],
      follow_up: [],
      won: [],
      lost: [],
    };
    for (const lead of state.pipelineLeads) {
      map[lead.stage].push(lead);
    }
    return map;
  }, [state.pipelineLeads]);

  const handleDrop = (targetStage: PipelineStage) => {
    if (!draggedId) return;
    const lead = state.pipelineLeads.find((l) => l.id === draggedId);
    if (lead && lead.stage !== targetStage) {
      moveLeadStage(draggedId, targetStage);
      const label = COLUMNS.find((c) => c.id === targetStage)?.title ?? targetStage;
      pushToast({
        title: `Moved ${lead.name} to ${label}`,
        description:
          targetStage === "won"
            ? `Added ${formatCurrency(lead.value, state.brain.currency)} to Won Revenue.`
            : targetStage === "quoted"
            ? "Ready to send or refine a formal quote."
            : undefined,
        tone: targetStage === "won" ? "success" : "default",
      });
    }
    setDraggedId(null);
    setDragOverStage(null);
  };

  const handleCreateQuote = (lead: PipelineLead) => {
    const unitPrice =
      lead.quantity > 0 ? Math.round(lead.value / lead.quantity) : lead.value;
    openInvoiceFromDraft({
      docType: "quote",
      leadId: lead.id,
      enquiryId: lead.enquiryId,
      customerName: lead.name,
      customerContact: lead.contact,
      service: lead.service,
      quantity: Math.max(1, lead.quantity || 1),
      unitPrice: unitPrice || state.brain.services[0]?.price || 2500,
      notes: lead.notes,
    });
  };

  const handleStepStage = (lead: PipelineLead, dir: -1 | 1) => {
    const idx = STAGE_ORDER.indexOf(lead.stage);
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= STAGE_ORDER.length) return;
    const nextStage = STAGE_ORDER[nextIdx];
    moveLeadStage(lead.id, nextStage);
    const label = COLUMNS[nextIdx].title;
    pushToast({
      title: `${lead.name} → ${label}`,
      tone: nextStage === "won" ? "success" : "default",
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const lead = addLead({
      name: name.trim(),
      contact: contact.trim() || "+91 98200 00000",
      service: service.trim() || "Service Enquiry",
      value: Math.max(0, Number(value) || 0),
      quantity: Math.max(1, Number(quantity) || 1),
      stage,
      channel,
      temperature,
      notes: notes.trim() || undefined,
    });
    setName("");
    setContact("");
    setNotes("");
    setQuantity("1");
    setAddModalOpen(false);
    pushToast({
      title: `Added ${lead.name} to Pipeline`,
      description: formatCurrency(lead.value, state.brain.currency),
      tone: "success",
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Lead CRM Pipeline
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Drag cards across stages to sync Inbox enquiries, Quotes & Won Revenue automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setQuickAIOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-500/20 dark:text-indigo-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Voice Add (Ctrl+J)
          </button>
          <button
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Top Open Pipeline KPI Bar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total Open Pipeline",
            value: stats.openPipelineValue,
            prefix: sym,
            sub: `${stats.pipelineCount} active deals`,
            icon: TrendingUp,
            accent: "text-indigo-500 dark:text-indigo-400",
          },
          {
            label: "Won Revenue",
            value: stats.wonRevenue,
            prefix: sym,
            sub: "Synced with Revenue chart",
            icon: Trophy,
            accent: "text-emerald-500 dark:text-emerald-400",
          },
          {
            label: "Avg Open Deal",
            value: stats.avgDealValue,
            prefix: sym,
            sub: "Across open columns",
            icon: BarChart3,
            accent: "text-amber-500 dark:text-amber-400",
          },
          {
            label: "Win Rate",
            value: stats.winRate,
            suffix: "%",
            sub: "Won vs closed deals",
            icon: Target,
            accent: "text-violet-500 dark:text-violet-400",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bento-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </span>
                <Icon className={cn("h-3.5 w-3.5", kpi.accent)} />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                <AnimatedNumber
                  value={kpi.value}
                  prefix={kpi.prefix}
                  suffix={kpi.suffix}
                />
              </p>
              <p className="mt-0.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                {kpi.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Empty Workspace Callout */}
      {state.pipelineLeads.length === 0 && (
        <div className="bento-card flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-white">
              Your pipeline is empty and ready for real deals
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Click <strong>Add Lead</strong>, speak a note with <strong>Ctrl+J</strong>, or launch the read-only Demo Tour.
            </p>
          </div>
          {!demoTourActive && (
            <button
              onClick={startDemoTour}
              className="shrink-0 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-900 dark:bg-purple-600 dark:hover:bg-purple-500"
            >
              Try Demo Tour
            </button>
          )}
        </div>
      )}

      {/* Kanban Board (horizontal scroll on narrower viewports) */}
      <div className="-mx-1 flex gap-3.5 overflow-x-auto px-1 pb-4">
        {COLUMNS.map((col) => {
          const colLeads = leadsByStage[col.id];
          const colTotal = colLeads.reduce((sum, l) => sum + (l.value || 0), 0);
          const isOver = dragOverStage === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStage !== col.id) setDragOverStage(col.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setDragOverStage(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(col.id);
              }}
              className={cn(
                "flex min-h-[480px] w-[285px] shrink-0 flex-col rounded-2xl border p-2.5 transition-all xl:flex-1 xl:min-w-[238px]",
                "border-zinc-200/80 bg-zinc-100/60 dark:border-white/[0.07] dark:bg-white/[0.025]",
                isOver && cn("ring-2", col.ring)
              )}
            >
              {/* Column Header with Animated Totals */}
              <div className="mb-2.5 flex items-center justify-between px-1.5 py-1">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", col.dot)} />
                  <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {col.title}
                  </h2>
                  <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">
                    <AnimatedNumber value={colLeads.length} />
                  </span>
                </div>
                <span className={cn("font-mono text-[11px] font-semibold tabular-nums", col.accent)}>
                  <AnimatedNumber value={colTotal} prefix={sym} />
                </span>
              </div>

              {/* Cards Stack */}
              <div className="flex flex-1 flex-col gap-2.5">
                <AnimatePresence mode="popLayout">
                  {colLeads.map((lead) => {
                    const idx = STAGE_ORDER.indexOf(lead.stage);
                    const isDragging = draggedId === lead.id;

                    return (
                      <motion.div
                        key={lead.id}
                        layout
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: isDragging ? 0.55 : 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        draggable
                        onDragStart={() => setDraggedId(lead.id)}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverStage(null);
                        }}
                        className="bento-card group cursor-grab p-3 active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-zinc-300 transition-colors group-hover:text-zinc-500 dark:text-zinc-600" />
                            <h3 className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                              {lead.name}
                            </h3>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-emerald-300">
                            {formatCurrency(lead.value, state.brain.currency)}
                          </span>
                        </div>

                        <p className="mt-1.5 line-clamp-1 pl-5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                          {lead.service}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-5">
                          <ChannelBadge channel={lead.channel} subtle />
                          <TemperatureBadge temp={lead.temperature} />
                        </div>

                        {lead.notes && (
                          <p className="mt-2 line-clamp-2 pl-5 text-[10.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {lead.notes}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-1 border-t border-zinc-200/70 pt-2 dark:border-white/[0.06]">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleCreateQuote(lead)}
                              title="Create Quote / Invoice"
                              className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-1 text-[10px] font-medium text-indigo-600 transition-colors hover:bg-indigo-500/20 dark:text-indigo-300"
                            >
                              <FileText className="h-3 w-3" />
                              Quote
                            </button>
                            {lead.enquiryId && (
                              <button
                                onClick={() => {
                                  setSelectedEnquiryId(lead.enquiryId!);
                                  setActiveModule("inbox");
                                }}
                                title="Open linked Inbox thread"
                                className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 dark:hover:bg-white/10 dark:hover:text-white"
                              >
                                <Inbox className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                deleteLead(lead.id);
                                pushToast({ title: `Removed ${lead.name}` });
                              }}
                              title="Delete lead"
                              className="rounded-md p-1 text-zinc-400 opacity-0 transition-all hover:bg-rose-500/15 hover:text-rose-500 group-hover:opacity-100"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-0.5">
                            <button
                              disabled={idx <= 0}
                              onClick={() => handleStepStage(lead, -1)}
                              title="Move left"
                              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              disabled={idx >= STAGE_ORDER.length - 1}
                              onClick={() => handleStepStage(lead, 1)}
                              title="Move right"
                              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="mt-1.5 text-right font-mono text-[9.5px] text-zinc-400">
                          {formatRelativeTime(lead.updatedAt)}
                        </p>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {colLeads.length === 0 && (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-300/80 px-3 py-10 text-center text-[11px] text-zinc-400 dark:border-white/[0.08]">
                    Drop lead here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Lead Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleAddSubmit}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#131318]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Add Pipeline Lead
                </h3>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Client Name"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Phone or Email"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                </div>

                <div>
                  <input
                    list="dp-services-list"
                    value={service}
                    onChange={(e) => {
                      setService(e.target.value);
                      const found = state.brain.services.find((s) => s.name === e.target.value);
                      if (found) setValue(String(found.price * (Number(quantity) || 1)));
                    }}
                    placeholder="Service / Package"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <datalist id="dp-services-list">
                    {state.brain.services.map((s) => (
                      <option key={s.id} value={s.name} />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[10px] uppercase text-zinc-500">
                      Value ({sym})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase text-zinc-500">
                      Qty
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase text-zinc-500">
                      Stage
                    </label>
                    <select
                      value={stage}
                      onChange={(e) => setStage(e.target.value as PipelineStage)}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs dark:border-white/10 dark:bg-[#0d0d11]"
                    >
                      {COLUMNS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as Channel)}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#0d0d11]"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                  </select>
                  <select
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value as LeadTemperature)}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#0d0d11]"
                  >
                    <option value="hot">Hot Lead</option>
                    <option value="warm">Warm Lead</option>
                    <option value="cold">Cold Lead</option>
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes (date, venue, discount...)"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 dark:border-white/10 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Lead
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
