"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  MessageSquareText,
  Clock,
  Flame,
  Zap,
  ArrowUpRight,
  Bell,
  CalendarCheck2,
  Sparkles,
  FileText,
  Radar,
  Kanban,
  ReceiptText,
  Wallet,
  Trophy,
  BrainCircuit,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { ChannelBadge, TemperatureBadge } from "@/components/ui/StatusBadge";
import { SIMULATOR_SCENARIOS } from "@/data/seed";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";

type ChartRange = 7 | 14 | 30;

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.34, delay: i * 0.045, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-zinc-200/80 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#131318]/95">
      <p className="mb-1.5 font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-5 text-xs">
            <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OverviewModule() {
  const {
    state,
    stats,
    setActiveModule,
    setSelectedEnquiryId,
    setQuickAIOpen,
    startDemoTour,
    demoTourActive,
    triggerSimulatedEnquiry,
    aiStatus,
    aiStage,
  } = useApp();
  const { theme } = useTheme();
  const [range, setRange] = useState<ChartRange>(14);

  const chartData = useMemo(() => state.chartSeries.slice(-range), [state.chartSeries, range]);

  const channelTotals = useMemo(() => {
    const wa = chartData.reduce((acc, d) => acc + d.whatsapp, 0);
    const em = chartData.reduce((acc, d) => acc + d.email, 0);
    const total = Math.max(1, wa + em);
    return {
      whatsapp: wa,
      email: em,
      waPct: Math.round((wa / total) * 100),
      emPct: Math.round((em / total) * 100),
    };
  }, [chartData]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const firstName = state.brain.ownerName.split(" ")[0] || "Owner";

  const statCards = [
    {
      label: "Enquiries Handled",
      value: stats.enquiriesHandled,
      decimals: 0,
      suffix: "",
      delta: "+18.4%",
      sub: `${stats.autoResolutionRate}% auto-resolved`,
      icon: MessageSquareText,
      accent: "text-indigo-500 dark:text-indigo-400",
      glow: "from-indigo-500/15 via-transparent to-transparent",
    },
    {
      label: "Time Saved",
      value: stats.timeSavedHours,
      decimals: 1,
      suffix: "h",
      delta: "+3.2h",
      sub: "This month by AI desk",
      icon: Clock,
      accent: "text-emerald-500 dark:text-emerald-400",
      glow: "from-emerald-500/15 via-transparent to-transparent",
    },
    {
      label: "Hot Leads",
      value: stats.hotLeads,
      decimals: 0,
      suffix: "",
      delta: `${stats.draftReadyCount} drafts`,
      sub: `${stats.coldFollowUpCount} awaiting follow-up`,
      icon: Flame,
      accent: "text-rose-500 dark:text-rose-400",
      glow: "from-rose-500/15 via-transparent to-transparent",
    },
    {
      label: "Avg Response Time",
      value: stats.avgResponseSeconds,
      decimals: 0,
      suffix: "s",
      delta: "-94% faster",
      sub: "Across WhatsApp & Email",
      icon: Zap,
      accent: "text-amber-500 dark:text-amber-400",
      glow: "from-amber-500/15 via-transparent to-transparent",
    },
  ];

  const isBusy = aiStage !== "idle" && aiStage !== "done";

  const handleQuickSim = () => {
    const pick =
      SIMULATOR_SCENARIOS[Math.floor(Math.random() * SIMULATOR_SCENARIOS.length)];
    void triggerSimulatedEnquiry(pick);
  };

  const upcomingBookings = state.enquiries.filter(
    (e) => e.status === "booked" || e.temperature === "hot"
  ).slice(0, 3);

  const strokePrimary = "#6366f1";
  const strokeSecondary = "#10b981";
  const gridColor = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.07)";
  const tickColor = theme === "dark" ? "#71717a" : "#64748b";

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            Morning Brief ·{" "}
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-[26px]">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {state.brain.businessName ? (
              <>
                {state.brain.businessName} has{" "}
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {stats.hotLeads} hot leads
                </span>{" "}
                and{" "}
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {stats.coldFollowUpCount} cold enquiries
                </span>{" "}
                ready for action.
              </>
            ) : (
              "Your clean workspace is ready — set up your Business Brain or launch the Demo Tour."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setActiveModule("brain")}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 shadow-sm transition-all hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/[0.07]"
          >
            <BrainCircuit className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            Business Brain
          </button>
          <button
            onClick={handleQuickSim}
            disabled={isBusy}
            className="group inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white shadow-lg shadow-indigo-500/10 transition-all hover:bg-zinc-800 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Sparkles className={cn("h-3.5 w-3.5", isBusy && "animate-spin")} />
            Trigger New Enquiry
          </button>
        </div>
      </motion.div>

      {/* KPI Bento Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              animate="show"
              className="bento-card group relative overflow-hidden p-4.5"
            >
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70 transition-opacity duration-300 group-hover:opacity-100",
                  card.glow
                )}
              />
              <div className="relative z-10 flex items-start justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {card.label}
                </span>
                <span className="rounded-lg border border-zinc-200/80 bg-white/80 p-1.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <Icon className={cn("h-3.5 w-3.5", card.accent)} />
                </span>
              </div>
              <div className="relative z-10 mt-3 flex items-baseline gap-2.5">
                <span className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                  <AnimatedNumber
                    value={card.value}
                    decimals={card.decimals}
                    suffix={card.suffix}
                  />
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                  <TrendingUp className="h-2.5 w-2.5" />
                  {card.delta}
                </span>
              </div>
              <p className="relative z-10 mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {card.sub}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* CRM & Cashflow Compact Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Open Pipeline",
            value: stats.openPipelineValue,
            sub: `${stats.pipelineCount} active CRM deals`,
            icon: Kanban,
            mod: "pipeline" as const,
            accent: "text-indigo-500 dark:text-indigo-400",
          },
          {
            label: "Won Revenue",
            value: stats.wonRevenue,
            sub: `${stats.winRate}% win rate`,
            icon: Trophy,
            mod: "pipeline" as const,
            accent: "text-emerald-500 dark:text-emerald-400",
          },
          {
            label: "Scanned Expenses",
            value: stats.totalExpenses,
            sub: `${state.expenses.length} bills recorded`,
            icon: ReceiptText,
            mod: "expenses" as const,
            accent: "text-rose-500 dark:text-rose-400",
          },
          {
            label: "Net Estimate",
            value: stats.netEstimate,
            sub: "Won revenue minus bills",
            icon: Wallet,
            mod: "expenses" as const,
            accent:
              stats.netEstimate >= 0
                ? "text-emerald-500 dark:text-emerald-400"
                : "text-amber-500 dark:text-amber-400",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => setActiveModule(item.mod)}
              className="bento-card group flex items-center justify-between gap-3 p-3.5 text-left"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {item.label}
                </p>
                <p className="mt-1 truncate font-mono text-lg font-semibold tabular-nums text-zinc-900 dark:text-white">
                  {formatCurrency(item.value, state.brain.currency)}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  {item.sub}
                </p>
              </div>
              <span className="shrink-0 rounded-xl border border-zinc-200/80 bg-white/80 p-2 transition-colors group-hover:border-indigo-500/40 dark:border-white/10 dark:bg-white/[0.04]">
                <Icon className={cn("h-4 w-4", item.accent)} />
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Area Chart Card (8 cols) */}
        <motion.div
          custom={4}
          variants={cardVariants}
          initial="hidden"
          animate="show"
          className="bento-card p-5 lg:col-span-8"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Enquiry Velocity & AI Resolution
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Total incoming enquiries vs. replies handled automatically by AI
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
              {([7, 14, 30] as ChartRange[]).map((days) => (
                <button
                  key={days}
                  onClick={() => setRange(days)}
                  className={cn(
                    "relative rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                    range === days
                      ? "text-zinc-900 dark:text-white"
                      : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                  )}
                >
                  {range === days && (
                    <motion.span
                      layoutId="chartRangePill"
                      className="absolute inset-0 rounded-md bg-white shadow-sm dark:bg-white/[0.1]"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{days}D</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              Total Enquiries
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              AI Auto-Resolved
            </span>
          </div>

          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillEnquiries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokePrimary} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={strokePrimary} stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="fillResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokeSecondary} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={strokeSecondary} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  minTickGap={22}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="enquiries"
                  name="Total Enquiries"
                  stroke={strokePrimary}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#fillEnquiries)"
                  activeDot={{ r: 4, strokeWidth: 0, fill: strokePrimary }}
                />
                <Area
                  type="monotone"
                  dataKey="autoResolved"
                  name="AI Auto-Resolved"
                  stroke={strokeSecondary}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#fillResolved)"
                  activeDot={{ r: 4, strokeWidth: 0, fill: strokeSecondary }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Live Owner Alerts Feed (4 cols) */}
        <motion.div
          custom={5}
          variants={cardVariants}
          initial="hidden"
          animate="show"
          className="bento-card flex flex-col p-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
                <Bell className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Owner Alerts
              </h2>
            </div>
            <button
              onClick={() => setActiveModule("inbox")}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open inbox
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
            {state.enquiries.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200/80 p-5 text-center dark:border-white/[0.08]">
                <Bell className="h-6 w-6 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  No alerts yet
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Trigger an enquiry or explore sample alerts in Demo Tour.
                </p>
                {!demoTourActive && (
                  <button
                    onClick={startDemoTour}
                    className="mt-3 rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-900 dark:bg-purple-600 dark:hover:bg-purple-500"
                  >
                    Try Demo Tour
                  </button>
                )}
              </div>
            ) : (
              state.enquiries.slice(0, 4).map((enq) => (
                <button
                  key={enq.id}
                  onClick={() => {
                    setSelectedEnquiryId(enq.id);
                    setActiveModule("inbox");
                  }}
                  className="group w-full rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 text-left transition-all hover:border-indigo-500/35 hover:bg-indigo-500/[0.04] dark:border-white/[0.06] dark:bg-white/[0.025] dark:hover:border-indigo-500/35 dark:hover:bg-white/[0.045]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <ChannelBadge channel={enq.channel} subtle />
                    <span className="font-mono text-[10px] text-zinc-400">
                      {formatRelativeTime(enq.lastActivityAt)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                    {enq.ownerAlert}
                  </p>
                </button>
              ))
            )}
          </div>
        </motion.div>

        {/* Channel Split & Brain Health (4 cols) */}
        <motion.div
          custom={6}
          variants={cardVariants}
          initial="hidden"
          animate="show"
          className="bento-card p-5 lg:col-span-4"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Channel Mix ({range}D)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            WhatsApp vs. Email volume captured
          </p>

          <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.08]">
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${channelTotals.waPct}%` }}
            />
            <div
              className="h-full bg-indigo-500 transition-all duration-500"
              style={{ width: `${channelTotals.emPct}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                WhatsApp
              </div>
              <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 dark:text-white">
                {channelTotals.waPct}%
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {channelTotals.whatsapp} threads
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Email
              </div>
              <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 dark:text-white">
                {channelTotals.emPct}%
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {channelTotals.email} threads
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-zinc-200 px-3 py-2.5 text-[11px] dark:border-white/10">
            <span className="text-zinc-500 dark:text-zinc-400">AI Engine</span>
            <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
              {aiStatus.model} · {aiStatus.mode === "live" ? "Live" : "Demo"}
            </span>
          </div>
        </motion.div>

        {/* Extracted Bookings Preview (5 cols) */}
        <motion.div
          custom={7}
          variants={cardVariants}
          initial="hidden"
          animate="show"
          className="bento-card p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                AI-Extracted Bookings & Pipeline
              </h2>
            </div>
            <span className="font-mono text-[11px] text-zinc-400">
              {state.brain.services.length} services synced
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {upcomingBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200/80 px-4 py-7 text-center dark:border-white/[0.08]">
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  No bookings extracted yet
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Confirmed enquiries &amp; hot leads will appear here automatically.
                </p>
              </div>
            ) : (
              upcomingBookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => {
                    setSelectedEnquiryId(b.id);
                    setActiveModule("inbox");
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2.5 transition-colors hover:border-indigo-500/35 dark:border-white/[0.06] dark:bg-white/[0.025] dark:hover:bg-white/[0.045]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                        {b.customerName}
                      </p>
                      <TemperatureBadge temp={b.temperature} />
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      {b.extracted.service} · {b.extracted.preferredTime}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(b.extracted.estimatedValue, state.brain.currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {/* Quick Launchpad (3 cols) */}
        <motion.div
          custom={8}
          variants={cardVariants}
          initial="hidden"
          animate="show"
          className="bento-card p-5 lg:col-span-3"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Quick Actions
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Jump straight into workflows
          </p>
          <div className="mt-4 space-y-2">
            {[
              {
                label: "Open Pipeline Board",
                sub: `${stats.pipelineCount} active deals`,
                icon: Kanban,
                action: () => setActiveModule("pipeline"),
                color: "text-indigo-500",
              },
              {
                label: "Scan Expense Bill",
                sub: "Receipt OCR + CSV",
                icon: ReceiptText,
                action: () => setActiveModule("expenses"),
                color: "text-emerald-500",
              },
              {
                label: "Quick AI Voice Bar",
                sub: "Press Ctrl+J anytime",
                icon: Sparkles,
                action: () => setQuickAIOpen(true),
                color: "text-amber-500",
              },
              {
                label: "Review Cold Leads",
                sub: `${stats.coldFollowUpCount} flagged`,
                icon: Radar,
                action: () => setActiveModule("followup"),
                color: "text-rose-500",
              },
              {
                label: "Create Quick Quote",
                sub: "Print-ready PDF",
                icon: FileText,
                action: () => setActiveModule("invoices"),
                color: "text-violet-500",
              },
            ].slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="group flex w-full items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2.5 text-left transition-all hover:border-indigo-500/35 dark:border-white/[0.06] dark:bg-white/[0.025] dark:hover:bg-white/[0.05]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={cn("h-4 w-4", item.color)} />
                    <span>
                      <span className="block text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {item.label}
                      </span>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {item.sub}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-500" />
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
