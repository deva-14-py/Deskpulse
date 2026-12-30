"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type {
  AIRequestPayload,
  AIStage,
  AppState,
  BusinessBrain,
  Enquiry,
  ExpenseRecord,
  InboxAIResult,
  InvoiceDoc,
  InvoicePrefillDraft,
  ModuleId,
  PipelineLead,
  PipelineStage,
  QuickActionAIResult,
  StudioHistoryItem,
} from "@/types";
import { createEmptyState, createInitialState } from "@/data/seed";
import { DEMO_TOUR_STEPS } from "@/config/tour";
import { loadAppState, resetAppState, saveAppState } from "@/lib/storage";
import { createId, getInitials, todayISO } from "@/lib/utils";
import { APP_CONFIG } from "@/config/app";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  fetchWorkspaceFromSupabase,
  syncBrainToSupabase,
  syncEnquiriesToSupabase,
  syncExpensesToSupabase,
  syncInvoicesToSupabase,
  syncLeadsToSupabase,
  syncStudioToSupabase,
  syncWorkspaceToSupabase,
} from "@/lib/supabase/sync";

export type CloudSyncStatus = "local" | "hydrating" | "saving" | "synced" | "error";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: "default" | "success" | "warning" | "error";
}

export interface AIStatusInfo {
  configured: boolean;
  model: string;
  imageModel?: string;
  mode: "live" | "demo";
  checked: boolean;
}

