"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Sparkles,
  Send,
  CheckCheck,
  RefreshCw,
  FileText,
  Calendar,
  Clock,
  User,
  Phone,
  Bell,
  Plus,
  X,
  CheckCircle2,
  Edit3,
  Zap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  ChannelBadge,
  EnquiryStatusPill,
  LiveAIStatusBadge,
  TemperatureBadge,
} from "@/components/ui/StatusBadge";
import { WhatsAppIcon } from "@/components/ui/BrandMarks";
import { SIMULATOR_SCENARIOS } from "@/data/seed";
import {
  cn,
  createId,
  formatClockTime,
  formatCurrency,
  formatRelativeTime,
} from "@/lib/utils";
import type { Channel } from "@/types";

type InboxFilter = "all" | "whatsapp" | "email" | "hot" | "booked";

export function InboxModule() {
  const {
    state,
    selectedEnquiryId,
    setSelectedEnquiryId,
    markEnquiryRead,
    updateEnquiry,
    triggerSimulatedEnquiry,
    runAIOnEnquiry,
    aiStage,
    processingEnquiryId,
    aiStatus,
    openInvoiceForEnquiry,
    startDemoTour,
    demoTourActive,
    pushToast,
  } = useApp();

  const [filter, setFilter] = useState<InboxFilter>("all");
  const [search, setSearch] = useState("");
  const [simMenuOpen, setSimMenuOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(false);
  const [draftOverride, setDraftOverride] = useState("");
  const [followUpSimText, setFollowUpSimText] = useState("");

  // Custom simulator form state
  const [simChannel, setSimChannel] = useState<Channel>("whatsapp");
  const [simName, setSimName] = useState("");
  const [simContact, setSimContact] = useState("");
  const [simSubject, setSimSubject] = useState("");
  const [simMessage, setSimMessage] = useState("");

  const filtered = useMemo(() => {
    return state.enquiries.filter((e) => {
      if (filter === "whatsapp" && e.channel !== "whatsapp") return false;
      if (filter === "email" && e.channel !== "email") return false;
      if (filter === "hot" && e.temperature !== "hot") return false;
      if (filter === "booked" && e.status !== "booked") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          e.customerName.toLowerCase().includes(q) ||
          e.extracted.service.toLowerCase().includes(q) ||
          e.ownerAlert.toLowerCase().includes(q) ||
          (e.subject?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [state.enquiries, filter, search]);

  const active = useMemo(
    () =>
      state.enquiries.find((e) => e.id === selectedEnquiryId) ??
      filtered[0] ??
      state.enquiries[0] ??
      null,
    [state.enquiries, selectedEnquiryId, filtered]
  );

  const isProcessingActive = active && processingEnquiryId === active.id;

  const handleSelect = (id: string) => {
    setSelectedEnquiryId(id);
    markEnquiryRead(id);
    setEditingDraft(false);
    setDraftOverride("");
  };

  const handleApproveSendDraft = () => {
    if (!active) return;
    const draftMsg = active.messages.find((m) => m.status === "draft");
    const finalText = (editingDraft ? draftOverride : active.aiDraftReply || draftMsg?.text || "").trim();
    if (!finalText) return;

    updateEnquiry(active.id, (prev) => ({
      ...prev,
      status: "replied",
      aiDraftReply: "",
      lastActivityAt: new Date().toISOString(),
      messages: prev.messages.some((m) => m.status === "draft")
        ? prev.messages.map((m) =>
            m.status === "draft"
              ? { ...m, text: finalText, status: "sent", timestamp: new Date().toISOString() }
              : m
          )
        : [
            ...prev.messages,
            {
              id: createId("msg"),
              sender: "owner",
              text: finalText,
              status: "sent",
              timestamp: new Date().toISOString(),
            },
          ],
    }));
    setEditingDraft(false);
    setDraftOverride("");
    pushToast({
      title: `Reply sent on ${active.channel === "whatsapp" ? "WhatsApp" : "Email"}`,
      description: `Delivered to ${active.customerName} (Simulator).`,
      tone: "success",
    });
  };

  const handleMarkBooked = () => {
    if (!active) return;
    updateEnquiry(active.id, (prev) => ({
      ...prev,
      status: "booked",
      temperature: "hot",
      ownerAlert: `✅ Booking confirmed — ${prev.customerName} confirmed ${prev.extracted.service} (${formatCurrency(prev.extracted.estimatedValue, state.brain.currency)}).`,
    }));
    pushToast({
      title: "Marked as Booked",
      description: `${active.customerName} added to confirmed pipeline.`,
      tone: "success",
    });
  };

  const handleCustomerReplySim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !followUpSimText.trim()) return;
    const text = followUpSimText.trim();
    setFollowUpSimText("");

    updateEnquiry(active.id, (prev) => ({
      ...prev,
      unread: true,
      lastActivityAt: new Date().toISOString(),
      lastCustomerMessageAt: new Date().toISOString(),
      messages: [
        ...prev.messages,
        {
          id: createId("msg"),
          sender: "customer",
          text,
          timestamp: new Date().toISOString(),
          status: "read",
        },
      ],
    }));

    await runAIOnEnquiry(active.id, text);
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simMessage.trim()) return;
    setCustomModalOpen(false);
    const payload = {
      channel: simChannel,
      customerName: simName.trim() || "Riya Deshpande",
      customerContact:
        simContact.trim() ||
        (simChannel === "whatsapp" ? "+91 98200 77889" : "riya@example.com"),
      subject: simChannel === "email" ? simSubject.trim() || "Enquiry about services" : undefined,
      message: simMessage.trim(),
    };
    setSimName("");
    setSimContact("");
    setSimSubject("");
    setSimMessage("");
    await triggerSimulatedEnquiry(payload);
  };

  return (
    <div className="space-y-4">
      {/* Module Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Unified AI Inbox
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            WhatsApp & Email simulator grounded strictly in{" "}
            <span className="font-medium text-zinc-700 dark:text-zinc-200">
              {state.brain.businessName}
            </span>{" "}
            Knowledge Base
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2">
          <LiveAIStatusBadge stage={aiStage} mode={aiStatus.mode} />
          <div className="relative">
            <button
              onClick={() => setSimMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg shadow-indigo-500/10 transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Zap className="h-3.5 w-3.5" />
              Trigger New Enquiry
            </button>

            <AnimatePresence>
              {simMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 p-2 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14141a]/95"
                >
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Simulate Incoming Customer Message
                  </p>
                  <div className="space-y-1">
                    {SIMULATOR_SCENARIOS.map((sc) => (
                      <button
                        key={sc.id}
                        onClick={() => {
                          setSimMenuOpen(false);
                          void triggerSimulatedEnquiry(sc);
                        }}
                        className="flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                sc.channel === "whatsapp" ? "bg-emerald-500" : "bg-indigo-500"
                              )}
                            />
                            <span className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                              {sc.label}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {sc.customerName} · {sc.channel === "whatsapp" ? "WhatsApp" : "Email"}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                          {sc.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-white/[0.07]">
                    <button
                      onClick={() => {
                        setSimMenuOpen(false);
                        setCustomModalOpen(true);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-500 hover:text-indigo-500 dark:border-white/15 dark:text-zinc-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Compose Custom Enquiry
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main Two-Pane + Intelligence Inspector Bento */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Pane: Thread List (4 cols) */}
        <div className="bento-card flex h-[calc(100vh-205px)] min-h-[540px] flex-col overflow-hidden lg:col-span-4">
          <div className="border-b border-zinc-200/80 p-3 dark:border-white/[0.07]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, service, alert..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1">
              {(
                [
                  ["all", "All"],
                  ["whatsapp", "WhatsApp"],
                  ["email", "Email"],
                  ["hot", "Hot"],
                  ["booked", "Booked"],
                ] as [InboxFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={cn(
                    "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                    filter === key
                      ? "bg-zinc-900 text-white dark:bg-white/[0.12] dark:text-white"
                      : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/[0.05]"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-zinc-200/60 overflow-y-auto dark:divide-white/[0.05]">
            {filtered.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  {state.enquiries.length === 0
                    ? "Your inbox is empty"
                    : "No enquiries match this filter."}
                </p>
                {state.enquiries.length === 0 && (
                  <>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Click Trigger New Enquiry above or try the Demo Tour.
                    </p>
                    {!demoTourActive && (
                      <button
                        onClick={startDemoTour}
                        className="mt-3 rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-900 dark:bg-purple-600 dark:hover:bg-purple-500"
                      >
                        Try Demo Tour
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : (
              filtered.map((enq) => {
                const isSelected = active?.id === enq.id;
                const isBusy = processingEnquiryId === enq.id;
                const lastMsg = enq.messages[enq.messages.length - 1];
                return (
                  <button
                    key={enq.id}
                    onClick={() => handleSelect(enq.id)}
                    className={cn(
                      "relative flex w-full flex-col gap-1.5 px-3.5 py-3 text-left transition-colors",
                      isSelected
                        ? "bg-indigo-500/[0.08] dark:bg-indigo-500/[0.11]"
                        : "hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="activeThreadBar"
                        className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-indigo-500"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-300 text-[11px] font-semibold text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200">
                          {enq.avatarInitials}
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#111114]",
                              enq.channel === "whatsapp" ? "bg-emerald-500" : "bg-indigo-500"
                            )}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                              {enq.customerName}
                            </span>
                            {enq.unread && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                            )}
                          </div>
                          <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {enq.subject ?? enq.extracted.service}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                        {formatRelativeTime(enq.lastActivityAt)}
                      </span>
                    </div>

                    <p className="line-clamp-1 pl-10 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isBusy ? (
                        <span className="inline-flex items-center gap-1 text-indigo-500 dark:text-indigo-300">
                          <Sparkles className="h-3 w-3 animate-pulse" />
                          AI processing enquiry...
                        </span>
                      ) : (
                        lastMsg?.text
                      )}
                    </p>

                    <div className="flex items-center justify-between gap-2 pl-10 pt-0.5">
                      <EnquiryStatusPill status={enq.status} />
                      <TemperatureBadge temp={enq.temperature} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Thread + AI Inspector (8 cols) */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {!active ? (
              <div className="bento-card flex h-[540px] items-center justify-center p-8 text-center">
                <div>
                  <Sparkles className="mx-auto h-8 w-8 text-indigo-500/60" />
                  <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    {state.enquiries.length === 0
                      ? "No enquiries in this workspace yet"
                      : "Select an enquiry or trigger a new one"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Try triggering a simulated WhatsApp/Email enquiry or launch the Demo Tour.
                  </p>
                  {state.enquiries.length === 0 && !demoTourActive && (
                    <button
                      onClick={startDemoTour}
                      className="mt-4 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-900 dark:bg-purple-600 dark:hover:bg-purple-500"
                    >
                      Try Demo Tour
                    </button>
                  )}
                </div>
              </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Conversation Pane (7 cols inside 8) */}
              <div className="bento-card flex h-[calc(100vh-205px)] min-h-[540px] flex-col overflow-hidden xl:col-span-7">
                {/* Thread Header */}
                <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 px-4 py-3 dark:border-white/[0.07]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                        {active.customerName}
                      </h2>
                      <ChannelBadge channel={active.channel} subtle />
                    </div>
                    <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {active.customerContact}
                      {active.subject ? ` · ${active.subject}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      onClick={() => void runAIOnEnquiry(active.id)}
                      disabled={Boolean(isProcessingActive)}
                      title="Re-run AI Agent on latest message"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-500/40 hover:text-indigo-500 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                    >
                      <RefreshCw className={cn("h-3 w-3", isProcessingActive && "animate-spin")} />
                      Re-run AI
                    </button>
                    {active.status !== "booked" && (
                      <button
                        onClick={handleMarkBooked}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Book
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Owner Alert Banner */}
                <div className="flex items-start gap-2.5 border-b border-amber-500/15 bg-amber-500/[0.06] px-4 py-2.5">
                  <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <p className="text-[11.5px] leading-relaxed text-amber-900 dark:text-amber-200">
                    <span className="font-semibold">Owner Alert:</span> {active.ownerAlert}
                  </p>
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
                  <AnimatePresence initial={false}>
                    {active.messages.map((msg) => {
                      const isCustomer = msg.sender === "customer";
                      const isDraft = msg.status === "draft";
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22 }}
                          className={cn(
                            "flex flex-col",
                            isCustomer ? "items-start" : "items-end"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm",
                              isCustomer
                                ? "rounded-tl-sm border border-zinc-200/80 bg-white text-zinc-800 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-100"
                                : isDraft
                                ? "rounded-tr-sm border border-indigo-500/40 bg-indigo-500/10 text-zinc-900 shadow-[0_0_24px_-8px_rgba(99,102,241,0.5)] dark:text-indigo-50"
                                : active.channel === "whatsapp"
                                ? "rounded-tr-sm border border-emerald-500/25 bg-emerald-500/15 text-emerald-950 dark:text-emerald-50"
                                : "rounded-tr-sm border border-indigo-500/25 bg-indigo-500/15 text-indigo-950 dark:text-indigo-50"
                            )}
                          >
                            {isDraft && (
                              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                                <Sparkles className="h-3 w-3" />
                                AI Draft · Pending Approval
                              </div>
                            )}

                            {isDraft && editingDraft ? (
                              <textarea
                                value={draftOverride}
                                onChange={(e) => setDraftOverride(e.target.value)}
                                rows={5}
                                className="w-full min-w-[260px] rounded-lg border border-indigo-500/30 bg-white/80 p-2 text-xs text-zinc-900 focus:outline-none dark:bg-black/30 dark:text-zinc-100"
                              />
                            ) : (
                              <p className="whitespace-pre-line">{msg.text}</p>
                            )}

                            <div className="mt-1.5 flex items-center justify-end gap-1.5 font-mono text-[10px] opacity-65">
                              {!isCustomer && (
                                <span>
                                  {msg.source === "gemini" ? "Gemini" : "AI"}
                                </span>
                              )}
                              <span>{formatClockTime(msg.timestamp)}</span>
                              {!isCustomer && !isDraft && (
                                <CheckCheck className="h-3 w-3" />
                              )}
                            </div>

                            {isDraft && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-indigo-500/20 pt-2.5">
                                <button
                                  onClick={handleApproveSendDraft}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-indigo-500"
                                >
                                  <Send className="h-3 w-3" />
                                  Approve & Send
                                </button>
                                <button
                                  onClick={() => {
                                    if (!editingDraft) {
                                      setDraftOverride(msg.text);
                                      setEditingDraft(true);
                                    } else {
                                      setEditingDraft(false);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-200"
                                >
                                  <Edit3 className="h-3 w-3" />
                                  {editingDraft ? "Cancel" : "Edit"}
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {isProcessingActive && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-700 shadow-[0_0_24px_-6px_rgba(99,102,241,0.7)] dark:text-indigo-200"
                    >
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-80" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-indigo-400" />
                      </span>
                      <span className="font-medium">
                        {aiStage === "reading_kb" && "Scanning Business Brain (services, timings & FAQs)..."}
                        {aiStage === "drafting_reply" && "Drafting KB-grounded response..."}
                        {aiStage === "extracting_details" && "Extracting booking fields & Owner Alert..."}
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Simulator Customer Reply Composer */}
                <form
                  onSubmit={handleCustomerReplySim}
                  className="border-t border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={followUpSimText}
                      onChange={(e) => setFollowUpSimText(e.target.value)}
                      placeholder={`Simulate next customer message from ${active.customerName.split(" ")[0]}...`}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/[0.08] dark:bg-[#0d0d11] dark:text-zinc-100"
                    />
                    <button
                      type="submit"
                      disabled={!followUpSimText.trim() || Boolean(isProcessingActive)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Simulate
                    </button>
                  </div>
                </form>
              </div>

              {/* Right AI Extraction Inspector (5 cols inside 8) */}
              <div className="flex flex-col gap-4 xl:col-span-5">
                <div className="bento-card flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-500 dark:text-indigo-300">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                        Extracted Booking Details
                      </h3>
                    </div>
                    {state.brain.autopilot.showConfidenceScores && active.aiConfidence > 0 && (
                      <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                        {active.aiConfidence}% match
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    {[
                      { icon: User, label: "Customer", val: active.extracted.customerName },
                      { icon: Phone, label: "Contact", val: active.extracted.contact, mono: true },
                      { icon: Zap, label: "Service", val: active.extracted.service },
                      { icon: Calendar, label: "Preferred Date", val: active.extracted.preferredDate, mono: true },
                      { icon: Clock, label: "Preferred Time", val: active.extracted.preferredTime },
                      { icon: Users, label: "Qty / Guests", val: String(active.extracted.quantity), mono: true },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.025]"
                        >
                          <span className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                            {row.label}
                          </span>
                          <span
                            className={cn(
                              "truncate text-right font-medium text-zinc-900 dark:text-zinc-100",
                              row.mono && "font-mono text-[11px]"
                            )}
                          >
                            {row.val}
                          </span>
                        </div>
                      );
                    })}

                    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.07] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                          Estimated Deal Value
                        </span>
                        <span className="font-mono text-base font-semibold tabular-nums text-indigo-700 dark:text-indigo-200">
                          {formatCurrency(active.extracted.estimatedValue, state.brain.currency)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-indigo-600/80 dark:text-indigo-300/80">
                        Intent: {active.extracted.intent}
                      </p>
                    </div>

                    {active.extracted.notes && (
                      <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-3 text-[11px] leading-relaxed text-zinc-600 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-300">
                        <span className="mb-1 block font-semibold text-zinc-700 dark:text-zinc-200">
                          AI Notes
                        </span>
                        {active.extracted.notes}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-2 pt-2">
                    <button
                      onClick={() => openInvoiceForEnquiry(active.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2.5 text-xs font-medium text-white transition-all hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Turn into Quote / Invoice
                    </button>

                    <div className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-zinc-400">
                      <ShieldCheck className="h-3 w-3 text-emerald-500" />
                      {state.brain.autopilot.strictKnowledgeBaseOnly
                        ? "Strict Business Brain guardrails ON"
                        : "Creative reply mode"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Enquiry Composer Modal */}
      <AnimatePresence>
        {customModalOpen && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleCustomSubmit}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#131318]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Simulate Custom Enquiry
                </h3>
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {(["whatsapp", "email"] as Channel[]).map((ch) => (
                    <button
                      type="button"
                      key={ch}
                      onClick={() => setSimChannel(ch)}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-medium transition-colors",
                        simChannel === ch
                          ? ch === "whatsapp"
                            ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                            : "border-indigo-500/50 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                          : "border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                      )}
                    >
                      {ch === "whatsapp" && <WhatsAppIcon className="h-3.5 w-3.5" />}
                      {ch === "whatsapp" ? "WhatsApp" : "Email"}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    value={simName}
                    onChange={(e) => setSimName(e.target.value)}
                    placeholder="Customer Name"
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <input
                    value={simContact}
                    onChange={(e) => setSimContact(e.target.value)}
                    placeholder={simChannel === "whatsapp" ? "+91 98200..." : "email@domain.com"}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                </div>

                {simChannel === "email" && (
                  <input
                    value={simSubject}
                    onChange={(e) => setSimSubject(e.target.value)}
                    placeholder="Email Subject Line"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                )}

                <textarea
                  required
                  rows={4}
                  value={simMessage}
                  onChange={(e) => setSimMessage(e.target.value)}
                  placeholder="Type a realistic customer question (e.g. 'Do you have 2 slots tomorrow evening for HydraFacial and is parking free?')"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 dark:border-white/10 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Send & Run AI
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
