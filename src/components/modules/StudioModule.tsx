"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Star,
  Sparkles,
  Copy,
  RefreshCw,
  Trash2,
  MessageSquareHeart,
  Check,
  CheckCheck,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Square,
  RectangleVertical,
  Link2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { WhatsAppIcon } from "@/components/ui/BrandMarks";
import { REVIEW_PRESETS } from "@/data/seed";
import { buildPromoCtaUrl, renderPromoCanvasFallback } from "@/lib/fallback-ai";
import { cn, createId, formatClockTime, formatRelativeTime } from "@/lib/utils";
import type {
  PromoAspectRatio,
  PromoImageAIResult,
  PromoVibe,
  ReviewAIResult,
  StudioHistoryItem,
} from "@/types";

type StudioTab = "promo" | "reviews";
type ReviewTone = "Warm & Grateful" | "Empathetic & Recovery" | "Short & Crisp" | "Promotional";

const VIBE_PRESETS: Array<{
  id: PromoVibe;
  desc: string;
  swatch: string;
}> = [
  {
    id: "Clean Studio",
    desc: "Crisp daylight & slate",
    swatch: "from-indigo-500 via-slate-700 to-emerald-400",
  },
  {
    id: "Bold Offer",
    desc: "High-contrast retail pop",
    swatch: "from-rose-500 via-amber-500 to-zinc-900",
  },
  {
    id: "Warm Glow",
    desc: "Golden boutique aura",
    swatch: "from-amber-400 via-orange-500 to-stone-900",
  },
  {
    id: "Minimal Editorial",
    desc: "Warm ivory & clean type",
    swatch: "from-stone-100 via-stone-300 to-zinc-800",
  },
];

const QUICK_PROMO_PROMPTS = [
  "Weekend Flash Deal: 20% off all appointments booked before Friday 6 PM",
  "New Festive Combo Pack — ideal for gifting, limited stock available this week",
  "3 last-minute Saturday afternoon slots open — book directly on WhatsApp",
  "Refer a friend this month and both get a complimentary add-on service",
];