interface AppContextValue {
  state: AppState;
  hydrated: boolean;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  selectedEnquiryId: string | null;
  setSelectedEnquiryId: (id: string | null) => void;
  invoicePrefillEnquiryId: string | null;
  setInvoicePrefillEnquiryId: (id: string | null) => void;
  invoicePrefillDraft: InvoicePrefillDraft | null;
  setInvoicePrefillDraft: (draft: InvoicePrefillDraft | null) => void;
  aiStage: AIStage;
  processingEnquiryId: string | null;
  aiStatus: AIStatusInfo;
  refreshAIStatus: () => Promise<AIStatusInfo>;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  quickAIOpen: boolean;
  setQuickAIOpen: (open: boolean) => void;
  // Auth & Cloud Persistence (Supabase + Local fallback)
  supabaseConfigured: boolean;
  authUser: SupabaseUser | null;
  isGuestMode: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  hasCloudWorkspace: boolean;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  syncLocalToAccount: () => Promise<void>;
  hydrateFromCloud: () => Promise<void>;
  // Interactive Demo Tour Mode (read-only sandbox)
  demoTourActive: boolean;
  tourStepIndex: number;
  tourCardExpanded: boolean;
  startDemoTour: () => void;
  exitDemoTour: (completed?: boolean) => void;
  handleTourNavClick: (moduleId: ModuleId) => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  callAI: <T = unknown>(payload: AIRequestPayload) => Promise<{
    source: "gemini" | "demo";
    model: string;
    data: T;
    note?: string;
  }>;
  updateBrain: (updater: (prev: BusinessBrain) => BusinessBrain) => void;
  updateEnquiry: (id: string, updater: (prev: Enquiry) => Enquiry) => void;
  addEnquiry: (enquiry: Enquiry) => void;
  markEnquiryRead: (id: string) => void;
  triggerSimulatedEnquiry: (input: {
    channel: "whatsapp" | "email";
    customerName: string;
    customerContact: string;
    subject?: string;
    message: string;
  }) => Promise<Enquiry>;
  runAIOnEnquiry: (enquiryId: string, overrideMessage?: string) => Promise<void>;
  openInvoiceForEnquiry: (enquiryId: string) => void;
  openInvoiceFromDraft: (draft: InvoicePrefillDraft) => void;
  saveInvoice: (doc: InvoiceDoc) => void;
  deleteInvoice: (id: string) => void;
  // Pipeline CRM actions
  addLead: (lead: Omit<PipelineLead, "id" | "createdAt" | "updatedAt">) => PipelineLead;
  updateLead: (id: string, updater: (prev: PipelineLead) => PipelineLead) => void;
  moveLeadStage: (id: string, stage: PipelineStage) => void;
  deleteLead: (id: string) => void;
  // Expense actions
  addExpense: (exp: Omit<ExpenseRecord, "id" | "createdAt">) => ExpenseRecord;
  updateExpense: (id: string, updater: (prev: ExpenseRecord) => ExpenseRecord) => void;
  deleteExpense: (id: string) => void;
  // Quick AI handoffs
  createLeadFromQuickAI: (res: QuickActionAIResult) => PipelineLead;
  openReplyFromQuickAI: (res: QuickActionAIResult) => void;
  addStudioHistory: (item: StudioHistoryItem) => void;
  clearStudioHistory: () => void;
  resetAllData: () => void;
  importStateJson: (raw: string) => boolean;
  stats: {
    enquiriesHandled: number;
    timeSavedHours: number;
    hotLeads: number;
    avgResponseSeconds: number;
    unreadCount: number;
    coldFollowUpCount: number;
    draftReadyCount: number;
    bookedCount: number;
    autoResolutionRate: number;
    pipelineCount: number;
    openPipelineValue: number;
    wonRevenue: number;
    paidInvoiceRevenue: number;
    totalExpenses: number;
    totalTaxPaid: number;
    netEstimate: number;
    avgDealValue: number;
    winRate: number;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [activeModule, setActiveModule] = useState<ModuleId>("overview");
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>("enq_ananya");
  const [invoicePrefillEnquiryId, setInvoicePrefillEnquiryId] = useState<string | null>(null);
  const [invoicePrefillDraft, setInvoicePrefillDraft] = useState<InvoicePrefillDraft | null>(null);
  const [aiStage, setAiStage] = useState<AIStage>("idle");
  const [processingEnquiryId, setProcessingEnquiryId] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickAIOpen, setQuickAIOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [aiStatus, setAiStatus] = useState<AIStatusInfo>({
    configured: false,
    model: APP_CONFIG.geminiModel,
    imageModel: APP_CONFIG.geminiImageModel,
    mode: "demo",
    checked: false,
  });

  // Supabase Auth & Sync state
  const supabaseConfigured = isSupabaseConfigured();
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(null);
  const [isGuestMode, setIsGuestMode] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>("local");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [hasCloudWorkspace, setHasCloudWorkspace] = useState(false);

  const cloudReadyRef = useRef(false);
  const hydratingCloudRef = useRef(false);
  const lastSnapshotsRef = useRef<{
    brain: string;
    enquiries: string;
    pipelineLeads: string;
    invoices: string;
    expenses: string;
    studioHistory: string;
  } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Interactive Demo Tour state (in-memory read-only sandbox)
  const [demoTourActive, setDemoTourActive] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [tourCardExpanded, setTourCardExpanded] = useState(false);
  const demoTourRef = useRef(false);
  demoTourRef.current = demoTourActive;
  const realBackupRef = useRef<{
    state: AppState;
    selectedEnquiryId: string | null;
    activeModule: ModuleId;
  } | null>(null);

  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setSelectedEnquiryId(loaded.enquiries[0]?.id ?? null);
    setHydrated(true);

    try {
      const guestFlag = window.localStorage.getItem(APP_CONFIG.guestModeStorageKey);
      const onLoginRoute = window.location.pathname.startsWith("/login");
      if (guestFlag === "1") {
        setIsGuestMode(true);
      } else if (!onLoginRoute) {
        // Show non-blocking auth gate once for new visitors (with one-click Guest Mode)
        setAuthModalOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!hydrated || demoTourActive) return;
    saveAppState(state);
  }, [state, hydrated, demoTourActive]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = createId("toast");
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const recordSnapshots = useCallback((s: AppState) => {
    lastSnapshotsRef.current = {
      brain: JSON.stringify(s.brain),
      enquiries: JSON.stringify(s.enquiries),
      pipelineLeads: JSON.stringify(s.pipelineLeads),
      invoices: JSON.stringify(s.invoices),
      expenses: JSON.stringify(s.expenses),
      studioHistory: JSON.stringify(s.studioHistory),
    };
  }, []);

  const runCloudHydration = useCallback(
    async (user: SupabaseUser, notify = false) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      hydratingCloudRef.current = true;
      setCloudSyncStatus("hydrating");
      try {
        const cloudData = await fetchWorkspaceFromSupabase(supabase, user.id);
        if (cloudData) {
          setHasCloudWorkspace(true);
          setState((prev) => {
            const next: AppState = {
              ...prev,
              brain: cloudData.brain,
              enquiries: cloudData.enquiries,
              pipelineLeads: cloudData.pipelineLeads,
              invoices: cloudData.invoices,
              expenses: cloudData.expenses,
              studioHistory: cloudData.studioHistory,
            };
            recordSnapshots(next);
            return next;
          });
          setSelectedEnquiryId(cloudData.enquiries[0]?.id ?? null);
          setCloudSyncStatus("synced");
          setLastSyncedAt(new Date().toISOString());
          cloudReadyRef.current = true;
          if (notify) {
            pushToast({
              title: "Cloud workspace loaded",
              description: `Synced for ${user.email}`,
              tone: "success",
            });
          }
        } else {
          // Brand-new cloud account — start with a completely clean empty workspace!
          // Never auto-sync demo data to Supabase.
          const empty = createEmptyState();
          setHasCloudWorkspace(false);
          setState(empty);
          setSelectedEnquiryId(null);
          recordSnapshots(empty);
          // Ready to sync only when the user actually edits/creates real data
          cloudReadyRef.current = true;
          setCloudSyncStatus("synced");
          if (notify) {
            pushToast({
              title: "Welcome! Your clean workspace is ready",
              description: "Start in Business Brain or click 'Try Demo Tour' anytime.",
              tone: "success",
            });
          }
        }
      } catch (err) {
        console.warn("[DeskPulse Cloud] Hydration error:", err);
        setCloudSyncStatus("error");
        cloudReadyRef.current = false;
        if (notify) {
          pushToast({
            title: "Cloud load failed — using local fallback",
            description: err instanceof Error ? err.message : "Check Supabase migration/RLS.",
            tone: "warning",
          });
        }
      } finally {
        hydratingCloudRef.current = false;
      }
    },
    [pushToast, recordSnapshots]
  );

