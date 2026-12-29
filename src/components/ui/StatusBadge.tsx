"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Flame, Clock, Snowflake, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AIStage, Channel, EnquiryStatus, LeadTemperature } from "@/types";
import { WhatsAppIcon } from "./BrandMarks";

const STAGE_LABELS: Record<AIStage, string> = {
  idle: "AI Ready",
  reading_kb: "Reading Business Brain...",
  drafting_reply: "Drafting reply...",
  extracting_details: "Extracting booking...",
  done: "Processed",
};

export function LiveAIStatusBadge({
  stage,
  mode,
  compact = false,
}: {
  stage: AIStage;
  mode: "live" | "demo";
  compact?: boolean;
}) {
  const isBusy = stage !== "idle" && stage !== "done";

  return (
    <motion.div
      layout
      className={cn(
        "relative inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        isBusy
          ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300 shadow-[0_0_24px_-4px_rgba(99,102,241,0.75)] dark:text-indigo-200"
          : mode === "live"
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      )}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {(isBusy || mode === "live") && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
              isBusy ? "bg-indigo-400" : "bg-emerald-400"
            )}
          />
        )}
        <span
          className={cn(
            "relative inline-flex h-2 w-2 rounded-full",
            isBusy ? "bg-indigo-400" : mode === "live" ? "bg-emerald-500" : "bg-amber-500"
          )}
        />
      </span>
      {isBusy ? (
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 animate-pulse" />
          <span className="whitespace-nowrap">{STAGE_LABELS[stage]}</span>
        </span>
      ) : compact ? (
        <span className="whitespace-nowrap">{mode === "live" ? "Gemini Live" : "Demo Mode"}</span>
      ) : (
        <span className="whitespace-nowrap">
          {stage === "done"
            ? "AI Complete"
            : mode === "live"
            ? "Gemini AI Active"
            : "Simulator · Add API Key"}
        </span>
      )}
    </motion.div>
  );
}

export function TemperatureBadge({ temp }: { temp: LeadTemperature }) {
  if (temp === "hot") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-300">
        <Flame className="h-3 w-3" />
        Hot
      </span>
    );
  }
  if (temp === "warm") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
        <Clock className="h-3 w-3" />
        Warm
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-300">
      <Snowflake className="h-3 w-3" />
      Cold
    </span>
  );
}

export function ChannelBadge({ channel, subtle = false }: { channel: Channel; subtle?: boolean }) {
  if (channel === "whatsapp") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
          subtle
            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
            : "border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
        )}
      >
        <WhatsAppIcon className="h-3 w-3" />
        WhatsApp
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        subtle
          ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
          : "border border-indigo-500/25 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
      )}
    >
      <Mail className="h-3 w-3" />
      Email
    </span>
  );
}

export function EnquiryStatusPill({ status }: { status: EnquiryStatus }) {
  const map: Record<EnquiryStatus, { label: string; className: string }> = {
    new: {
      label: "New",
      className: "border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
    },
    processing: {
      label: "AI Working",
      className:
        "border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shadow-[0_0_14px_-4px_rgba(99,102,241,0.7)]",
    },
    draft_ready: {
      label: "Draft Ready",
      className: "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300",
    },
    replied: {
      label: "Replied",
      className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    },
    booked: {
      label: "Booked",
      className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200",
    },
    cold_flagged: {
      label: "Needs Follow-Up",
      className: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    },
    followed_up: {
      label: "Followed Up",
      className: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide",
        cfg.className
      )}
    >
      {status === "booked" && <CheckCircle2 className="h-2.5 w-2.5" />}
      {status === "processing" && <Sparkles className="h-2.5 w-2.5 animate-pulse" />}
      {cfg.label}
    </span>
  );
}
