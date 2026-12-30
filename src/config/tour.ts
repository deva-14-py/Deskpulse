import type { ModuleId } from "@/types";

export interface DemoTourStep {
  id: ModuleId;
  title: string;
  badge: string;
  description: string;
  ctaHint: string;
}

export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: "brain",
    title: "Business Brain",
    badge: "Step 1 · Knowledge Core",
    description:
      "This is your AI's single source of truth. Add your business name, timings, services, prices, FAQs, and policies so every reply, quote, and promo stays strictly accurate with zero guesswork.",
    ctaHint: "Click Business Brain",
  },
  {
    id: "inbox",
    title: "Unified AI Inbox",
    badge: "Step 2 · Smart Front Desk",
    description:
      "Handle WhatsApp and Email enquiries in one calm two-pane workspace. DeskPulse drafts grounded replies, extracts booking details, and summarizes every opportunity into a 1-line Owner Alert.",
    ctaHint: "Click AI Inbox",
  },
  {
    id: "pipeline",
    title: "Lead CRM Pipeline",
    badge: "Step 3 · Visual Sales Board",
    description:
      "Drag hot deals from New Enquiry through Quoted, Follow-Up, and Won. Column values calculate live, and one click turns any card directly into a print-ready quote.",
    ctaHint: "Click Pipeline",
  },
  {
    id: "expenses",
    title: "Expenses & Bill Scanner",
    badge: "Step 4 · Instant Bookkeeping",
    description:
      "Drop a receipt or bill photo to extract vendor, date, category, GST, and total automatically. Compare live Revenue vs. Expenses and export accountant-ready CSVs in one click.",
    ctaHint: "Click Expenses",
  },
  {
    id: "invoices",
    title: "Quotes & Invoices",
    badge: "Step 5 · Instant Billing",
    description:
      "Convert any enquiry or CRM lead into a clean, A4 print-ready Quote or Tax Invoice in seconds. Copy a formatted WhatsApp summary or mark it Paid to update your revenue chart.",
    ctaHint: "Click Quotes & Invoices",
  },
  {
    id: "studio",
    title: "Review & Marketing Studio",
    badge: "Step 6 · Growth Engine",
    description:
      "Generate empathetic Google review replies and ready-to-share WhatsApp promo images with clickable action links—complete with PNG downloads and saved campaign history.",
    ctaHint: "Click Studio",
  },
];
