"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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
import { createInitialState } from "@/data/seed";
import { loadAppState, resetAppState, saveAppState } from "@/lib/storage";
import { createId, getInitials, todayISO } from "@/lib/utils";
import { APP_CONFIG } from "@/config/app";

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

  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setSelectedEnquiryId(loaded.enquiries[0]?.id ?? null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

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