  // Listen for Supabase Auth session changes
  useEffect(() => {
    if (!hydrated || !supabaseConfigured) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      if (data.user) {
        setAuthUser(data.user);
        setIsGuestMode(false);
        setAuthModalOpen(false);
        void runCloudHydration(data.user, false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setAuthUser(user);
      if (user) {
        setIsGuestMode(false);
        setAuthModalOpen(false);
        if (event === "SIGNED_IN") {
          void runCloudHydration(user, true);
        }
      } else {
        cloudReadyRef.current = false;
        setHasCloudWorkspace(false);
        setCloudSyncStatus("local");
        setLastSyncedAt(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrated, supabaseConfigured, runCloudHydration]);

  // Debounced Supabase persistence whenever mutations happen while signed in
  // Strictly disabled during Demo Tour Mode so demo data never touches Supabase.
  useEffect(() => {
    if (
      !hydrated ||
      !authUser ||
      !cloudReadyRef.current ||
      hydratingCloudRef.current ||
      demoTourActive
    ) {
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const timer = window.setTimeout(async () => {
      const prevSnap = lastSnapshotsRef.current;
      const nextSnap = {
        brain: JSON.stringify(state.brain),
        enquiries: JSON.stringify(state.enquiries),
        pipelineLeads: JSON.stringify(state.pipelineLeads),
        invoices: JSON.stringify(state.invoices),
        expenses: JSON.stringify(state.expenses),
        studioHistory: JSON.stringify(state.studioHistory),
      };

      const tasks: Promise<void>[] = [];
      if (!prevSnap || prevSnap.brain !== nextSnap.brain) {
        tasks.push(syncBrainToSupabase(supabase, authUser.id, state.brain));
      }
      if (!prevSnap || prevSnap.enquiries !== nextSnap.enquiries) {
        tasks.push(syncEnquiriesToSupabase(supabase, authUser.id, state.enquiries));
      }
      if (!prevSnap || prevSnap.pipelineLeads !== nextSnap.pipelineLeads) {
        tasks.push(syncLeadsToSupabase(supabase, authUser.id, state.pipelineLeads));
      }
      if (!prevSnap || prevSnap.invoices !== nextSnap.invoices) {
        tasks.push(syncInvoicesToSupabase(supabase, authUser.id, state.invoices));
      }
      if (!prevSnap || prevSnap.expenses !== nextSnap.expenses) {
        tasks.push(syncExpensesToSupabase(supabase, authUser.id, state.expenses));
      }
      if (!prevSnap || prevSnap.studioHistory !== nextSnap.studioHistory) {
        tasks.push(syncStudioToSupabase(supabase, authUser.id, state.studioHistory));
      }

      if (tasks.length === 0) return;

      setCloudSyncStatus("saving");
      try {
        await Promise.all(tasks);
        lastSnapshotsRef.current = nextSnap;
        setHasCloudWorkspace(true);
        setCloudSyncStatus("synced");
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        console.warn("[DeskPulse Cloud] Debounced sync error:", err);
        setCloudSyncStatus("error");
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [state, hydrated, authUser, demoTourActive]);

  const continueAsGuest = useCallback(() => {
    setIsGuestMode(true);
    setAuthModalOpen(false);
    try {
      window.localStorage.setItem(APP_CONFIG.guestModeStorageKey, "1");
    } catch {
      // ignore
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    cloudReadyRef.current = false;
    setAuthUser(null);
    setIsGuestMode(true);
    setHasCloudWorkspace(false);
    setCloudSyncStatus("local");
    setLastSyncedAt(null);
    pushToast({
      title: "Signed out",
      description: "Switched back to local browser fallback.",
      tone: "default",
    });
  }, [pushToast]);

  const syncLocalToAccount = useCallback(async () => {
    if (demoTourRef.current) {
      pushToast({
        title: "Exit Demo Tour first",
        description: "Demo sandbox data is never synced to your Supabase account.",
        tone: "warning",
      });
      return;
    }
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setCloudSyncStatus("saving");
    try {
      await syncWorkspaceToSupabase(supabase, authUser.id, stateRef.current);
      recordSnapshots(stateRef.current);
      cloudReadyRef.current = true;
      setHasCloudWorkspace(true);
      setCloudSyncStatus("synced");
      setLastSyncedAt(new Date().toISOString());
      pushToast({
        title: "Local data synced to cloud account",
        description: "All Brain settings, threads, leads, bills, invoices & studio items saved.",
        tone: "success",
      });
    } catch (err) {
      setCloudSyncStatus("error");
      pushToast({
        title: "Sync failed",
        description: err instanceof Error ? err.message : "Verify 001_init.sql migration ran.",
        tone: "error",
      });
    }
  }, [authUser, pushToast, recordSnapshots]);

  const hydrateFromCloud = useCallback(async () => {
    if (!authUser) return;
    await runCloudHydration(authUser, true);
  }, [authUser, runCloudHydration]);

  // Interactive Demo Tour controls (strictly read-only in-memory sandbox)
  const startDemoTour = useCallback(() => {
    if (!demoTourRef.current) {
      realBackupRef.current = {
        state: structuredClone(stateRef.current),
        selectedEnquiryId,
        activeModule,
      };
    }
    const demoState = createInitialState();
    setState(demoState);
    setSelectedEnquiryId(demoState.enquiries[0]?.id ?? null);
    setDemoTourActive(true);
    setTourStepIndex(0);
    setTourCardExpanded(false); // Spotlight Step 1 first and invite the user to click it!
    setCommandOpen(false);
    setQuickAIOpen(false);
    pushToast({
      title: "Demo Tour started!",
      description: "Read-only sandbox — click the glowing Business Brain tab to begin.",
      tone: "default",
    });
  }, [activeModule, pushToast, selectedEnquiryId]);

  const exitDemoTour = useCallback(
    (completed = false) => {
      if (realBackupRef.current) {
        const backup = realBackupRef.current;
        hydratingCloudRef.current = true;
        setState(backup.state);
        setSelectedEnquiryId(backup.selectedEnquiryId);
        setActiveModule(completed ? "brain" : backup.activeModule);
        realBackupRef.current = null;
        window.setTimeout(() => {
          hydratingCloudRef.current = false;
        }, 50);
      }
      setDemoTourActive(false);
      setTourStepIndex(0);
      setTourCardExpanded(false);
      pushToast({
        title: completed ? "You're ready to build!" : "Exited Demo Tour",
        description: completed
          ? "Back in your clean workspace — add your own business details anytime."
          : "Your real workspace has been restored untouched.",
        tone: "success",
      });
    },
    [pushToast]
  );

  const handleTourNavClick = useCallback(
    (moduleId: ModuleId) => {
      if (!demoTourRef.current) return;
      const idx = DEMO_TOUR_STEPS.findIndex((s) => s.id === moduleId);
      if (idx !== -1) {
        setTourStepIndex(idx);
        setTourCardExpanded(true);
      }
    },
    []
  );

  const nextTourStep = useCallback(() => {
    if (tourStepIndex >= DEMO_TOUR_STEPS.length - 1) {
      exitDemoTour(true);
      return;
    }
    const nextIdx = tourStepIndex + 1;
    setTourStepIndex(nextIdx);
    setActiveModule(DEMO_TOUR_STEPS[nextIdx].id);
    setTourCardExpanded(true);
  }, [exitDemoTour, tourStepIndex]);

  const prevTourStep = useCallback(() => {
    if (tourStepIndex <= 0) return;
    const prevIdx = tourStepIndex - 1;
    setTourStepIndex(prevIdx);
    setActiveModule(DEMO_TOUR_STEPS[prevIdx].id);
    setTourCardExpanded(true);
  }, [tourStepIndex]);

  const refreshAIStatus = useCallback(async (): Promise<AIStatusInfo> => {
    try {
      const res = await fetch("/api/ai/status", { cache: "no-store" });
      if (!res.ok) throw new Error("status fetch failed");
      const json = (await res.json()) as {
        configured: boolean;
        model: string;
        imageModel?: string;
        mode: "live" | "demo";
      };
      const next: AIStatusInfo = { ...json, checked: true };
      setAiStatus(next);
      return next;
    } catch {
      const fallback: AIStatusInfo = {
        configured: false,
        model: APP_CONFIG.geminiModel,
        mode: "demo",
        checked: true,
      };
      setAiStatus(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    refreshAIStatus();
  }, [refreshAIStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickAIOpen(false);
        setCommandOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setCommandOpen(false);
        setQuickAIOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const callAI = useCallback(async <T = unknown>(payload: AIRequestPayload) => {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || "AI request failed");
    }
    return (await res.json()) as {
      source: "gemini" | "demo";
      model: string;
      data: T;
      note?: string;
    };
  }, []);

  const updateBrain = useCallback((updater: (prev: BusinessBrain) => BusinessBrain) => {
    setState((prev) => ({ ...prev, brain: updater(prev.brain) }));
  }, []);

  const updateEnquiry = useCallback((id: string, updater: (prev: Enquiry) => Enquiry) => {
    setState((prev) => {
      const nextEnquiries = prev.enquiries.map((e) => (e.id === id ? updater(e) : e));
      const updated = nextEnquiries.find((e) => e.id === id);
      // Sync booking confirmation into linked CRM lead
      const nextLeads =
        updated && updated.status === "booked"
          ? prev.pipelineLeads.map((l) =>
              l.enquiryId === id
                ? { ...l, stage: "won" as const, updatedAt: new Date().toISOString() }
                : l
            )
          : prev.pipelineLeads;
      return { ...prev, enquiries: nextEnquiries, pipelineLeads: nextLeads };
    });
  }, []);

  const addEnquiry = useCallback((enquiry: Enquiry) => {
    setState((prev) => ({
      ...prev,
      enquiries: [enquiry, ...prev.enquiries],
    }));
  }, []);

  const markEnquiryRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === id && e.unread ? { ...e, unread: false } : e)),
    }));
  }, []);

  const runAIOnEnquiry = useCallback(
    async (enquiryId: string, overrideMessage?: string) => {
      const target = state.enquiries.find((e) => e.id === enquiryId);
      if (!target) return;

      const latestMessage =
        overrideMessage ??
        [...target.messages].reverse().find((m) => m.sender === "customer")?.text ??
        target.messages[target.messages.length - 1]?.text ??
        "";

      setProcessingEnquiryId(enquiryId);
      setAiStage("reading_kb");
      updateEnquiry(enquiryId, (prev) => ({ ...prev, status: "processing" }));

      await sleep(APP_CONFIG.aiStepDelayMs);
      setAiStage("drafting_reply");

      try {
        const resultPromise = callAI<InboxAIResult>({
          mode: "inbox_reply",
          brain: state.brain,
          channel: target.channel,
          customerName: target.customerName,
          customerContact: target.customerContact,
          subject: target.subject,
          conversationHistory: target.messages.map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
          latestMessage,
        });

        await sleep(APP_CONFIG.aiStepDelayMs);
        setAiStage("extracting_details");

        const result = await resultPromise;
        const data = result.data;
        const autoSend = state.brain.autopilot.autoSendReplies;

        await sleep(240);

        setState((prev) => {
          const today = todayISO(0);
          const updatedSeries = prev.chartSeries.map((pt, idx) =>
            idx === prev.chartSeries.length - 1 || pt.date === today
              ? {
                  ...pt,
                  enquiries: pt.enquiries + (overrideMessage ? 0 : 1),
                  autoResolved: pt.autoResolved + (autoSend ? 1 : 0),
                  whatsapp:
                    pt.whatsapp + (target.channel === "whatsapp" && !overrideMessage ? 1 : 0),
                  email: pt.email + (target.channel === "email" && !overrideMessage ? 1 : 0),
                }
              : pt
          );

          return {
            ...prev,
            enquiries: prev.enquiries.map((e) => {
              if (e.id !== enquiryId) return e;
              const nonDraftMessages = e.messages.filter((m) => m.status !== "draft");
              const newAiMsg = {
                id: createId("msg"),
                sender: "ai" as const,
                text: data.reply,
                timestamp: new Date().toISOString(),
                status: autoSend ? ("sent" as const) : ("draft" as const),
                source: result.source,
              };
              return {
                ...e,
                messages: [...nonDraftMessages, newAiMsg],
                status: autoSend ? "replied" : "draft_ready",
                temperature: data.temperature || e.temperature,
                ownerAlert: data.ownerAlert || e.ownerAlert,
                aiDraftReply: autoSend ? "" : data.reply,
                aiConfidence: data.confidence ?? 92,
                aiSource: result.source,
                lastActivityAt: new Date().toISOString(),
                extracted: {
                  ...e.extracted,
                  ...data.extracted,
                },
              };
            }),
            chartSeries: updatedSeries,
            statsAdjustment: {
              ...prev.statsAdjustment,
              enquiriesHandled: prev.statsAdjustment.enquiriesHandled + (overrideMessage ? 0 : 1),
              minutesSaved: prev.statsAdjustment.minutesSaved + 8,
            },
          };
        });

        setAiStage("done");
        pushToast({
          title: autoSend ? "AI replied automatically" : "AI draft & booking extracted",
          description:
            result.source === "gemini"
              ? `Powered by ${result.model}`
              : "Grounded in Business Brain (Demo Mode)",
          tone: "success",
        });
      } catch (err) {
        updateEnquiry(enquiryId, (prev) => ({ ...prev, status: "new" }));
        pushToast({
          title: "AI processing error",
          description: err instanceof Error ? err.message : "Could not process enquiry",
          tone: "error",
        });
      } finally {
        window.setTimeout(() => {
          setAiStage("idle");
          setProcessingEnquiryId(null);
        }, 650);
      }
    },
    [callAI, pushToast, state.brain, state.enquiries, updateEnquiry]
  );

  const triggerSimulatedEnquiry = useCallback(
    async (input: {
      channel: "whatsapp" | "email";
      customerName: string;
      customerContact: string;
      subject?: string;
      message: string;
    }) => {
      const now = new Date().toISOString();
      const id = createId("enq");
      const newEnquiry: Enquiry = {
        id,
        channel: input.channel,
        customerName: input.customerName.trim() || "New Customer",
        customerContact:
          input.customerContact.trim() ||
          (input.channel === "whatsapp" ? "+91 98200 55102" : "lead@example.com"),
        avatarInitials: getInitials(input.customerName || "New Customer"),
        subject: input.channel === "email" ? input.subject || "New Service Enquiry" : undefined,
        messages: [
          {
            id: createId("msg"),
            sender: "customer",
            text: input.message.trim(),
            timestamp: now,
            status: "read",
          },
        ],
        status: "processing",
        temperature: "warm",
        createdAt: now,
        lastActivityAt: now,
        lastCustomerMessageAt: now,
        unread: true,
        ownerAlert: `Incoming ${input.channel === "whatsapp" ? "WhatsApp" : "Email"} enquiry from ${input.customerName} — AI analysing...`,
        aiDraftReply: "",
        aiConfidence: 0,
        extracted: {
          customerName: input.customerName,
          contact: input.customerContact,
          service: "Analysing...",
          preferredDate: todayISO(1),
          preferredTime: "TBD",
          quantity: 1,
          estimatedValue: 0,
          intent: "Reading message",
          confidence: 0,
        },
        followUpSentCount: 0,
      };

      setState((prev) => ({
        ...prev,
        enquiries: [newEnquiry, ...prev.enquiries],
      }));
      setSelectedEnquiryId(id);
      setActiveModule("inbox");

      setProcessingEnquiryId(id);
      setAiStage("reading_kb");
      await sleep(APP_CONFIG.aiStepDelayMs);
      setAiStage("drafting_reply");

      try {
        const resultPromise = callAI<InboxAIResult>({
          mode: "inbox_reply",
          brain: state.brain,
          channel: newEnquiry.channel,
          customerName: newEnquiry.customerName,
          customerContact: newEnquiry.customerContact,
          subject: newEnquiry.subject,
          conversationHistory: [{ sender: "customer", text: input.message.trim() }],
          latestMessage: input.message.trim(),
        });

        await sleep(APP_CONFIG.aiStepDelayMs);
        setAiStage("extracting_details");

        const result = await resultPromise;
        const data = result.data;
        const autoSend = state.brain.autopilot.autoSendReplies;

        await sleep(240);

        setState((prev) => {
          const today = todayISO(0);
          const autoLead: PipelineLead = {
            id: createId("lead"),
            name: newEnquiry.customerName,
            contact: newEnquiry.customerContact,
            service: data.extracted?.service || "General Enquiry",
            value: data.extracted?.estimatedValue || 0,
            quantity: data.extracted?.quantity || 1,
            stage: "new_enquiry",
            channel: newEnquiry.channel,
            temperature: data.temperature || "warm",
            enquiryId: id,
            notes: data.extracted?.notes,
            createdAt: now,
            updatedAt: new Date().toISOString(),
          };

          return {
            ...prev,
            enquiries: prev.enquiries.map((e) => {
              if (e.id !== id) return e;
              const aiMsg = {
                id: createId("msg"),
                sender: "ai" as const,
                text: data.reply,
                timestamp: new Date().toISOString(),
                status: autoSend ? ("sent" as const) : ("draft" as const),
                source: result.source,
              };
              return {
                ...e,
                messages: [...e.messages, aiMsg],
                status: autoSend ? "replied" : "draft_ready",
                temperature: data.temperature || "warm",
                ownerAlert: data.ownerAlert,
                aiDraftReply: autoSend ? "" : data.reply,
                aiConfidence: data.confidence ?? 92,
                aiSource: result.source,
                lastActivityAt: new Date().toISOString(),
                extracted: {
                  ...e.extracted,
                  ...data.extracted,
                },
              };
            }),
            pipelineLeads: [autoLead, ...prev.pipelineLeads],
            chartSeries: prev.chartSeries.map((pt, idx) =>
              idx === prev.chartSeries.length - 1 || pt.date === today
                ? {
                    ...pt,
                    enquiries: pt.enquiries + 1,
                    autoResolved: pt.autoResolved + (autoSend ? 1 : 0),
                    whatsapp: pt.whatsapp + (input.channel === "whatsapp" ? 1 : 0),
                    email: pt.email + (input.channel === "email" ? 1 : 0),
                  }
                : pt
            ),
            statsAdjustment: {
              ...prev.statsAdjustment,
              enquiriesHandled: prev.statsAdjustment.enquiriesHandled + 1,
              minutesSaved: prev.statsAdjustment.minutesSaved + 9,
            },
          };
        });

        setAiStage("done");
        pushToast({
          title: `New ${input.channel === "whatsapp" ? "WhatsApp" : "Email"} handled`,
          description: `${data.ownerAlert} Added to Pipeline.`,
          tone: "success",
        });
      } catch (err) {
        updateEnquiry(id, (prev) => ({
          ...prev,
          status: "new",
          ownerAlert: "AI reply failed — click Re-run AI Agent to retry.",
        }));
        pushToast({
          title: "AI processing error",
          description: err instanceof Error ? err.message : "Could not generate reply",
          tone: "error",
        });
      } finally {
        window.setTimeout(() => {
          setAiStage("idle");
          setProcessingEnquiryId(null);
        }, 700);
      }

      return newEnquiry;
    },
    [callAI, pushToast, state.brain, updateEnquiry]
  );

  const openInvoiceForEnquiry = useCallback((enquiryId: string) => {
    setInvoicePrefillEnquiryId(enquiryId);
    setActiveModule("invoices");
  }, []);

  const openInvoiceFromDraft = useCallback((draft: InvoicePrefillDraft) => {
    setInvoicePrefillDraft(draft);
    setActiveModule("invoices");
  }, []);

  const saveInvoice = useCallback((doc: InvoiceDoc) => {
    setState((prev) => {
      const exists = prev.invoices.some((i) => i.id === doc.id);
      const nextInvoices = exists
        ? prev.invoices.map((i) => (i.id === doc.id ? doc : i))
        : [doc, ...prev.invoices];

      // Auto-sync linked CRM Pipeline lead stage when quote is saved or invoice marked paid
      const targetStage: PipelineStage | null =
        doc.status === "paid" ? "won" : doc.status === "sent" ? "quoted" : null;

      const nextLeads =
        targetStage && (doc.leadId || doc.enquiryId)
          ? prev.pipelineLeads.map((lead) => {
              const matches =
                (doc.leadId && lead.id === doc.leadId) ||
                (doc.enquiryId && lead.enquiryId === doc.enquiryId);
              if (!matches) return lead;
              if (lead.stage === "won" && targetStage === "quoted") return { ...lead, invoiceId: doc.id };
              return {
                ...lead,
                stage: targetStage,
                invoiceId: doc.id,
                updatedAt: new Date().toISOString(),
              };
            })
          : prev.pipelineLeads;

      return { ...prev, invoices: nextInvoices, pipelineLeads: nextLeads };
    });
  }, []);

  const deleteInvoice = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== id),
    }));
  }, []);

  // CRM Pipeline methods
  const addLead = useCallback((leadInput: Omit<PipelineLead, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    const newLead: PipelineLead = {
      ...leadInput,
      id: createId("lead"),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      pipelineLeads: [newLead, ...prev.pipelineLeads],
    }));
    return newLead;
  }, []);

  const updateLead = useCallback((id: string, updater: (prev: PipelineLead) => PipelineLead) => {
    setState((prev) => ({
      ...prev,
      pipelineLeads: prev.pipelineLeads.map((l) => (l.id === id ? updater(l) : l)),
    }));
  }, []);

  const moveLeadStage = useCallback((id: string, stage: PipelineStage) => {
    setState((prev) => ({
      ...prev,
      pipelineLeads: prev.pipelineLeads.map((l) =>
        l.id === id ? { ...l, stage, updatedAt: new Date().toISOString() } : l
      ),
      enquiries: prev.enquiries.map((e) => {
        const linked = prev.pipelineLeads.find((l) => l.id === id && l.enquiryId === e.id);
        if (!linked) return e;
        if (stage === "won") return { ...e, status: "booked", temperature: "hot" };
        if (stage === "follow_up") return { ...e, status: "cold_flagged" };
        return e;
      }),
    }));
  }, []);

  const deleteLead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      pipelineLeads: prev.pipelineLeads.filter((l) => l.id !== id),
    }));
  }, []);

  // Expense methods
  const addExpense = useCallback((expInput: Omit<ExpenseRecord, "id" | "createdAt">) => {
    const record: ExpenseRecord = {
      ...expInput,
      id: createId("exp"),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      expenses: [record, ...prev.expenses],
    }));
    return record;
  }, []);

  const updateExpense = useCallback(
    (id: string, updater: (prev: ExpenseRecord) => ExpenseRecord) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((ex) => (ex.id === id ? updater(ex) : ex)),
      }));
    },
    []
  );

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((ex) => ex.id !== id),
    }));
  }, []);

  // Quick AI handoffs
  const createLeadFromQuickAI = useCallback(
    (res: QuickActionAIResult) => {
      const lead = addLead({
        name: res.customerName || "New Client",
        contact: res.customerContact || "+91 98200 00000",
        service: res.service || "Service Enquiry",
        value: Math.max(0, (res.amount || 0) * Math.max(1, res.quantity || 1)),
        quantity: Math.max(1, res.quantity || 1),
        stage: "new_enquiry",
        channel: res.channel || "whatsapp",
        temperature: "hot",
        notes: res.notes,
      });
      setActiveModule("pipeline");
      pushToast({
        title: `Added ${lead.name} to Pipeline`,
        description: `${lead.service} · New Enquiry`,
        tone: "success",
      });
      return lead;
    },
    [addLead, pushToast]
  );

  const openReplyFromQuickAI = useCallback(
    (res: QuickActionAIResult) => {
      const now = new Date().toISOString();
      const targetName = (res.customerName || "").toLowerCase();
      const existing = state.enquiries.find(
        (e) =>
          targetName &&
          (e.customerName.toLowerCase().includes(targetName) ||
            targetName.includes(e.customerName.toLowerCase().split(" ")[0]))
      );

      if (existing) {
        updateEnquiry(existing.id, (prev) => ({
          ...prev,
          unread: true,
          status: "draft_ready",
          aiDraftReply: res.replyDraft,
          lastActivityAt: now,
          messages: [
            ...prev.messages.filter((m) => m.status !== "draft"),
            {
              id: createId("msg"),
              sender: "ai",
              text: res.replyDraft,
              timestamp: now,
              status: "draft",
            },
          ],
        }));
        setSelectedEnquiryId(existing.id);
      } else {
        const newId = createId("enq");
        const enq: Enquiry = {
          id: newId,
          channel: res.channel || "whatsapp",
          customerName: res.customerName || "Customer",
          customerContact: res.customerContact || "+91 98200 44120",
          avatarInitials: getInitials(res.customerName || "Customer"),
          subject: res.channel === "email" ? `Regarding ${res.service}` : undefined,
          messages: [
            {
              id: createId("msg"),
              sender: "ai",
              text: res.replyDraft,
              timestamp: now,
              status: "draft",
            },
          ],
          status: "draft_ready",
          temperature: "warm",
          createdAt: now,
          lastActivityAt: now,
          lastCustomerMessageAt: now,
          unread: true,
          ownerAlert: `⚡ Quick AI drafted reply for ${res.customerName} (${res.service}).`,
          aiDraftReply: res.replyDraft,
          aiConfidence: res.confidence || 92,
          extracted: {
            customerName: res.customerName,
            contact: res.customerContact,
            service: res.service,
            preferredDate: res.preferredDate,
            preferredTime: res.preferredTime,
            quantity: Math.max(1, res.quantity || 1),
            estimatedValue: (res.amount || 0) * Math.max(1, res.quantity || 1),
            intent: "Quick AI Draft",
            confidence: res.confidence || 92,
            notes: res.notes,
          },
          followUpSentCount: 0,
        };
        addEnquiry(enq);
        setSelectedEnquiryId(newId);
      }
      setActiveModule("inbox");
      pushToast({
        title: "Draft opened in AI Inbox",
        description: `Review & hit Approve & Send for ${res.customerName}.`,
        tone: "success",
      });
    },
    [addEnquiry, pushToast, state.enquiries, updateEnquiry]
  );

  const addStudioHistory = useCallback((item: StudioHistoryItem) => {
    setState((prev) => {
      const combined = [item, ...prev.studioHistory].slice(0, 14);
      // Keep thumbnail data URLs only on the 6 most recent promo images to avoid localStorage bloat
      let imgCount = 0;
      const trimmed = combined.map((entry) => {
        if (!entry.imageDataUrl) return entry;
        imgCount += 1;
        if (imgCount > 6) {
          return { ...entry, imageDataUrl: undefined };
        }
        return entry;
      });
      return { ...prev, studioHistory: trimmed };
    });
  }, []);

  const clearStudioHistory = useCallback(() => {
    setState((prev) => ({ ...prev, studioHistory: [] }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = resetAppState();
    setState(fresh);
    setSelectedEnquiryId(fresh.enquiries[0]?.id ?? null);
    pushToast({
      title: "Demo workspace reset",
      description: "Restored Business Brain, enquiries, pipeline, quotes & expenses.",
      tone: "default",
    });
  }, [pushToast]);

  const importStateJson = useCallback(
    (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as AppState;
        if (!parsed.brain || !Array.isArray(parsed.enquiries)) return false;
        const fresh = createInitialState();
        setState({
          ...fresh,
          ...parsed,
          pipelineLeads: Array.isArray(parsed.pipelineLeads)
            ? parsed.pipelineLeads
            : fresh.pipelineLeads,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fresh.expenses,
        });
        setSelectedEnquiryId(parsed.enquiries[0]?.id ?? null);
        pushToast({ title: "Workspace imported", tone: "success" });
        return true;
      } catch {
        pushToast({ title: "Invalid JSON file", tone: "error" });
        return false;
      }
    },
    [pushToast]
  );

  const stats = useMemo(() => {
    const hotLeads = state.enquiries.filter((e) => e.temperature === "hot").length;
    const unreadCount = state.enquiries.filter((e) => e.unread).length;
    const coldFollowUpCount = state.enquiries.filter((e) => e.status === "cold_flagged").length;
    const draftReadyCount = state.enquiries.filter((e) => e.status === "draft_ready").length;
    const bookedCount = state.enquiries.filter((e) => e.status === "booked").length;
    const totalChartEnq = state.chartSeries.reduce((sum, d) => sum + d.enquiries, 0);
    const totalChartAuto = state.chartSeries.reduce((sum, d) => sum + d.autoResolved, 0);
    const autoResolutionRate =
      totalChartEnq > 0 ? Math.round((totalChartAuto / totalChartEnq) * 100) : 92;

    // Pipeline & Revenue calculations
    const openLeads = state.pipelineLeads.filter(
      (l) => l.stage === "new_enquiry" || l.stage === "quoted" || l.stage === "follow_up"
    );
    const wonLeads = state.pipelineLeads.filter((l) => l.stage === "won");
    const lostLeads = state.pipelineLeads.filter((l) => l.stage === "lost");
    const openPipelineValue = openLeads.reduce((sum, l) => sum + (l.value || 0), 0);
    const wonLeadRevenue = wonLeads.reduce((sum, l) => sum + (l.value || 0), 0);

    const paidInvoiceRevenue = state.invoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => {
        const sub = inv.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
        const taxable = Math.max(0, sub - (inv.discount || 0));
        return sum + Math.round(taxable * (1 + (inv.taxRate || 0) / 100));
      }, 0);

    // Avoid double counting if a paid invoice is already linked to a won lead
    const paidUnlinkedRevenue = state.invoices
      .filter((inv) => {
        if (inv.status !== "paid") return false;
        return !wonLeads.some(
          (l) =>
            (inv.leadId && l.id === inv.leadId) ||
            (inv.enquiryId && l.enquiryId === inv.enquiryId)
        );
      })
      .reduce((sum, inv) => {
        const sub = inv.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
        const taxable = Math.max(0, sub - (inv.discount || 0));
        return sum + Math.round(taxable * (1 + (inv.taxRate || 0) / 100));
      }, 0);

    const wonRevenue = wonLeadRevenue + paidUnlinkedRevenue;
    const closedCount = wonLeads.length + lostLeads.length;
    const winRate = closedCount > 0 ? Math.round((wonLeads.length / closedCount) * 100) : 0;
    const avgDealValue =
      openLeads.length > 0 ? Math.round(openPipelineValue / openLeads.length) : 0;

    // Expenses
    const totalExpenses = state.expenses.reduce((sum, ex) => sum + (ex.totalAmount || 0), 0);
    const totalTaxPaid = state.expenses.reduce((sum, ex) => sum + (ex.taxAmount || 0), 0);
    const netEstimate = wonRevenue - totalExpenses;

    return {
      enquiriesHandled: state.statsAdjustment.enquiriesHandled,
      timeSavedHours: Math.round((state.statsAdjustment.minutesSaved / 60) * 10) / 10,
      hotLeads,
      avgResponseSeconds: state.statsAdjustment.avgResponseSeconds,
      unreadCount,
      coldFollowUpCount,
      draftReadyCount,
      bookedCount,
      autoResolutionRate,
      pipelineCount: openLeads.length,
      openPipelineValue,
      wonRevenue,
      paidInvoiceRevenue,
      totalExpenses,
      totalTaxPaid,
      netEstimate,
      avgDealValue,
      winRate,
    };
  }, [state]);

  return (
    <AppContext.Provider
      value={{
        state,
        hydrated,
        activeModule,
        setActiveModule,
        selectedEnquiryId,
        setSelectedEnquiryId,
        invoicePrefillEnquiryId,
        setInvoicePrefillEnquiryId,
        invoicePrefillDraft,
        setInvoicePrefillDraft,
        aiStage,
        processingEnquiryId,
        aiStatus,
        refreshAIStatus,
        commandOpen,
        setCommandOpen,
        quickAIOpen,
        setQuickAIOpen,
        supabaseConfigured,
        authUser,
        isGuestMode,
        authModalOpen,
        setAuthModalOpen,
        cloudSyncStatus,
        lastSyncedAt,
        hasCloudWorkspace,
        continueAsGuest,
        signOut,
        syncLocalToAccount,
        hydrateFromCloud,
        demoTourActive,
        tourStepIndex,
        tourCardExpanded,
        startDemoTour,
        exitDemoTour,
        handleTourNavClick,
        nextTourStep,
        prevTourStep,
        toasts,
        pushToast,
        dismissToast,
        callAI,
        updateBrain,
        updateEnquiry,
        addEnquiry,
        markEnquiryRead,
        triggerSimulatedEnquiry,
        runAIOnEnquiry,
        openInvoiceForEnquiry,
        openInvoiceFromDraft,
        saveInvoice,
        deleteInvoice,
        addLead,
        updateLead,
        moveLeadStage,
        deleteLead,
        addExpense,
        updateExpense,
        deleteExpense,
        createLeadFromQuickAI,
        openReplyFromQuickAI,
        addStudioHistory,
        clearStudioHistory,
        resetAllData,
        importStateJson,
        stats,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
