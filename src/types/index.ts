import type { CurrencyCode } from "@/config/app";

export type ModuleId =
  | "overview"
  | "inbox"
  | "pipeline"
  | "followup"
  | "invoices"
  | "expenses"
  | "studio"
  | "brain";

export type Channel = "whatsapp" | "email";

export type LeadTemperature = "hot" | "warm" | "cold";

export type EnquiryStatus =
  | "new"
  | "processing"
  | "draft_ready"
  | "replied"
  | "booked"
  | "cold_flagged"
  | "followed_up";

export type AIStage =
  | "idle"
  | "reading_kb"
  | "drafting_reply"
  | "extracting_details"
  | "done";

export interface Message {
  id: string;
  sender: "customer" | "ai" | "owner";
  text: string;
  timestamp: string; // ISO string
  status?: "sent" | "delivered" | "read" | "draft" | "failed";
  source?: "gemini" | "demo";
}

export interface ExtractedBooking {
  customerName: string;
  contact: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
  quantity: number;
  estimatedValue: number;
  intent: string;
  confidence: number; // 0-100
  notes?: string;
}

export interface Enquiry {
  id: string;
  channel: Channel;
  customerName: string;
  customerContact: string; // phone or email
  avatarInitials: string;
  subject?: string; // email only
  messages: Message[];
  status: EnquiryStatus;
  temperature: LeadTemperature;
  createdAt: string; // ISO
  lastActivityAt: string; // ISO
  lastCustomerMessageAt: string; // ISO
  unread: boolean;
  ownerAlert: string; // 1-line summary alert
  aiDraftReply: string;
  aiConfidence: number;
  aiSource?: "gemini" | "demo";
  extracted: ExtractedBooking;
  followUpSentCount: number;
  lastFollowUpDraft?: string;
}

export type PipelineStage = "new_enquiry" | "quoted" | "follow_up" | "won" | "lost";

export interface PipelineLead {
  id: string;
  name: string;
  contact: string;
  service: string;
  value: number;
  quantity: number;
  stage: PipelineStage;
  channel: Channel;
  temperature: LeadTemperature;
  enquiryId?: string;
  invoiceId?: string;
  notes?: string;
  updatedAt: string; // ISO
  createdAt: string; // ISO
}

export type ExpenseCategory =
  | "Supplies"
  | "Utilities"
  | "Rent"
  | "Marketing"
  | "Staff"
  | "Other";

