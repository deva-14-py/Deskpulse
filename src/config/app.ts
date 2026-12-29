/**
 * Central App & AI Configuration
 * ------------------------------------------------------------------
 * Rename your SaaS product, adjust branding, or swap the Gemini model
 * from this single file. Everything across the UI & API reads from here.
 */

export const APP_CONFIG = {
  /** Placeholder SaaS brand name (easily rebrandable here) */
  name: "DeskPulse",
  shortName: "DP",
  tagline: "AI Command Center for Small Businesses",
  version: "Phase 1.5 · CRM + Expenses + Voice AI",
  description:
    "Unified WhatsApp & Email AI inbox, lead CRM pipeline, expense receipt scanner, voice action bar, follow-up radar, instant print-ready quotes, review studio, and business knowledge brain.",

  /**
   * Default free-tier Gemini text model used by `/api/ai`.
   * You can override this at runtime via `GEMINI_MODEL` in `.env.local`.
   * Common free-tier models:
   *  - "gemini-3.5-flash-lite" (default — fast, lightweight, free tier)
   *  - "gemini-2.5-flash"
   *  - "gemini-2.5-flash-lite"
   */
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",

  /**
   * Default image generation model used by `/api/ai` (`mode: "promo_image"`).
   * You can override this at runtime via `GEMINI_IMAGE_MODEL` in `.env.local`.
   * Common options:
   *  - "gemini-2.5-flash-image" (default — native image generation via generateContent)
   *  - "gemini-3.1-flash-image" (newer native image generation model)
   *  - "imagen-4.0-fast-generate-001" (Imagen API via generateImages)
   */
  geminiImageModel:
    process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image",

  /** LocalStorage key namespace (versioned for safe migrations) */
  storageKey: "deskpulse_state_v1",
  themeStorageKey: "deskpulse_theme_v1",
  guestModeStorageKey: "deskpulse_guest_mode_v1",

  /** Default currency symbol/code for fresh workspaces */
  defaultCurrency: "INR" as const,

  /** Subtle simulated AI pipeline step delay (ms) for visual feedback */
  aiStepDelayMs: 420,

  /** Max receipt upload size for Expense Scanner (bytes) */
  maxReceiptBytes: 4 * 1024 * 1024,
} as const;

export const CURRENCY_OPTIONS = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]["code"];

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};