function formatWhatsAppText(text: string): React.ReactNode {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(1, -1)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function StudioModule() {
  const { state, aiStatus, callAI, addStudioHistory, clearStudioHistory, pushToast } = useApp();
  const [tab, setTab] = useState<StudioTab>("promo");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Promo Image Maker state
  const [promoPrompt, setPromoPrompt] = useState(QUICK_PROMO_PROMPTS[0]);
  const [vibe, setVibe] = useState<PromoVibe>("Clean Studio");
  const [aspectRatio, setAspectRatio] = useState<PromoAspectRatio>("1:1");
  const [bookingLinkOverride, setBookingLinkOverride] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoResult, setPromoResult] = useState<{
    data: PromoImageAIResult;
    imageDataUrl: string;
    source: "gemini" | "demo";
    createdAt: string;
  } | null>(null);

  // Review state (preserved intact)
  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState(REVIEW_PRESETS[0].name);
  const [reviewText, setReviewText] = useState(REVIEW_PRESETS[0].text);
  const [reviewTone, setReviewTone] = useState<ReviewTone>("Warm & Grateful");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewOutput, setReviewOutput] = useState<ReviewAIResult | null>(null);

  const defaultCtaUrl = useMemo(
    () => buildPromoCtaUrl(state.brain, promoPrompt || "special offer", bookingLinkOverride),
    [state.brain, promoPrompt, bookingLinkOverride]
  );

  const copyText = async (text: string, id: string, toastMsg = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      pushToast({ title: toastMsg, tone: "success" });
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      pushToast({ title: "Could not copy", tone: "error" });
    }
  };

  const handleDownloadPng = (dataUrl: string, ratio: PromoAspectRatio, name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${slug || "deskpulse-promo"}-${ratio.replace(":", "x")}.png`;
    a.click();
    pushToast({ title: "Promo PNG downloaded", tone: "success" });
  };

  const handleGeneratePromo = async () => {
    const cleaned = promoPrompt.trim();
    if (!cleaned) return;
    setPromoLoading(true);
    try {
      const res = await callAI<PromoImageAIResult>({
        mode: "promo_image",
        brain: state.brain,
        prompt: cleaned,
        vibe,
        aspectRatio,
        bookingLink: bookingLinkOverride.trim() || undefined,
      });

      const payload = res.data;
      const finalImageUrl =
        payload.imageDataUrl && payload.imageDataUrl.startsWith("data:image/")
          ? payload.imageDataUrl
          : renderPromoCanvasFallback(
              { ...payload, vibe, aspectRatio },
              state.brain
            );

      const finalSource: "gemini" | "demo" =
        payload.imageDataUrl && res.source === "gemini" ? "gemini" : "demo";
      const now = new Date().toISOString();

      setPromoResult({
        data: { ...payload, vibe, aspectRatio },
        imageDataUrl: finalImageUrl,
        source: finalSource,
        createdAt: now,
      });

      addStudioHistory({
        id: createId("sh"),
        kind: "promo_image",
        platform: `Promo ${aspectRatio}`,
        inputSummary: cleaned,
        output: payload.whatsappNote,
        ctaLabel: payload.ctaLabel,
        ctaUrl: payload.ctaUrl,
        headline: payload.headline,
        vibe,
        aspectRatio,
        imageDataUrl: finalImageUrl,
        source: finalSource,
        createdAt: now,
      });

      pushToast({
        title:
          finalSource === "gemini"
            ? "Promo image generated"
            : "Poster created (Canvas fallback)",
        description:
          finalSource === "gemini"
            ? `Model: ${payload.imageModel || aiStatus.imageModel || "Gemini Image"}`
            : payload.fallbackReason || "Add GEMINI_API_KEY for live AI imagery.",
        tone: "success",
      });
    } catch (err) {
      pushToast({
        title: "Promo generation failed",
        description: err instanceof Error ? err.message : "Try again",
        tone: "error",
      });
    } finally {
      setPromoLoading(false);
    }
  };

  const handleLoadHistoryItem = (item: StudioHistoryItem) => {
    if (item.kind === "promo_image") {
      setTab("promo");
      setPromoPrompt(item.inputSummary);
      if (item.vibe) setVibe(item.vibe);
      if (item.aspectRatio) setAspectRatio(item.aspectRatio);

      const fallbackData: PromoImageAIResult = {
        imageDataUrl: item.imageDataUrl ?? null,
        mimeType: "image/png",
        headline: item.headline || item.inputSummary.slice(0, 40),
        subline: item.inputSummary,
        badge: "FEATURED PROMO",
        whatsappNote: item.output,
        ctaLabel: item.ctaLabel || "Book on WhatsApp",
        ctaUrl: item.ctaUrl || defaultCtaUrl,
        vibe: item.vibe || "Clean Studio",
        aspectRatio: item.aspectRatio || "1:1",
      };
      const imageDataUrl =
        item.imageDataUrl || renderPromoCanvasFallback(fallbackData, state.brain);

      setPromoResult({
        data: fallbackData,
        imageDataUrl,
        source: item.source,
        createdAt: item.createdAt,
      });
      pushToast({ title: "Loaded saved promo into preview" });
    } else if (item.kind === "review") {
      setTab("reviews");
      void copyText(item.output, item.id, "Review reply copied");
    } else {
      void copyText(item.output, item.id, "Caption copied");
    }
  };

  const handleGenerateReview = async () => {
    if (!reviewText.trim()) return;
    setReviewLoading(true);
    try {
      const res = await callAI<ReviewAIResult>({
        mode: "review_reply",
        brain: state.brain,
        rating,
        reviewerName: reviewerName.trim() || "Valued Customer",
        reviewText: reviewText.trim(),
        tone: reviewTone,
      });
      setReviewOutput(res.data);
      addStudioHistory({
        id: createId("sh"),
        kind: "review",
        platform: "Google Review",
        rating,
        inputSummary: `${reviewerName || "Customer"} — ${reviewText.slice(0, 60)}...`,
        output: res.data.reply,
        source: res.source,
        createdAt: new Date().toISOString(),
      });
      pushToast({
        title: "Review reply ready",
        description: res.source === "gemini" ? "Generated with Gemini" : "Demo Mode simulator",
        tone: "success",
      });
    } catch (err) {
      pushToast({
        title: "Generation failed",
        description: err instanceof Error ? err.message : "Try again",
        tone: "error",
      });
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Review & Marketing Studio
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Generate task-matched promo images for WhatsApp &amp; craft empathetic Google review replies.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 bg-white/80 p-1 dark:border-white/[0.08] dark:bg-white/[0.04]">
          {(
            [
              ["promo", "Promo Image Maker", ImageIcon],
              ["reviews", "Google Review Replies", MessageSquareHeart],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
                tab === key
                  ? "text-zinc-900 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              )}
            >
              {tab === key && (
                <motion.span
                  layoutId="studioTabPill"
                  className="absolute inset-0 rounded-lg bg-zinc-100 shadow-sm dark:bg-white/[0.1]"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Grid */}
      {tab === "promo" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Promo Image Controls (6 cols) */}
          <div className="bento-card space-y-4 p-5 lg:col-span-6">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-900 dark:text-white">
                  What are you promoting?
                </label>
                <span className="font-mono text-[10px] text-zinc-400">
                  {aiStatus.imageModel || "gemini-2.5-flash-image"}
                </span>
              </div>
              <textarea
                rows={3}
                value={promoPrompt}
                onChange={(e) => setPromoPrompt(e.target.value)}
                placeholder="Describe any service, product, flash deal, combo offer, event, or appointment opening..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_PROMO_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setPromoPrompt(chip)}
                    className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-left text-[10.5px] text-zinc-600 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-indigo-300"
                  >
                    {chip.slice(0, 38)}…
                  </button>
                ))}
              </div>
            </div>

            {/* Vibe Presets */}
            <div>
              <label className="mb-2 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Visual Vibe Preset
              </label>
              <div className="grid grid-cols-2 gap-2">
                {VIBE_PRESETS.map((preset) => {
                  const active = vibe === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setVibe(preset.id)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all",
                        active
                          ? "border-indigo-500/55 bg-indigo-500/[0.09] shadow-sm"
                          : "border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/15"
                      )}
                    >
                      <span
                        className={cn(
                          "h-7 w-7 shrink-0 rounded-lg bg-gradient-to-br shadow-inner",
                          preset.swatch
                        )}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-zinc-900 dark:text-white">
                          {preset.id}
                        </span>
                        <span className="block truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                          {preset.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aspect Ratio Toggle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "1:1" as const, label: "1:1 Square", sub: "Post / Chat", Icon: Square },
                      {
                        id: "9:16" as const,
                        label: "9:16 Story",
                        sub: "Status / Reel",
                        Icon: RectangleVertical,
                      },
                    ] as const
                  ).map(({ id, label, sub, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAspectRatio(id)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors",
                        aspectRatio === id
                          ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200"
                          : "border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>
                        <span className="block text-[11px] font-semibold">{label}</span>
                        <span className="block text-[9.5px] opacity-75">{sub}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional CTA Link */}
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  <Link2 className="h-3 w-3" />
                  Action Link (auto wa.me fallback)
                </label>
                <input
                  value={bookingLinkOverride}
                  onChange={(e) => setBookingLinkOverride(e.target.value)}
                  placeholder="Optional https://... booking link"
                  className="h-[52px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
            </div>

            <button
              onClick={handleGeneratePromo}
              disabled={promoLoading || !promoPrompt.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-medium text-white shadow-lg shadow-indigo-500/10 transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {promoLoading ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {promoLoading
                ? "Designing promo creative..."
                : `Generate ${aspectRatio} Promo Image`}
            </button>

            <p className="text-[10.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Uses{" "}
              <code className="font-mono text-zinc-700 dark:text-zinc-200">
                {aiStatus.imageModel || "gemini-2.5-flash-image"}
              </code>{" "}
              when <code className="font-mono text-zinc-700 dark:text-zinc-200">GEMINI_API_KEY</code>{" "}
              is active, with a crisp full-resolution HTML5 Canvas fallback if offline or rate-limited.
            </p>
          </div>

          {/* Right: WhatsApp-Style Preview Card (6 cols) */}
          <div className="bento-card flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    WhatsApp Broadcast Preview
                  </h3>
                </div>
                {promoResult && (
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                      promoResult.source === "gemini"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {promoResult.source === "gemini" ? "Gemini Image" : "Canvas Fallback"}
                  </span>
                )}
              </div>

              {/* Authentic WhatsApp Chat Bubble Container */}
              <div className="mt-4 rounded-2xl border border-emerald-500/15 bg-[#efeae2] p-3.5 dark:border-white/[0.08] dark:bg-[#0b141a]">
                <div className="mb-2.5 flex items-center gap-2 border-b border-black/5 pb-2 dark:border-white/[0.06]">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                    {state.brain.businessName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {state.brain.businessName}
                    </p>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                      WhatsApp Business · Broadcast Preview
                    </p>
                  </div>
                </div>

                {promoResult ? (
                  <div className="ml-auto max-w-[92%] overflow-hidden rounded-2xl rounded-tr-sm border border-emerald-500/20 bg-[#d9fdd3] p-1.5 text-zinc-900 shadow-sm dark:bg-[#005c4b] dark:text-zinc-100">
                    {/* Generated Promo Image */}
                    <div
                      className={cn(
                        "relative mx-auto overflow-hidden rounded-xl bg-zinc-900",
                        promoResult.data.aspectRatio === "9:16"
                          ? "aspect-[9/16] max-h-[380px]"
                          : "aspect-square max-h-[320px] w-full"
                      )}
                    >
                      <img
                        src={promoResult.imageDataUrl}
                        alt={promoResult.data.headline}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Concise English WhatsApp-style Note */}
                    <div className="px-2 pb-1 pt-2.5 text-[12px] leading-relaxed">
                      <p className="whitespace-pre-line">
                        {formatWhatsAppText(promoResult.data.whatsappNote)}
                      </p>

                      {/* Clickable English Action Link */}
                      <a
                        href={promoResult.data.ctaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-700/20 bg-white/75 px-3 py-2 text-[11.5px] font-semibold text-emerald-800 transition-colors hover:bg-white dark:border-white/15 dark:bg-black/25 dark:text-emerald-200 dark:hover:bg-black/40"
                      >
                        <span className="truncate">{promoResult.data.ctaLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>

                      <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] opacity-70">
                        <span>{formatClockTime(promoResult.createdAt)}</span>
                        <CheckCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-black/15 bg-white/40 p-6 text-center dark:border-white/10 dark:bg-white/[0.02]">
                    <ImageIcon className="h-8 w-8 text-emerald-600/60 dark:text-emerald-400/60" />
                    <p className="mt-3 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      Ready to generate your promo card
                    </p>
                    <p className="mt-1 max-w-xs text-[11px] text-zinc-500 dark:text-zinc-400">
                      Pick a vibe &amp; aspect ratio, describe what you&apos;re promoting, and get a downloadable image, short WhatsApp note &amp; clickable action link.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {promoResult && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-3.5 dark:border-white/[0.07]">
                <a
                  href={promoResult.data.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-[200px] items-center gap-1 truncate font-mono text-[10.5px] text-indigo-600 hover:underline dark:text-indigo-400"
                  title={promoResult.data.ctaUrl}
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">{promoResult.data.ctaUrl.replace(/^https?:\/\//, "")}</span>
                </a>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      void copyText(
                        `${promoResult.data.whatsappNote}\n\n${promoResult.data.ctaLabel}: ${promoResult.data.ctaUrl}`,
                        "promo_copy",
                        "Caption & link copied!"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
                  >
                    {copiedId === "promo_copy" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === "promo_copy" ? "Copied" : "Copy Caption + Link"}
                  </button>
                  <button
                    onClick={() =>
                      handleDownloadPng(
                        promoResult.imageDataUrl,
                        promoResult.data.aspectRatio,
                        promoResult.data.headline
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Google Review Reply Generator (Intact) */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 p-5 lg:col-span-6">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Try Realistic Review Preset
              </p>
              <div className="flex flex-wrap gap-1.5">
                {REVIEW_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setRating(p.rating);
                      setReviewerName(p.name);
                      setReviewText(p.text);
                      setReviewTone(
                        p.rating <= 3 ? "Empathetic & Recovery" : "Warm & Grateful"
                      );
                    }}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:border-indigo-500/40 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-500">
                  Reviewer Name
                </label>
                <input
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-500">
                  Star Rating
                </label>
                <div className="flex h-[34px] items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 dark:border-white/10 dark:bg-white/[0.04]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} onClick={() => setRating(s)} aria-label={`${s} stars`}>
                      <Star
                        className={cn(
                          "h-4 w-4 transition-transform hover:scale-110",
                          s <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-zinc-300 dark:text-zinc-600"
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-zinc-500">
                Customer Review Text
              </label>
              <textarea
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Paste the Google Review here..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs leading-relaxed focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-zinc-500">
                Reply Tone
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    "Warm & Grateful",
                    "Empathetic & Recovery",
                    "Short & Crisp",
                    "Promotional",
                  ] as ReviewTone[]
                ).map((t) => (
                  <button
                    key={t}
                    onClick={() => setReviewTone(t)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                      reviewTone === t
                        ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                        : "border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerateReview}
              disabled={reviewLoading || !reviewText.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {reviewLoading ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {reviewLoading ? "Crafting reply..." : "Generate Google Review Reply"}
            </button>
          </div>

          <div className="bento-card flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Google Business Reply Preview
                </h3>
                {reviewOutput && (
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize",
                      reviewOutput.sentiment === "positive"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                        : reviewOutput.sentiment === "neutral"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                    )}
                  >
                    {reviewOutput.sentiment} sentiment
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    {(reviewerName || "C")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                      {reviewerName || "Customer"}
                    </p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={cn(
                            "h-3 w-3",
                            s <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-zinc-300 dark:text-zinc-600"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {reviewText}
                </p>

                <div className="mt-4 border-l-2 border-indigo-500 pl-3.5">
                  <p className="text-[11px] font-semibold text-zinc-900 dark:text-white">
                    Response from {state.brain.businessName} (Owner)
                  </p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                    {reviewOutput
                      ? reviewOutput.reply
                      : "Click Generate to draft a warm, on-brand reply aligned with your Business Brain."}
                  </p>
                </div>
              </div>

              {reviewOutput?.tip && (
                <p className="mt-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.07] px-3.5 py-2.5 text-[11px] text-indigo-700 dark:text-indigo-300">
                  <span className="font-semibold">Tip:</span> {reviewOutput.tip}
                </p>
              )}
            </div>

            {reviewOutput && (
              <div className="mt-4 flex items-center justify-between border-t border-zinc-200/70 pt-3.5 dark:border-white/[0.07]">
                <span className="font-mono text-[11px] text-zinc-400">
                  {reviewOutput.reply.length} characters
                </span>
                <button
                  onClick={() => void copyText(reviewOutput.reply, "review")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  {copiedId === "review" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === "review" ? "Copied" : "Copy Reply"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saved Promo & Review History */}
      <div className="bento-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
            Saved Studio History ({state.studioHistory.length})
          </h3>
          {state.studioHistory.length > 0 && (
            <button
              onClick={clearStudioHistory}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
        {state.studioHistory.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Generated promo images &amp; review replies appear here automatically.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {state.studioHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="group flex gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5 transition-colors hover:border-indigo-500/35 dark:border-white/[0.06] dark:bg-white/[0.025]"
              >
                {item.kind === "promo_image" && item.imageDataUrl && (
                  <button
                    onClick={() => handleLoadHistoryItem(item)}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-white/10"
                    title="Reload into preview"
                  >
                    <img
                      src={item.imageDataUrl}
                      alt={item.headline || "Promo"}
                      className="h-full w-full object-cover"
                    />
                  </button>
                )}

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="truncate font-semibold uppercase tracking-wide text-indigo-500">
                        {item.kind === "promo_image"
                          ? `${item.vibe || "Promo"} · ${item.aspectRatio || "1:1"}`
                          : item.platform}
                      </span>
                      <span className="shrink-0 font-mono text-zinc-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {item.headline ? `${item.headline} — ` : ""}
                      {item.output}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-[10px] font-medium">
                    <button
                      onClick={() => handleLoadHistoryItem(item)}
                      className="text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {item.kind === "promo_image" ? "Preview" : "Copy"}
                    </button>
                    {item.kind === "promo_image" && item.ctaUrl && (
                      <button
                        onClick={() =>
                          void copyText(
                            `${item.output}\n\n${item.ctaLabel || "Book Now"}: ${item.ctaUrl}`,
                            item.id,
                            "Caption + link copied"
                          )
                        }
                        className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      >
                        Copy Note
                      </button>
                    )}
                    {item.kind === "promo_image" && item.imageDataUrl && (
                      <button
                        onClick={() =>
                          handleDownloadPng(
                            item.imageDataUrl!,
                            item.aspectRatio || "1:1",
                            item.headline || "promo"
                          )
                        }
                        className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      >
                        PNG
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