export interface ExpenseRecord {
  id: string;
  vendor: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  taxAmount: number;
  totalAmount: number;
  summary: string;
  thumbnailUrl?: string; // optional data URL preview
  source: "gemini" | "demo" | "manual";
  createdAt: string; // ISO
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  unit: string; // e.g. "60 min", "per session", "per box"
  description: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface DayTiming {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface ChannelConnection {
  connected: boolean;
  statusLabel: string;
  identifier: string;
  webhookUrl: string;
}

export interface BusinessBrain {
  businessName: string;
  category: string;
  tagline: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  currency: CurrencyCode;
  taxRate: number;
  taxLabel: string; // e.g. "GST" or "Tax"
  brandTone: string;
  bookingPolicy: string;
  paymentInstructions: string;
  timings: DayTiming[];
  services: ServiceItem[];
  faqs: FAQItem[];
  autopilot: {
    autoSendReplies: boolean;
    strictKnowledgeBaseOnly: boolean;
    showConfidenceScores: boolean;
    followUpThresholdHours: number;
  };
  connections: {
    whatsapp: ChannelConnection;
    gmail: ChannelConnection;
    googleBusiness: ChannelConnection;
  };
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceDoc {
  id: string;
  docType: "quote" | "invoice";
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  enquiryId?: string;
  leadId?: string;
  customerName: string;
  customerContact: string;
  customerAddress: string;
  items: InvoiceLineItem[];
  discount: number;
  taxRate: number;
  notes: string;
  accentColor: string;
  status: "draft" | "sent" | "paid";
  createdAt: string;
}

export interface InvoicePrefillDraft {
  docType?: "quote" | "invoice";
  leadId?: string;
  enquiryId?: string;
  customerName: string;
  customerContact?: string;
  service: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export interface StudioHistoryItem {
  id: string;
  kind: "review" | "marketing" | "promo_image";
  platform: string;
  inputSummary: string;
  output: string;
  hashtags?: string[];
  cta?: string;
  ctaUrl?: string;
  ctaLabel?: string;
  bestTime?: string;
  rating?: number;
  imageDataUrl?: string;
  aspectRatio?: PromoAspectRatio;
  vibe?: PromoVibe;
  headline?: string;
  source: "gemini" | "demo";
  createdAt: string;
}

export type PromoVibe =
  | "Clean Studio"
  | "Bold Offer"
  | "Warm Glow"
  | "Minimal Editorial";

export type PromoAspectRatio = "1:1" | "9:16";

export interface OverviewMetricsPoint {
  date: string;
  label: string;
  enquiries: number;
  autoResolved: number;
  whatsapp: number;
  email: number;
}

export interface AppState {
  brain: BusinessBrain;
  enquiries: Enquiry[];
  pipelineLeads: PipelineLead[];
  invoices: InvoiceDoc[];
  expenses: ExpenseRecord[];
  studioHistory: StudioHistoryItem[];
  chartSeries: OverviewMetricsPoint[];
  statsAdjustment: {
    enquiriesHandled: number;
    minutesSaved: number;
    avgResponseSeconds: number;
  };
}

export interface SimulatorScenario {
  id: string;
  label: string;
  channel: Channel;
  customerName: string;
  customerContact: string;
  subject?: string;
  message: string;
  tag: string;
}

export interface InlineImagePayload {
  base64: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
}

export type AIRequestPayload =
  | {
      mode: "inbox_reply";
      brain: BusinessBrain;
      channel: Channel;
      customerName: string;
      customerContact: string;
      subject?: string;
      conversationHistory: { sender: "customer" | "ai" | "owner"; text: string }[];
      latestMessage: string;
    }
  | {
      mode: "followup";
      brain: BusinessBrain;
      channel: Channel;
      customerName: string;
      service: string;
      hoursSinceReply: number;
      tone: "Friendly" | "Urgent Value" | "Short Check-in";
      conversationSummary: string;
    }
  | {
      mode: "review_reply";
      brain: BusinessBrain;
      rating: number;
      reviewerName: string;
      reviewText: string;
      tone: "Warm & Grateful" | "Empathetic & Recovery" | "Short & Crisp" | "Promotional";
    }
  | {
      mode: "marketing_caption";
      brain: BusinessBrain;
      platform: "WhatsApp Broadcast" | "Instagram Post" | "Instagram Story";
      offerTopic: string;
      vibe: "Punchy & Modern" | "Luxury / Premium" | "Warm Local";
      includeOffer: string;
    }
  | {
      mode: "expense_scan";
      brain: BusinessBrain;
      image?: InlineImagePayload;
      fileName?: string;
    }
  | {
      mode: "quick_action";
      brain: BusinessBrain;
      roughText: string;
      language?: "en-IN" | "hi-IN";
    }
  | {
      mode: "promo_image";
      brain: BusinessBrain;
      prompt: string;
      vibe: PromoVibe;
      aspectRatio: PromoAspectRatio;
      bookingLink?: string;
    };

export interface InboxAIResult {
  reply: string;
  ownerAlert: string;
  temperature: LeadTemperature;
  confidence: number;
  extracted: ExtractedBooking;
}

export interface FollowUpAIResult {
  message: string;
  subject?: string;
  tip: string;
}

export interface ReviewAIResult {
  reply: string;
  sentiment: "positive" | "neutral" | "negative";
  tip: string;
}

export interface MarketingAIResult {
  caption: string;
  hashtags: string[];
  cta: string;
  bestTime: string;
}

export interface ExpenseScanAIResult {
  vendor: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  taxAmount: number;
  totalAmount: number;
  summary: string;
}

export type QuickActionIntent = "reply" | "invoice" | "lead";

export interface QuickActionAIResult {
  intent: QuickActionIntent;
  confidence: number;
  summary: string;
  customerName: string;
  customerContact: string;
  channel: Channel;
  service: string;
  amount: number;
  quantity: number;
  preferredDate: string; // YYYY-MM-DD
  preferredTime: string;
  replyDraft: string;
  notes: string;
}

export interface PromoImageAIResult {
  imageDataUrl: string | null; // null triggers crisp client-side HTML5 Canvas fallback
  mimeType: string;
  headline: string;
  subline: string;
  badge: string;
  whatsappNote: string;
  ctaLabel: string;
  ctaUrl: string;
  vibe: PromoVibe;
  aspectRatio: PromoAspectRatio;
  imageModel?: string;
  fallbackReason?: string;
}
