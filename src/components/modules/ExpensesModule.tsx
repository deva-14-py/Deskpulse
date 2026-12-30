"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  UploadCloud,
  ReceiptText,
  Download,
  Plus,
  Trash2,
  Sparkles,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Wallet,
  Percent,
  Search,
  Eye,
  X,
  AlertCircle,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { APP_CONFIG, CURRENCY_SYMBOLS } from "@/config/app";
import { SAMPLE_BILLS } from "@/data/seed";
import { cn, formatCurrency, todayISO } from "@/lib/utils";
import type { ExpenseCategory, ExpenseScanAIResult } from "@/types";

const CATEGORIES: ExpenseCategory[] = [
  "Supplies",
  "Utilities",
  "Rent",
  "Marketing",
  "Staff",
  "Other",
];

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Supplies: "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300",
  Utilities: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300",
  Rent: "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300",
  Marketing: "border-pink-500/30 bg-pink-500/10 text-pink-600 dark:text-pink-300",
  Staff: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Other: "border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
};

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

interface ChartTipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
  symbol: string;
}

function CompareTooltip({ active, payload, label, symbol }: ChartTipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-zinc-200/80 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#131318]/95">
      <p className="mb-1.5 font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-white">
              {symbol}
              {Math.round(entry.value).toLocaleString("en-IN")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function ExpensesModule() {
  const {
    state,
    stats,
    callAI,
    addExpense,
    updateExpense,
    deleteExpense,
    demoTourActive,
    isGuestMode,
    startDemoTour,
    pushToast,
  } = useApp();
  const { theme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<ExpenseCategory | "All">("All");
  const [modalThumb, setModalThumb] = useState<string | null>(null);

  const sym = CURRENCY_SYMBOLS[state.brain.currency] ?? "₹";

  const filteredExpenses = useMemo(() => {
    return state.expenses.filter((ex) => {
      if (catFilter !== "All" && ex.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          ex.vendor.toLowerCase().includes(q) ||
          ex.summary.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.expenses, catFilter, search]);

  // Build compact Revenue vs Expenses comparison chart across recent 4 months
  const comparisonData = useMemo(() => {
    const now = new Date();
    const months = [3, 2, 1, 0].map((offset) => {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      return { key, label, revenue: 0, expenses: 0 };
    });

    // Show baseline historical months only during Guest / Demo Tour mode so brand-new cloud accounts see honest zeros
    if (demoTourActive || (isGuestMode && state.expenses.length > 0)) {
      const baseline = [
        { revenue: 72000, expenses: 46500 },
        { revenue: 88500, expenses: 51200 },
        { revenue: 96400, expenses: 54800 },
        { revenue: 0, expenses: 0 },
      ];
      months.forEach((m, idx) => {
        m.revenue = baseline[idx].revenue;
        m.expenses = baseline[idx].expenses;
      });
    }

    // Current month pulls live won/paid Revenue & live Expenses
    const currentMonth = months[3];
    for (const ex of state.expenses) {
      const exMonth = ex.date.slice(0, 7);
      const bucket = months.find((m) => m.key === exMonth);
      if (bucket) bucket.expenses += ex.totalAmount || 0;
      else currentMonth.expenses += ex.totalAmount || 0;
    }
    currentMonth.revenue += stats.wonRevenue;

    return months;
  }, [state.expenses, stats.wonRevenue, demoTourActive, isGuestMode]);

  const processFile = async (file: File) => {
    setUploadError(null);
    if (!ALLOWED_TYPES.has(file.type)) {
      const msg = "Please upload a PNG, JPG, or WEBP receipt image.";
      setUploadError(msg);
      pushToast({ title: "Unsupported file type", description: msg, tone: "error" });
      return;
    }
    if (file.size > APP_CONFIG.maxReceiptBytes) {
      const msg = "Image exceeds the 4 MB limit. Please compress or pick a smaller photo.";
      setUploadError(msg);
      pushToast({ title: "File too large", description: msg, tone: "error" });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setPreviewUrl(dataUrl);

      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      setScanning(true);

      try {
        const res = await callAI<ExpenseScanAIResult>({
          mode: "expense_scan",
          brain: state.brain,
          image: {
            base64,
            mimeType: file.type as "image/png" | "image/jpeg" | "image/webp",
          },
          fileName: file.name,
        });

        const d = res.data;
        const safeCat: ExpenseCategory = CATEGORIES.includes(d.category)
          ? d.category
          : "Other";

        addExpense({
          vendor: d.vendor || "Scanned Vendor",
          date: /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : todayISO(0),
          category: safeCat,
          taxAmount: Math.max(0, Number(d.taxAmount) || 0),
          totalAmount: Math.max(0, Number(d.totalAmount) || 0),
          summary: d.summary || file.name,
          thumbnailUrl: dataUrl,
          source: res.source,
        });

        pushToast({
          title: `Extracted ${d.vendor || "receipt"}`,
          description: `${formatCurrency(Number(d.totalAmount) || 0, state.brain.currency)} · ${
            res.source === "gemini" ? res.model : "Demo Simulator"
          }`,
          tone: "success",
        });
      } catch (err) {
        pushToast({
          title: "Receipt scan failed",
          description: err instanceof Error ? err.message : "Could not extract fields",
          tone: "error",
        });
      } finally {
        setScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSampleBill = async (idx: number) => {
    const sample = SAMPLE_BILLS[idx % SAMPLE_BILLS.length];
    setUploadError(null);
    setPreviewUrl(sample.thumbnailUrl);
    setScanning(true);
    try {
      const res = await callAI<ExpenseScanAIResult>({
        mode: "expense_scan",
        brain: state.brain,
        fileName: sample.fileName,
      });

      const d = res.data;
      addExpense({
        vendor: d.vendor || sample.vendor,
        date: d.date || sample.date,
        category: CATEGORIES.includes(d.category) ? d.category : sample.category,
        taxAmount: Number(d.taxAmount) || sample.taxAmount,
        totalAmount: Number(d.totalAmount) || sample.totalAmount,
        summary: d.summary || sample.summary,
        thumbnailUrl: sample.thumbnailUrl,
        source: res.source,
      });

      pushToast({
        title: `Sample bill scanned: ${sample.label}`,
        description: `${formatCurrency(Number(d.totalAmount) || sample.totalAmount, state.brain.currency)} added to ledger.`,
        tone: "success",
      });
    } catch {
      addExpense({
        vendor: sample.vendor,
        date: sample.date,
        category: sample.category,
        taxAmount: sample.taxAmount,
        totalAmount: sample.totalAmount,
        summary: sample.summary,
        thumbnailUrl: sample.thumbnailUrl,
        source: "demo",
      });
    } finally {
      setScanning(false);
    }
  };

  const handleAddManual = () => {
    addExpense({
      vendor: "New Vendor",
      date: todayISO(0),
      category: "Supplies",
      taxAmount: 0,
      totalAmount: 1000,
      summary: "Edit inline to update details",
      source: "manual",
    });
    pushToast({ title: "Blank expense row added" });
  };

  const handleExportCSV = () => {
    const header = ["Date", "Vendor", "Category", "Tax/GST", "Total", "Summary", "Source"];
    const rows = state.expenses.map((ex) => [
      ex.date,
      ex.vendor,
      ex.category,
      ex.taxAmount,
      ex.totalAmount,
      ex.summary,
      ex.source,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_CONFIG.name.toLowerCase()}-expenses-${todayISO(0)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Expenses exported as CSV", tone: "success" });
  };

  const gridColor = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.07)";
  const tickColor = theme === "dark" ? "#71717a" : "#64748b";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Expenses & Bill Scanner
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Upload receipt photos to extract vendor, GST & totals with AI — synced with Won Revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleAddManual}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Manual Entry
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Won / Paid Revenue",
            value: stats.wonRevenue,
            sub: "From Pipeline Won & Paid Invoices",
            icon: TrendingUp,
            color: "text-emerald-500 dark:text-emerald-400",
          },
          {
            label: "Total Expenses",
            value: stats.totalExpenses,
            sub: `${state.expenses.length} recorded bills`,
            icon: TrendingDown,
            color: "text-rose-500 dark:text-rose-400",
          },
          {
            label: "Net Estimate",
            value: stats.netEstimate,
            sub: stats.netEstimate >= 0 ? "Healthy positive margin" : "Monitor outgoing spend",
            icon: Wallet,
            color:
              stats.netEstimate >= 0
                ? "text-indigo-500 dark:text-indigo-400"
                : "text-amber-500 dark:text-amber-400",
          },
          {
            label: "GST / Tax Logged",
            value: stats.totalTaxPaid,
            sub: "Potential input tax credit",
            icon: Percent,
            color: "text-violet-500 dark:text-violet-400",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bento-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </span>
                <Icon className={cn("h-3.5 w-3.5", kpi.color)} />
              </div>
              <p
                className={cn(
                  "mt-2 font-mono text-2xl font-semibold tracking-tight",
                  kpi.label === "Net Estimate" && kpi.value < 0
                    ? "text-rose-500"
                    : "text-zinc-900 dark:text-white"
                )}
              >
                <AnimatedNumber value={kpi.value} prefix={sym} />
              </p>
              <p className="mt-0.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Scanner + Revenue vs Expenses Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dropzone Scanner (5 cols) */}
        <div className="bento-card flex flex-col p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText className="h-4 w-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                AI Receipt Scanner
              </h2>
            </div>
            <span className="font-mono text-[10px] text-zinc-400">PNG · JPG · WEBP ≤ 4 MB</span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void processFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "mt-4 flex min-h-[175px] flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all",
              dragActive
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-zinc-300/80 bg-zinc-50/70 hover:border-indigo-500/50 dark:border-white/[0.12] dark:bg-white/[0.02]"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processFile(file);
                e.target.value = "";
              }}
              className="hidden"
            />

            {scanning ? (
              <div className="flex flex-col items-center gap-2.5">
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
                  <RefreshCw className="h-5 w-5 animate-spin" />
                </div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  Scanning receipt with AI...
                </p>
                <p className="text-[11px] text-zinc-500">Extracting vendor, GST & total</p>
              </div>
            ) : previewUrl ? (
              <div className="flex items-center gap-4 text-left">
                <img
                  src={previewUrl}
                  alt="Uploaded bill preview"
                  className="h-24 w-20 rounded-xl border border-zinc-200 object-cover shadow-md dark:border-white/10"
                />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Receipt preview ready
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Click or drop another bill photo to scan again.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Drop bill photo here or click to browse
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Extracts vendor, date, category, GST & total automatically
                </p>
              </>
            )}
          </div>

          {uploadError && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {uploadError}
            </div>
          )}

          {/* Sample Bill Demo Triggers */}
          <div className="mt-3.5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              No receipt handy? Try a sample bill:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_BILLS.map((sb, i) => (
                <button
                  key={sb.id}
                  disabled={scanning}
                  onClick={() => void handleSampleBill(i)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-indigo-300"
                >
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  {sb.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Revenue vs Expenses Recharts BarChart (7 cols) */}
        <div className="bento-card p-5 lg:col-span-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Revenue vs Expenses
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Current month updates live from Won deals, Paid invoices & scanned bills
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Expenses
              </span>
            </div>
          </div>

          <div className="mt-4 h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  tickFormatter={(v: number) => `${sym}${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<CompareTooltip symbol={sym} />} />
                <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={38} />
                <Bar dataKey="expenses" name="Expenses" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Editable Expense Table */}
      <div className="bento-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200/80 p-4 sm:flex-row sm:items-center dark:border-white/[0.07]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors",
                  catFilter === cat
                    ? "bg-zinc-900 text-white dark:bg-white/[0.12] dark:text-white"
                    : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/[0.05]"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor or note..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.04]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200/70 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">
                <th className="px-4 py-3">Vendor / Summary</th>
                <th className="w-32 px-3 py-3">Date</th>
                <th className="w-32 px-3 py-3">Category</th>
                <th className="w-24 px-3 py-3 text-right">Tax ({sym})</th>
                <th className="w-28 px-3 py-3 text-right">Total ({sym})</th>
                <th className="w-20 px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60 dark:divide-white/[0.05]">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-zinc-500">
                    <p className="font-medium text-zinc-700 dark:text-zinc-300">
                      {state.expenses.length === 0
                        ? "No expenses recorded yet"
                        : "No expenses match this filter."}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Upload a bill photo above, click Manual Entry, or preview sample expenses in Demo Tour.
                    </p>
                    {state.expenses.length === 0 && !demoTourActive && (
                      <button
                        onClick={startDemoTour}
                        className="mt-3 rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-900 dark:bg-purple-600 dark:hover:bg-purple-500"
                      >
                        Try Demo Tour
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((ex) => (
                  <tr
                    key={ex.id}
                    className="group transition-colors hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        {ex.thumbnailUrl ? (
                          <button
                            onClick={() => setModalThumb(ex.thumbnailUrl!)}
                            className="relative h-9 w-8 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-white/10"
                            title="View receipt"
                          >
                            <img
                              src={ex.thumbnailUrl}
                              alt={ex.vendor}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ) : (
                          <span className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-zinc-300 text-zinc-400 dark:border-white/10">
                            <ReceiptText className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <input
                            value={ex.vendor}
                            onChange={(e) =>
                              updateExpense(ex.id, (prev) => ({
                                ...prev,
                                vendor: e.target.value,
                              }))
                            }
                            className="w-full rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-zinc-900 focus:bg-zinc-100 focus:outline-none dark:text-white dark:focus:bg-white/[0.06]"
                          />
                          <input
                            value={ex.summary}
                            onChange={(e) =>
                              updateExpense(ex.id, (prev) => ({
                                ...prev,
                                summary: e.target.value,
                              }))
                            }
                            className="w-full rounded bg-transparent px-1 py-0.5 text-[11px] text-zinc-500 focus:bg-zinc-100 focus:outline-none dark:text-zinc-400 dark:focus:bg-white/[0.06]"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        value={ex.date}
                        onChange={(e) =>
                          updateExpense(ex.id, (prev) => ({ ...prev, date: e.target.value }))
                        }
                        className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 font-mono text-[11px] text-zinc-600 focus:border-indigo-500/40 focus:bg-zinc-50 focus:outline-none dark:text-zinc-300 dark:focus:bg-white/[0.05]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={ex.category}
                        onChange={(e) =>
                          updateExpense(ex.id, (prev) => ({
                            ...prev,
                            category: e.target.value as ExpenseCategory,
                          }))
                        }
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-medium focus:outline-none",
                          CATEGORY_COLORS[ex.category]
                        )}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white">
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={ex.taxAmount}
                        onChange={(e) =>
                          updateExpense(ex.id, (prev) => ({
                            ...prev,
                            taxAmount: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-20 rounded bg-transparent px-1.5 py-1 text-right font-mono text-xs text-zinc-600 focus:bg-zinc-100 focus:outline-none dark:text-zinc-300 dark:focus:bg-white/[0.06]"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={ex.totalAmount}
                        onChange={(e) =>
                          updateExpense(ex.id, (prev) => ({
                            ...prev,
                            totalAmount: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-24 rounded bg-transparent px-1.5 py-1 text-right font-mono text-xs font-semibold text-zinc-900 focus:bg-zinc-100 focus:outline-none dark:text-white dark:focus:bg-white/[0.06]"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {ex.thumbnailUrl && (
                          <button
                            onClick={() => setModalThumb(ex.thumbnailUrl!)}
                            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-white/10 dark:hover:text-white"
                            title="Preview receipt"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            deleteExpense(ex.id);
                            pushToast({ title: `Deleted ${ex.vendor}` });
                          }}
                          className="rounded-lg p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-500"
                          title="Delete row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Lightbox */}
      <AnimatePresence>
        {modalThumb && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalThumb(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 max-h-[85vh] max-w-md overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 p-2 shadow-2xl"
            >
              <button
                onClick={() => setModalThumb(null)}
                className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
                aria-label="Close receipt preview"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={modalThumb}
                alt="Receipt preview"
                className="max-h-[80vh] w-full rounded-xl object-contain"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
