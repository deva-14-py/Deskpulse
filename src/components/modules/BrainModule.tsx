"use client";

import React, { useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Plug,
  Copy,
  RefreshCw,
  RotateCcw,
  Download,
  Upload,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  KeyRound,
  Building2,
  Clock,
  HelpCircle,
  Tag,
  Cloud,
  CloudUpload,
  LogIn,
  LogOut,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { APP_CONFIG, CURRENCY_OPTIONS, type CurrencyCode } from "@/config/app";
import { INDUSTRY_PRESETS } from "@/data/seed";
import { cn, createId } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/BrandMarks";

export function BrainModule() {
  const {
    state,
    updateBrain,
    aiStatus,
    refreshAIStatus,
    supabaseConfigured,
    authUser,
    cloudSyncStatus,
    lastSyncedAt,
    setAuthModalOpen,
    syncLocalToAccount,
    hydrateFromCloud,
    signOut,
    resetAllData,
    importStateJson,
    startDemoTour,
    demoTourActive,
    pushToast,
  } = useApp();

  const { brain } = state;
  const [testingKey, setTestingKey] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleTestAI = async () => {
    setTestingKey(true);
    const fresh = await refreshAIStatus();
    setTestingKey(false);
    pushToast({
      title: fresh.configured ? "Gemini API Key detected" : "Running in local Demo Mode",
      description: fresh.configured
        ? `Using model: ${fresh.model}`
        : "Add GEMINI_API_KEY in .env.local and restart dev server.",
      tone: fresh.configured ? "success" : "warning",
    });
  };

  const applyPreset = (key: keyof typeof INDUSTRY_PRESETS) => {
    const preset = INDUSTRY_PRESETS[key];
    if (!preset) return;
    updateBrain((prev) => ({
      ...prev,
      businessName: preset.businessName ?? prev.businessName,
      category: preset.category ?? prev.category,
      tagline: preset.tagline ?? prev.tagline,
      services: preset.services ? structuredClone(preset.services) : prev.services,
      faqs: preset.faqs ? structuredClone(preset.faqs) : prev.faqs,
    }));
    pushToast({
      title: `Loaded ${preset.businessName} preset`,
      description: "AI Inbox & Invoice Catalog updated instantly.",
      tone: "success",
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_CONFIG.name.toLowerCase()}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Workspace exported as JSON", tone: "success" });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importStateJson(text);
    e.target.value = "";
  };

  const copyWebhook = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      pushToast({ title: "Webhook URL copied", tone: "success" });
    } catch {
      pushToast({ title: "Copy failed", tone: "error" });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Business Brain & Connections
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Single source of truth. Every AI reply, quote & caption strictly obeys this knowledge base.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            onClick={resetAllData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Empty Workspace Helper */}
      {!brain.businessName && brain.services.length === 0 && (
        <div className="bento-card flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-white">
              Start building your real Business Brain
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Fill in your business name, timings, services, and FAQs below — or load a preset / preview Aura Glow Studio in Demo Tour.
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

      {/* Industry Preset Switcher */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-200">
          <Sparkles className="h-4 w-4 text-indigo-500" />
          Quick Industry Preset:
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["salon", "Salon & Wellness"],
              ["dental", "Dental Clinic"],
              ["bakery", "Artisan Bakery"],
              ["interiors", "Home Interiors"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => applyPreset(key)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-500/50 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Settings Bento Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Identity (7 cols) */}
        <div className="bento-card space-y-4 p-5 xl:col-span-7">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Business Identity
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: "Business Name", key: "businessName" as const },
              { label: "Category", key: "category" as const },
              { label: "Owner Name", key: "ownerName" as const },
              { label: "Phone / WhatsApp", key: "phone" as const },
              { label: "Business Email", key: "email" as const },
              { label: "Website", key: "website" as const },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                  {field.label}
                </label>
                <input
                  value={brain[field.key]}
                  onChange={(e) =>
                    updateBrain((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-500">Address</label>
            <input
              value={brain.address}
              onChange={(e) => updateBrain((prev) => ({ ...prev, address: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">Currency</label>
              <select
                value={brain.currency}
                onChange={(e) =>
                  updateBrain((prev) => ({
                    ...prev,
                    currency: e.target.value as CurrencyCode,
                  }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#0d0d11]"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">Tax Label</label>
              <input
                value={brain.taxLabel}
                onChange={(e) => updateBrain((prev) => ({ ...prev, taxLabel: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">Tax Rate (%)</label>
              <input
                type="number"
                value={brain.taxRate}
                onChange={(e) =>
                  updateBrain((prev) => ({ ...prev, taxRate: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-500">
              AI Brand Tone
            </label>
            <input
              value={brain.brandTone}
              onChange={(e) => updateBrain((prev) => ({ ...prev, brandTone: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                Booking & Cancellation Policy
              </label>
              <textarea
                rows={3}
                value={brain.bookingPolicy}
                onChange={(e) =>
                  updateBrain((prev) => ({ ...prev, bookingPolicy: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                Payment Instructions (Quotes & Invoices)
              </label>
              <textarea
                rows={3}
                value={brain.paymentInstructions}
                onChange={(e) =>
                  updateBrain((prev) => ({ ...prev, paymentInstructions: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
          </div>
        </div>

        {/* AI Engine & Autopilot (5 cols) */}
        <div className="space-y-5 xl:col-span-5">
          <div className="bento-card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Gemini API & Autopilot
                </h2>
              </div>
              <button
                onClick={handleTestAI}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 hover:border-indigo-500/40 dark:border-white/10 dark:text-zinc-300"
              >
                <RefreshCw className={cn("h-3 w-3", testingKey && "animate-spin")} />
                Check
              </button>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-xs dark:border-white/[0.08] dark:bg-white/[0.025]">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Status</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 font-medium",
                    aiStatus.configured ? "text-emerald-500" : "text-amber-500"
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {aiStatus.configured ? "Live Gemini Connected" : "Demo Simulator Active"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Text Model</span>
                <code className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/10">
                  {aiStatus.model}
                </code>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Image Model</span>
                <code className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/10">
                  {aiStatus.imageModel || "gemini-2.5-flash-image"}
                </code>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Set <code className="font-mono text-zinc-700 dark:text-zinc-200">GEMINI_API_KEY</code> in{" "}
                <code className="font-mono text-zinc-700 dark:text-zinc-200">.env.local</code>. Change both default models in{" "}
                <code className="font-mono text-zinc-700 dark:text-zinc-200">src/config/app.ts</code>.
              </p>
            </div>

            {/* Autopilot Toggles */}
            <div className="space-y-3">
              {(
                [
                  {
                    key: "autoSendReplies" as const,
                    label: "Auto-send AI Replies",
                    desc: "Off = hold drafts for owner approval before sending.",
                  },
                  {
                    key: "strictKnowledgeBaseOnly" as const,
                    label: "Strict KB Guardrails",
                    desc: "Prevents AI from inventing prices or policies.",
                  },
                  {
                    key: "showConfidenceScores" as const,
                    label: "Show Match Confidence",
                    desc: "Displays extraction accuracy badge in Inbox.",
                  },
                ] as const
              ).map((opt) => {
                const enabled = brain.autopilot[opt.key];
                return (
                  <button
                    key={opt.key}
                    onClick={() =>
                      updateBrain((prev) => ({
                        ...prev,
                        autopilot: {
                          ...prev.autopilot,
                          [opt.key]: !prev.autopilot[opt.key],
                        },
                      }))
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/60 px-3.5 py-2.5 text-left dark:border-white/[0.06] dark:bg-white/[0.02]"
                  >
                    <div>
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{opt.desc}</p>
                    </div>
                    <span
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                        enabled ? "bg-indigo-500" : "bg-zinc-300 dark:bg-zinc-700"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
                          enabled ? "translate-x-4" : "translate-x-0.5"
                        )}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operating Timings */}
          <div className="bento-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Operating Timings
              </h2>
            </div>
            <div className="space-y-2">
              {brain.timings.map((t, idx) => (
                <div key={t.day} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-mono text-[11px] font-medium text-zinc-500">
                    {t.day}
                  </span>
                  <input
                    type="time"
                    disabled={t.closed}
                    value={t.open}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        timings: prev.timings.map((row, i) =>
                          i === idx ? { ...row, open: e.target.value } : row
                        ),
                      }))
                    }
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <span className="text-zinc-400">–</span>
                  <input
                    type="time"
                    disabled={t.closed}
                    value={t.close}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        timings: prev.timings.map((row, i) =>
                          i === idx ? { ...row, close: e.target.value } : row
                        ),
                      }))
                    }
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <button
                    onClick={() =>
                      updateBrain((prev) => ({
                        ...prev,
                        timings: prev.timings.map((row, i) =>
                          i === idx ? { ...row, closed: !row.closed } : row
                        ),
                      }))
                    }
                    className={cn(
                      "ml-auto rounded-md px-2 py-1 text-[10px] font-medium",
                      t.closed
                        ? "bg-rose-500/15 text-rose-500"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                    )}
                  >
                    {t.closed ? "Closed" : "Open"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Services & Pricing Catalog (7 cols) */}
        <div className="bento-card p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Services & Pricing Catalog ({brain.services.length})
              </h2>
            </div>
            <button
              onClick={() =>
                updateBrain((prev) => ({
                  ...prev,
                  services: [
                    ...prev.services,
                    {
                      id: createId("srv"),
                      name: "New Service",
                      price: 1500,
                      unit: "60 min",
                      description: "Brief description for the AI to quote.",
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-500/25 dark:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Service
            </button>
          </div>

          <div className="space-y-3">
            {brain.services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]"
              >
                <div className="grid grid-cols-12 items-center gap-2">
                  <input
                    value={srv.name}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === srv.id ? { ...s, name: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-6 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-white/10 dark:bg-[#0d0d11]"
                  />
                  <input
                    type="number"
                    value={srv.price}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === srv.id ? { ...s, price: Number(e.target.value) } : s
                        ),
                      }))
                    }
                    className="col-span-3 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 font-mono text-xs dark:border-white/10 dark:bg-[#0d0d11]"
                  />
                  <input
                    value={srv.unit}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === srv.id ? { ...s, unit: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-2 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-center text-[11px] dark:border-white/10 dark:bg-[#0d0d11]"
                  />
                  <button
                    onClick={() =>
                      updateBrain((prev) => ({
                        ...prev,
                        services: prev.services.filter((s) => s.id !== srv.id),
                      }))
                    }
                    className="col-span-1 flex justify-center text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  value={srv.description}
                  onChange={(e) =>
                    updateBrain((prev) => ({
                      ...prev,
                      services: prev.services.map((s) =>
                        s.id === srv.id ? { ...s, description: e.target.value } : s
                      ),
                    }))
                  }
                  placeholder="Short description"
                  className="mt-2 w-full rounded-lg border border-zinc-200/70 bg-white/70 px-2.5 py-1 text-[11px] text-zinc-600 dark:border-white/[0.06] dark:bg-black/20 dark:text-zinc-300"
                />
              </div>
            ))}
          </div>
        </div>

        {/* FAQs (5 cols) */}
        <div className="bento-card p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                FAQs ({brain.faqs.length})
              </h2>
            </div>
            <button
              onClick={() =>
                updateBrain((prev) => ({
                  ...prev,
                  faqs: [
                    ...prev.faqs,
                    { id: createId("faq"), question: "New question?", answer: "Short clear answer." },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add FAQ
            </button>
          </div>
          <div className="space-y-3">
            {brain.faqs.map((faq) => (
              <div
                key={faq.id}
                className="space-y-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={faq.question}
                    onChange={(e) =>
                      updateBrain((prev) => ({
                        ...prev,
                        faqs: prev.faqs.map((f) =>
                          f.id === faq.id ? { ...f, question: e.target.value } : f
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-white/10 dark:bg-[#0d0d11]"
                  />
                  <button
                    onClick={() =>
                      updateBrain((prev) => ({
                        ...prev,
                        faqs: prev.faqs.filter((f) => f.id !== faq.id),
                      }))
                    }
                    className="text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) =>
                    updateBrain((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((f) =>
                        f.id === faq.id ? { ...f, answer: e.target.value } : f
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-zinc-200/70 bg-white/70 px-2.5 py-1 text-[11px] text-zinc-600 dark:border-white/[0.06] dark:bg-black/20 dark:text-zinc-300"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cloud Account & Supabase Persistence */}
      <div className="bento-card p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-500">
              <Cloud className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Cloud Account &amp; Supabase Sync
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {authUser ? (
                  <>
                    Signed in as <span className="font-medium text-zinc-900 dark:text-zinc-100">{authUser.email}</span> · Status:{" "}
                    <span className="font-mono capitalize">{cloudSyncStatus}</span>
                    {lastSyncedAt
                      ? ` (${new Date(lastSyncedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })})`
                      : ""}
                  </>
                ) : supabaseConfigured ? (
                  "Running in Guest / Local Mode (localStorage fallback). Sign in to sync across devices."
                ) : (
                  "Running in Local Mode. Add NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable cloud sync."
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authUser ? (
              <>
                <button
                  onClick={() => void syncLocalToAccount()}
                  disabled={cloudSyncStatus === "saving"}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  Sync local data to account
                </button>
                <button
                  onClick={() => void hydrateFromCloud()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", cloudSyncStatus === "hydrating" && "animate-spin")} />
                  Pull Cloud
                </button>
                <button
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Phase 2 Integration Placeholders */}
      <div className="bento-card p-5">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Plug className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Channel Connections (Phase 2 Ready)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Store real OAuth/API secrets in <code className="font-mono">.env.local</code> on deployment
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(
            [
              {
                key: "whatsapp" as const,
                title: "WhatsApp Business Cloud",
                envHint: "WHATSAPP_ACCESS_TOKEN",
                badgeColor: "emerald",
                icon: <WhatsAppIcon className="h-4 w-4 text-emerald-500" />,
              },
              {
                key: "gmail" as const,
                title: "Gmail / Google Workspace",
                envHint: "GOOGLE_CLIENT_SECRET",
                badgeColor: "indigo",
                icon: <span className="text-xs font-bold text-indigo-500">M</span>,
              },
              {
                key: "googleBusiness" as const,
                title: "Google Business Reviews",
                envHint: "GBP_ACCOUNT_ID",
                badgeColor: "amber",
                icon: <span className="text-xs font-bold text-amber-500">G</span>,
              },
            ] as const
          ).map((ch) => {
            const conn = brain.connections[ch.key];
            return (
              <div
                key={ch.key}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.025]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-white/[0.05]">
                        {ch.icon}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                          {ch.title}
                        </p>
                        <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          {conn.identifier}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[10px]">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-medium",
                        conn.connected
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                          : "border-zinc-300 bg-zinc-100 text-zinc-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400"
                      )}
                    >
                      {conn.statusLabel}
                    </span>
                    <code className="font-mono text-zinc-400">{ch.envHint}</code>
                  </div>

                  <div className="mt-3">
                    <label className="mb-1 block text-[10px] text-zinc-400">
                      API Key Placeholder (Phase 2)
                    </label>
                    <input
                      disabled
                      placeholder="Configure securely in .env.local"
                      className="w-full cursor-not-allowed rounded-lg border border-dashed border-zinc-300 bg-zinc-100/80 px-2.5 py-1.5 font-mono text-[10px] text-zinc-400 dark:border-white/10 dark:bg-black/25"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-200/70 pt-2.5 dark:border-white/[0.06]">
                  <button
                    onClick={() => void copyWebhook(conn.webhookUrl)}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-500 hover:text-indigo-500"
                  >
                    <Copy className="h-3 w-3" />
                    Webhook URL
                  </button>
                  <button
                    onClick={() =>
                      pushToast({
                        title: `${ch.title} is ready for Phase 2`,
                        description: `Use the simulator today; paste ${ch.envHint} in .env.local when deploying live.`,
                        tone: "default",
                      })
                    }
                    className="text-[10px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Setup Guide
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
