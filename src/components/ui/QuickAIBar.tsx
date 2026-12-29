"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Mic,
  MicOff,
  Sparkles,
  X,
  FileText,
  Kanban,
  Inbox,
  Copy,
  RefreshCw,
  ArrowRight,
  Globe,
  Check,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { cn, formatCurrency } from "@/lib/utils";
import type { QuickActionAIResult } from "@/types";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

const EXAMPLE_NOTES = [
  "Rahul ko 2500 ka facial quote bhej do Friday 4pm",
  "Add lead Megha Joshi Bridal Package 22000 Wed morning",
  "Reply to Neha that Keratin is 6500 and free valet parking",
];

export function QuickAIBar() {
  const {
    state,
    quickAIOpen,
    setQuickAIOpen,
    callAI,
    openInvoiceFromDraft,
    createLeadFromQuickAI,
    openReplyFromQuickAI,
    pushToast,
  } = useApp();

  const [text, setText] = useState("");
  const [lang, setLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuickActionAIResult | null>(null);
  const [source, setSource] = useState<"gemini" | "demo">("demo");
  const [copied, setCopied] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    if (!quickAIOpen) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickAIOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [quickAIOpen, setQuickAIOpen]);

  const toggleDictation = () => {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;

    const baseText = text.trim() ? `${text.trim()} ` : "";
    rec.onresult = (event) => {
      let spoken = "";
      for (let i = 0; i < event.results.length; i++) {
        spoken += event.results[i][0].transcript;
      }
      setText(baseText + spoken);
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    setLoading(true);
    try {
      const res = await callAI<QuickActionAIResult>({
        mode: "quick_action",
        brain: state.brain,
        roughText: cleaned,
        language: lang,
      });
      setResult(res.data);
      setSource(res.source);
    } catch (err) {
      pushToast({
        title: "Quick AI failed",
        description: err instanceof Error ? err.message : "Could not parse note",
        tone: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExecutePrimary = () => {
    if (!result) return;
    setQuickAIOpen(false);
    if (result.intent === "invoice") {
      openInvoiceFromDraft({
        docType: "quote",
        customerName: result.customerName,
        customerContact: result.customerContact,
        service: result.service,
        quantity: Math.max(1, result.quantity || 1),
        unitPrice: result.amount || state.brain.services[0]?.price || 2500,
        notes: result.notes,
      });
      pushToast({
        title: `Opened pre-filled quote for ${result.customerName}`,
        tone: "success",
      });
    } else if (result.intent === "lead") {
      createLeadFromQuickAI(result);
    } else {
      openReplyFromQuickAI(result);
    }
    setResult(null);
    setText("");
  };

  const handleCopyReply = async () => {
    if (!result?.replyDraft) return;
    try {
      await navigator.clipboard.writeText(result.replyDraft);
      setCopied(true);
      pushToast({ title: "Draft reply copied", tone: "success" });
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      pushToast({ title: "Copy failed", tone: "error" });
    }
  };

  const intentMeta = {
    invoice: {
      label: "Quote / Invoice",
      icon: FileText,
      color: "border-indigo-500/35 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300",
      action: "Create Pre-Filled Quote",
    },
    lead: {
      label: "New CRM Lead",
      icon: Kanban,
      color: "border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
      action: "Add to Pipeline Board",
    },
    reply: {
      label: "Customer Reply",
      icon: Inbox,
      color: "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300",
      action: "Open Draft in Inbox",
    },
  };

  return (
    <AnimatePresence>
      {quickAIOpen && (
        <div className="no-print fixed inset-0 z-[105] flex items-start justify-center px-4 pt-[10vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickAIOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-500/25 bg-white/95 shadow-[0_0_60px_-15px_rgba(99,102,241,0.45)] backdrop-blur-2xl dark:bg-[#111116]/95"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 px-4 py-3 dark:border-white/[0.07]">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h2 className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Quick AI Action Bar
                  </h2>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Speak or type rough English, Hindi, or Hinglish
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {speechSupported && (
                  <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[10px] font-medium dark:border-white/10 dark:bg-white/[0.05]">
                    {(["en-IN", "hi-IN"] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors",
                          lang === code
                            ? "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.15] dark:text-white"
                            : "text-zinc-500"
                        )}
                      >
                        <Globe className="h-2.5 w-2.5" />
                        {code === "en-IN" ? "EN-IN" : "HI-IN"}
                      </button>
                    ))}
                  </div>
                )}
                <kbd className="hidden rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400">
                  Ctrl+J
                </kbd>
                <button
                  onClick={() => setQuickAIOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10"
                  aria-label="Close Quick AI Bar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleAnalyze} className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                {/* Pulsing Mic Ring Button (gracefully hidden if unsupported) */}
                {speechSupported ? (
                  <button
                    type="button"
                    onClick={toggleDictation}
                    title={listening ? "Stop voice dictation" : `Start dictation (${lang})`}
                    className={cn(
                      "relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-all",
                      listening
                        ? "border-rose-500/60 bg-rose-500/15 text-rose-500 shadow-[0_0_24px_-4px_rgba(244,63,94,0.8)]"
                        : "border-indigo-500/30 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 dark:text-indigo-300"
                    )}
                  >
                    {listening && (
                      <span className="absolute inset-0 animate-ping rounded-2xl border-2 border-rose-400/70" />
                    )}
                    {listening ? (
                      <MicOff className="relative z-10 h-4.5 w-4.5" />
                    ) : (
                      <Mic className="relative z-10 h-4.5 w-4.5" />
                    )}
                  </button>
                ) : (
                  <div
                    className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-dashed border-zinc-300 text-zinc-400 dark:border-white/10"
                    title="Voice dictation isn't supported in this browser — type your note instead."
                  >
                    <MicOff className="h-4 w-4 opacity-50" />
                  </div>
                )}

                <textarea
                  autoFocus
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleAnalyze();
                    }
                  }}
                  placeholder={
                    listening
                      ? "Listening... speak naturally in Hindi, Hinglish or English"
                      : `e.g. "Rahul ko 2500 ka facial quote bhej do Friday 4pm"`
                  }
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100"
                />
              </div>

              {/* Example chips */}
              {!result && (
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_NOTES.map((ex) => (
                    <button
                      type="button"
                      key={ex}
                      onClick={() => setText(ex)}
                      className="rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2 py-1 text-[10.5px] text-zinc-600 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-indigo-300"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[10.5px] text-zinc-400">
                  {speechSupported
                    ? listening
                      ? "Tap mic to stop · Listening..."
                      : "Enter to parse · Shift+Enter for new line"
                    : "Browser dictation unavailable — text mode active"}
                </span>
                <button
                  type="submit"
                  disabled={loading || !text.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  {loading ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {loading ? "Parsing..." : "Parse with AI"}
                </button>
              </div>
            </form>

            {/* Structured Result Preview Card */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="border-t border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-white/[0.07] dark:bg-white/[0.025]"
                >
                  {(() => {
                    const meta = intentMeta[result.intent] ?? intentMeta.lead;
                    const Icon = meta.icon;
                    return (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                              meta.color
                            )}
                          >
                            <Icon className="h-3 w-3" />
                            Detected: {meta.label}
                          </span>
                          <span className="font-mono text-[10px] text-zinc-400">
                            {result.confidence}% match · {source === "gemini" ? "Gemini Live" : "Demo"}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                          {result.summary}
                        </p>

                        <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                          <div className="rounded-lg border border-zinc-200/70 bg-white px-2.5 py-1.5 dark:border-white/[0.06] dark:bg-black/25">
                            <span className="block text-[9.5px] uppercase text-zinc-400">Client</span>
                            <span className="truncate font-medium text-zinc-900 dark:text-white">
                              {result.customerName}
                            </span>
                          </div>
                          <div className="rounded-lg border border-zinc-200/70 bg-white px-2.5 py-1.5 dark:border-white/[0.06] dark:bg-black/25">
                            <span className="block text-[9.5px] uppercase text-zinc-400">Service</span>
                            <span className="block truncate font-medium text-zinc-900 dark:text-white">
                              {result.service}
                            </span>
                          </div>
                          <div className="rounded-lg border border-zinc-200/70 bg-white px-2.5 py-1.5 dark:border-white/[0.06] dark:bg-black/25">
                            <span className="block text-[9.5px] uppercase text-zinc-400">Amount</span>
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300">
                              {formatCurrency(
                                (result.amount || 0) * Math.max(1, result.quantity || 1),
                                state.brain.currency
                              )}
                            </span>
                          </div>
                          <div className="rounded-lg border border-zinc-200/70 bg-white px-2.5 py-1.5 dark:border-white/[0.06] dark:bg-black/25">
                            <span className="block text-[9.5px] uppercase text-zinc-400">When</span>
                            <span className="font-mono font-medium text-zinc-900 dark:text-white">
                              {result.preferredTime}
                            </span>
                          </div>
                        </div>

                        {result.replyDraft && (
                          <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 text-[11.5px] leading-relaxed text-zinc-700 dark:border-white/[0.07] dark:bg-black/30 dark:text-zinc-300">
                            {result.replyDraft}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {result.replyDraft && (
                            <button
                              type="button"
                              onClick={() => void handleCopyReply()}
                              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
                            >
                              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              {copied ? "Copied" : "Copy Draft"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleExecutePrimary}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-500"
                          >
                            {meta.action}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
