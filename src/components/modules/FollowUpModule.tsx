"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radar,
  Sparkles,
  Send,
  Copy,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ChannelBadge, TemperatureBadge } from "@/components/ui/StatusBadge";
import { cn, createId, formatCurrency, hoursSince } from "@/lib/utils";
import type { Enquiry, FollowUpAIResult } from "@/types";

type RadarFilter = "flagged" | "critical" | "followed_up" | "all";
type Tone = "Friendly" | "Urgent Value" | "Short Check-in";

export function FollowUpModule() {
  const {
    state,
    callAI,
    updateEnquiry,
    pushToast,
    setSelectedEnquiryId,
    setActiveModule,
  } = useApp();

  const [filter, setFilter] = useState<RadarFilter>("flagged");
  const [tone, setTone] = useState<Tone>("Friendly");
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const candidates = useMemo(() => {
    return state.enquiries
      .filter((e) => e.status === "cold_flagged" || e.status === "followed_up" || e.status === "replied")
      .map((e) => ({
        enquiry: e,
        idleHours: hoursSince(e.lastActivityAt),
      }))
      .sort((a, b) => {
        if (a.enquiry.status === "cold_flagged" && b.enquiry.status !== "cold_flagged") return -1;
        if (b.enquiry.status === "cold_flagged" && a.enquiry.status !== "cold_flagged") return 1;
        return b.idleHours - a.idleHours;
      });
  }, [state.enquiries]);

  const filtered = useMemo(() => {
    return candidates.filter(({ enquiry, idleHours }) => {
      if (filter === "flagged") return enquiry.status === "cold_flagged";
      if (filter === "critical") return enquiry.status === "cold_flagged" && idleHours >= 36;
      if (filter === "followed_up") return enquiry.status === "followed_up";
      return true;
    });
  }, [candidates, filter]);

  const flaggedTotalValue = useMemo(
    () =>
      state.enquiries
        .filter((e) => e.status === "cold_flagged")
        .reduce((sum, e) => sum + e.extracted.estimatedValue, 0),
    [state.enquiries]
  );

  const flaggedCount = state.enquiries.filter((e) => e.status === "cold_flagged").length;
  const criticalCount = candidates.filter(
    (c) => c.enquiry.status === "cold_flagged" && c.idleHours >= 36
  ).length;

  const generateDraftFor = async (enquiry: Enquiry) => {
    setGeneratingId(enquiry.id);
    try {
      const idle = hoursSince(enquiry.lastActivityAt);
      const summary = enquiry.messages
        .slice(-3)
        .map((m) => `${m.sender}: ${m.text}`)
        .join(" | ");

      const res = await callAI<FollowUpAIResult>({
        mode: "followup",
        brain: state.brain,
        channel: enquiry.channel,
        customerName: enquiry.customerName,
        service: enquiry.extracted.service,
        hoursSinceReply: idle,
        tone,
        conversationSummary: summary,
      });

      updateEnquiry(enquiry.id, (prev) => ({
        ...prev,
        lastFollowUpDraft: res.data.message,
      }));

      pushToast({
        title: `Follow-up drafted for ${enquiry.customerName}`,
        description: res.data.tip,
        tone: "success",
      });
    } catch (err) {
      pushToast({
        title: "Failed to draft follow-up",
        description: err instanceof Error ? err.message : "Try again",
        tone: "error",
      });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleBatchDraft = async () => {
    const targets = state.enquiries.filter(
      (e) => e.status === "cold_flagged" && !e.lastFollowUpDraft
    );
    if (targets.length === 0) {
      pushToast({ title: "All flagged leads already have drafts ready." });
      return;
    }
    setBatchLoading(true);
    for (const target of targets) {
      await generateDraftFor(target);
    }
    setBatchLoading(false);
  };

  const handleSendFollowUp = (enquiry: Enquiry) => {
    const text = enquiry.lastFollowUpDraft?.trim();
    if (!text) return;

    updateEnquiry(enquiry.id, (prev) => ({
      ...prev,
      status: "followed_up",
      followUpSentCount: prev.followUpSentCount + 1,
      lastActivityAt: new Date().toISOString(),
      lastFollowUpDraft: "",
      ownerAlert: `Follow-up #${prev.followUpSentCount + 1} sent to ${prev.customerName} on ${prev.channel === "whatsapp" ? "WhatsApp" : "Email"}.`,
      messages: [
        ...prev.messages,
        {
          id: createId("msg"),
          sender: "ai",
          text,
          timestamp: new Date().toISOString(),
          status: "sent",
        },
      ],
    }));

    pushToast({
      title: `Follow-up sent to ${enquiry.customerName}`,
      description: "Logged inside Unified AI Inbox.",
      tone: "success",
    });
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ title: "Follow-up copied to clipboard", tone: "success" });
    } catch {
      pushToast({ title: "Could not copy", tone: "error" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bento-card relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-500">
              <Radar className="h-5 w-5" />
              {flaggedCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500" />
                </span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                Follow-Up Radar
              </h1>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Flags silent leads older than{" "}
                <span className="font-mono font-medium text-zinc-700 dark:text-zinc-200">
                  {state.brain.autopilot.followUpThresholdHours}h
                </span>{" "}
                and drafts one-click polite nudges.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3.5 py-2 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Revenue at Risk
              </p>
              <p className="font-mono text-base font-semibold tabular-nums text-amber-600 dark:text-amber-300">
                {formatCurrency(flaggedTotalValue, state.brain.currency)}
              </p>
            </div>

            <button
              onClick={handleBatchDraft}
              disabled={batchLoading || flaggedCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {batchLoading ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Draft All Flagged ({flaggedCount})
            </button>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-white/70 p-1 dark:border-white/[0.07] dark:bg-white/[0.03]">
          {(
            [
              ["flagged", `Flagged (${flaggedCount})`],
              ["critical", `Critical >36h (${criticalCount})`],
              ["followed_up", "Followed Up"],
              ["all", "All Threads"],
            ] as [RadarFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                filter === key
                  ? "bg-zinc-900 text-white dark:bg-white/[0.12] dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Tone:
          </span>
          <div className="inline-flex rounded-xl border border-zinc-200 bg-white/70 p-0.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
            {(["Friendly", "Urgent Value", "Short Check-in"] as Tone[]).map((t) => (
              <button
                key={t}
                onClick={() => setTone(t)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors",
                  tone === t
                    ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lead Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bento-card flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 className="h-9 w-9 text-emerald-500/70" />
          <p className="mt-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Radar is clear
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            No leads currently match this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filtered.map(({ enquiry, idleHours }) => {
              const isCritical = idleHours >= 36 && enquiry.status === "cold_flagged";
              const isBusy = generatingId === enquiry.id;
              return (
                <motion.div
                  key={enquiry.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    "bento-card flex flex-col p-4.5",
                    isCritical && "border-rose-500/30 dark:border-rose-500/25"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {enquiry.customerName}
                        </h3>
                        <ChannelBadge channel={enquiry.channel} subtle />
                        <TemperatureBadge temp={enquiry.temperature} />
                      </div>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {enquiry.extracted.service}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">
                        {formatCurrency(enquiry.extracted.estimatedValue, state.brain.currency)}
                      </p>
                      <span
                        className={cn(
                          "mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium",
                          isCritical
                            ? "text-rose-500"
                            : enquiry.status === "followed_up"
                            ? "text-emerald-500"
                            : "text-amber-500"
                        )}
                      >
                        {isCritical ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : enquiry.status === "followed_up" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {enquiry.status === "followed_up"
                          ? `Sent ${enquiry.followUpSentCount}×`
                          : `${idleHours}h silent`}
                      </span>
                    </div>
                  </div>

                  {/* Last message snippet */}
                  <p className="mt-3 line-clamp-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-[11.5px] leading-relaxed text-zinc-600 dark:border-white/[0.06] dark:bg-white/[0.025] dark:text-zinc-300">
                    “{enquiry.messages.find((m) => m.sender === "customer")?.text ?? enquiry.ownerAlert}”
                  </p>

                  {/* Generated Follow-Up Draft Box */}
                  {enquiry.lastFollowUpDraft ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.07] p-3">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          AI Polite Follow-Up ({tone})
                        </span>
                        <button
                          onClick={() => void generateDraftFor(enquiry)}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <RefreshCw className={cn("h-2.5 w-2.5", isBusy && "animate-spin")} />
                          Rewrite
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        value={enquiry.lastFollowUpDraft}
                        onChange={(e) =>
                          updateEnquiry(enquiry.id, (prev) => ({
                            ...prev,
                            lastFollowUpDraft: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-indigo-500/20 bg-white/80 p-2 text-xs leading-relaxed text-zinc-900 focus:outline-none dark:bg-black/30 dark:text-zinc-100"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleSendFollowUp(enquiry)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
                        >
                          <Send className="h-3 w-3" />
                          Send Follow-Up
                        </button>
                        <button
                          onClick={() => void handleCopy(enquiry.lastFollowUpDraft ?? "")}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-200"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => void generateDraftFor(enquiry)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600/10 px-3.5 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-600/20 disabled:opacity-60 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                      >
                        {isBusy ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {isBusy ? "Drafting..." : "Generate Polite Follow-Up"}
                      </button>

                      <button
                        onClick={() => {
                          setSelectedEnquiryId(enquiry.id);
                          setActiveModule("inbox");
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                      >
                        View thread
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
