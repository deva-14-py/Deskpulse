import type {
  AIRequestPayload,
  BusinessBrain,
  ExpenseCategory,
  ExpenseScanAIResult,
  FollowUpAIResult,
  InboxAIResult,
  MarketingAIResult,
  PromoImageAIResult,
  PromoVibe,
  QuickActionAIResult,
  QuickActionIntent,
  ReviewAIResult,
} from "@/types";
import { CURRENCY_SYMBOLS } from "@/config/app";
import { todayISO } from "@/lib/utils";

function formatBrainSummary(brain: BusinessBrain): string {
  const sym = CURRENCY_SYMBOLS[brain.currency] ?? "₹";
  const services = brain.services
    .map((s) => `- ${s.name}: ${sym}${s.price} (${s.unit}) — ${s.description}`)
    .join("\n");
  const faqs = brain.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n");
  const timings = brain.timings
    .map((t) => `${t.day}: ${t.closed ? "Closed" : `${t.open}–${t.close}`}`)
    .join(" | ");

  return [
    `Business: ${brain.businessName} (${brain.category})`,
    `Tagline: ${brain.tagline}`,
    `Phone: ${brain.phone} | Email: ${brain.email} | Address: ${brain.address}`,
    `Timings: ${timings}`,
    `Tax: ${brain.taxRate}% ${brain.taxLabel}`,
    `Brand Tone: ${brain.brandTone}`,
    `Booking Policy: ${brain.bookingPolicy}`,
    `Payment Info: ${brain.paymentInstructions}`,
    `Services & Pricing:\n${services}`,
    `FAQs:\n${faqs}`,
  ].join("\n\n");
}

function matchService(brain: BusinessBrain, text: string) {
  const lower = text.toLowerCase();
  const scored = brain.services.map((s) => {
    const words = s.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    let score = 0;
    for (const w of words) {
      if (lower.includes(w)) score += 2;
    }
    if (lower.includes("bridal") && s.name.toLowerCase().includes("bridal")) score += 3;
    if (lower.includes("trial") && s.name.toLowerCase().includes("trial")) score += 4;
    if (lower.includes("full bridal") && s.name.toLowerCase().includes("full bridal")) score += 5;
    if ((lower.includes("hydra") || lower.includes("facial")) && s.name.toLowerCase().includes("facial")) score += 4;
    if (lower.includes("keratin") && s.name.toLowerCase().includes("keratin")) score += 4;
    if (lower.includes("spa") && s.name.toLowerCase().includes("spa")) score += 3;
    if ((lower.includes("haircut") || lower.includes("cut")) && s.name.toLowerCase().includes("haircut")) score += 3;
    if (lower.includes("gift") || lower.includes("combo")) score += 1;
    return { service: s, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.score > 0 ? scored[0].service : brain.services[0];
}

function extractQuantity(text: string): number {
  const lower = text.toLowerCase();
  const numMatch = lower.match(/\b(\d+)\s*(guests?|people|members?|slots?|founders?|kg|boxes?|sessions?|colleagues?|log|logo)\b/);
  if (numMatch) return Math.min(100, Math.max(1, parseInt(numMatch[1], 10)));
  if (/\b(two|couple|sister|both of us|do log)\b/.test(lower)) return 2;
  if (/\bthree\b/.test(lower)) return 3;
  if (/\bfour\b/.test(lower)) return 4;
  return 1;
}

function extractTime(text: string): string {
  const m = text.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i);
  if (m) return m[1].toUpperCase();
  if (/morning|subah/i.test(text)) return "10:30 AM";
  if (/afternoon|dopahar/i.test(text)) return "3:00 PM";
  if (/evening|shaam/i.test(text)) return "5:30 PM";
  return "Flexible";
}

function extractDate(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("tomorrow") || lower.includes("kal")) return todayISO(1);
  if (lower.includes("today") || lower.includes("aaj")) return todayISO(0);
  if (lower.includes("next week")) return todayISO(7);
  if (lower.includes("monday") || lower.includes("somwar")) return todayISO(1);
  if (lower.includes("tuesday")) return todayISO(2);
  if (lower.includes("wednesday") || lower.includes("wed")) return todayISO(3);
  if (lower.includes("thursday") || lower.includes("thu")) return todayISO(4);
  if (lower.includes("friday") || lower.includes("fri")) return todayISO(5);
  if (lower.includes("saturday") || lower.includes("sat")) return todayISO(2);
  if (lower.includes("sunday") || lower.includes("sun")) return todayISO(3);
  return todayISO(2);
}

function extractAmount(text: string): number | null {
  // Match patterns like "₹2500", "Rs 2,500", "2500 ka", "2.5k", "25000"
  const kMatch = text.match(/\b(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
  const currMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (currMatch) return Math.round(parseFloat(currMatch[1].replace(/,/g, "")));
  const kaMatch = text.match(/\b([\d,]{3,7})\s*(?:ka|ki|ke|rs|rupees|inr|quote|bill|invoice)?\b/i);
  if (kaMatch) {
    const val = parseFloat(kaMatch[1].replace(/,/g, ""));
    if (val >= 100 && val <= 10000000) return Math.round(val);
  }
  return null;
}

function extractPersonName(text: string): string {
  // Hinglish patterns: "Rahul ko ...", "Priya ka ...", "reply to Neha ...", "lead Vikram ..."
  const koMatch = text.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:ko|ka|ki|ke|for)\b/);
  if (koMatch) return koMatch[1];
  const toMatch = text.match(/\b(?:to|for|lead|client|customer|name)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (toMatch) {
    const candidate = toMatch[1];
    if (!/^(the|this|that|next|friday|monday|tuesday|wednesday|thursday|saturday|sunday|a|an|my|our)$/i.test(candidate)) {
      return candidate
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
  }
  const anyCap = text.match(/\b([A-Z][a-z]{2,15})\b/);
  if (anyCap && !/^(Add|New|Send|Create|Make|Reply|Quote|Invoice|Draft|Tell|Call|Book|Lead|WhatsApp|Email|Friday|Saturday|Sunday|Monday|Tuesday|Wednesday|Thursday|HydraFacial|Keratin|Bridal|Spa|Haircut)$/.test(anyCap[1])) {
    return anyCap[1];
  }
  return "New Client";
}

export function buildPromoCtaUrl(
  brain: BusinessBrain,
  prompt: string,
  customLink?: string
): string {
  const candidate = customLink?.trim();
  if (candidate) {
    if (/^https?:\/\//i.test(candidate)) return candidate;
    if (/^wa\.me\//i.test(candidate)) return `https://${candidate}`;
    return `https://${candidate}`;
  }

  const savedSite = brain.website?.trim();
  if (savedSite && /^https?:\/\//i.test(savedSite)) {
    return savedSite;
  }

  const digitsSource = brain.phone || brain.connections.whatsapp.identifier || "";
  const digits = digitsSource.replace(/\D/g, "");
  const cleanDigits = digits.length === 10 ? `91${digits}` : digits;
  const prefill = `Hi ${brain.businessName}! I saw your promo: "${prompt.trim().slice(0, 90)}" — I'd like to book or know more.`;

  if (cleanDigits.length >= 8) {
    return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(prefill)}`;
  }

  return savedSite ? `https://${savedSite}` : "https://wa.me/";
}

function deriveHeadline(prompt: string): { headline: string; badge: string } {
  const cleaned = prompt.trim().replace(/\s+/g, " ");
  const percentMatch = cleaned.match(/(\d{1,2}\s*%\s*off|flat\s*[₹$£€]?\s*\d[\d,]*\s*off|buy\s*\d+\s*get\s*\d+|2x1|bogo)/i);
  const badge = percentMatch
    ? percentMatch[0].toUpperCase()
    : /flash|today|weekend|limited/i.test(cleaned)
    ? "LIMITED OFFER"
    : /combo|bundle|package/i.test(cleaned)
    ? "SPECIAL COMBO"
    : /slot|appointment|book|open/i.test(cleaned)
    ? "NOW BOOKING"
    : "FEATURED PROMO";

  const words = cleaned.split(" ").slice(0, 6).join(" ");
  const headline = words.length > 44 ? `${words.slice(0, 42).trim()}…` : words;
  return {
    headline: headline.charAt(0).toUpperCase() + headline.slice(1),
    badge,
  };
}

export function buildPromoCopyFallback(
  payload: Extract<AIRequestPayload, { mode: "promo_image" }>
): Omit<PromoImageAIResult, "imageDataUrl" | "mimeType" | "imageModel" | "fallbackReason"> {
  const { brain, prompt, vibe, aspectRatio, bookingLink } = payload;
  const { headline, badge } = deriveHeadline(prompt);
  const ctaUrl = buildPromoCtaUrl(brain, prompt, bookingLink);
  const isSlot = /slot|appointment|book|walk-?in/i.test(prompt);
  const ctaLabel = isSlot ? "Reserve Your Slot on WhatsApp" : "Claim Offer on WhatsApp";

  const subline =
    prompt.trim().length > 44
      ? prompt.trim().slice(0, 120)
      : `${brain.tagline} · ${brain.address.split(",")[0]}`;

  const whatsappNote = `Hi there! *${headline}* at ${brain.businessName}.\n\n${prompt.trim()}\n\nTap the link below to book directly on WhatsApp or ask any quick question — limited availability!`;

  return {
    headline,
    subline,
    badge,
    whatsappNote,
    ctaLabel,
    ctaUrl,
    vibe,
    aspectRatio,
  };
}

export function buildPromoImagePrompt(
  payload: Extract<AIRequestPayload, { mode: "promo_image" }>,
  copy: Pick<PromoImageAIResult, "headline" | "badge">
): string {
  const vibeStyle: Record<PromoVibe, string> = {
    "Clean Studio":
      "bright minimalist studio photography, crisp porcelain & slate surfaces, soft diffused daylight, subtle indigo accent lighting, uncluttered negative space, modern commercial aesthetic",
    "Bold Offer":
      "high-contrast dramatic commercial advertising visual, deep obsidian backdrop with vivid crimson-amber rim lighting, dynamic geometric depth, sharp energetic retail campaign feel",
    "Warm Glow":
      "luminous golden-hour editorial photography, rich warm espresso, champagne and terracotta tones, soft bokeh highlights, inviting luxury boutique atmosphere",
    "Minimal Editorial":
      "refined magazine editorial still-life, warm bone-ivory paper textures, balanced asymmetry, delicate shadows, quiet luxury composition, generous clean margins",
  };

  return [
    `Create a high-craft, task-matched promotional social media visual for a small business called "${payload.brain.businessName}" (${payload.brain.category}).`,
    `What is being promoted: ${payload.prompt.trim()}.`,
    `Visual vibe & art direction: ${vibeStyle[payload.vibe]}.`,
    `Format: ${payload.aspectRatio} vertical/square social media creative suitable for WhatsApp broadcasts and Instagram.`,
    `Focal mood: clean hero composition matching "${copy.headline}" (${copy.badge}). Avoid cluttered small text, watermarks, distorted faces, or generic stock logos. Keep typography ultra-minimal or leave clean visual space so the business looks premium and trustworthy.`,
  ].join(" ");
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  const consumed = lines.join(" ").split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumed).join(" ");
  if (remaining) {
    let last = remaining;
    while (ctx.measureText(last).width > maxWidth && last.length > 4) {
      last = `${last.slice(0, -2)}…`;
    }
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

/**
 * High-craft client-side HTML5 Canvas fallback poster generator.
 * Used seamlessly when no GEMINI_API_KEY is configured or the image model is rate-limited.
 */
export function renderPromoCanvasFallback(
  data: PromoImageAIResult,
  brain: BusinessBrain
): string {
  if (typeof document === "undefined") return "";

  const isStory = data.aspectRatio === "9:16";
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const palettes: Record<
    PromoVibe,
    {
      bg1: string;
      bg2: string;
      orb1: string;
      orb2: string;
      accent: string;
      text: string;
      muted: string;
      cardBg: string;
      cardBorder: string;
      badgeText: string;
    }
  > = {
    "Clean Studio": {
      bg1: "#0B0D17",
      bg2: "#161B2E",
      orb1: "rgba(99, 102, 241, 0.48)",
      orb2: "rgba(16, 185, 129, 0.28)",
      accent: "#818CF8",
      text: "#F8FAFC",
      muted: "#94A3B8",
      cardBg: "rgba(255,255,255,0.06)",
      cardBorder: "rgba(255,255,255,0.14)",
      badgeText: "#EEF2FF",
    },
    "Bold Offer": {
      bg1: "#09090B",
      bg2: "#240B16",
      orb1: "rgba(244, 63, 94, 0.55)",
      orb2: "rgba(245, 158, 11, 0.42)",
      accent: "#FB7185",
      text: "#FFFFFF",
      muted: "#D4D4D8",
      cardBg: "rgba(244,63,94,0.14)",
      cardBorder: "rgba(251,113,133,0.45)",
      badgeText: "#FFFFFF",
    },
    "Warm Glow": {
      bg1: "#1C120C",
      bg2: "#2E1A11",
      orb1: "rgba(245, 158, 11, 0.44)",
      orb2: "rgba(234, 88, 12, 0.34)",
      accent: "#FBBF24",
      text: "#FFFBEB",
      muted: "#D6C5B3",
      cardBg: "rgba(251,191,36,0.1)",
      cardBorder: "rgba(251,191,36,0.32)",
      badgeText: "#1C120C",
    },
    "Minimal Editorial": {
      bg1: "#F5F2EB",
      bg2: "#EBE6DC",
      orb1: "rgba(99, 102, 241, 0.14)",
      orb2: "rgba(16, 185, 129, 0.10)",
      accent: "#18181B",
      text: "#18181B",
      muted: "#57534E",
      cardBg: "rgba(24,24,27,0.05)",
      cardBorder: "rgba(24,24,27,0.14)",
      badgeText: "#F5F2EB",
    },
  };

  const p = palettes[data.vibe] ?? palettes["Clean Studio"];
  const isLight = data.vibe === "Minimal Editorial";

  // Background linear gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(1, p.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Ambient soft orbs
  const orb1 = ctx.createRadialGradient(W * 0.82, H * 0.2, 40, W * 0.82, H * 0.2, W * 0.65);
  orb1.addColorStop(0, p.orb1);
  orb1.addColorStop(1, "transparent");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(W * 0.18, H * 0.78, 30, W * 0.18, H * 0.78, W * 0.6);
  orb2.addColorStop(0, p.orb2);
  orb2.addColorStop(1, "transparent");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  ctx.strokeStyle = isLight ? "rgba(24,24,27,0.045)" : "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;
  const step = 90;
  for (let x = step; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = step; y < H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer editorial frame
  const pad = 64;
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 44);
  ctx.stroke();

  // Top brand pill
  const innerX = pad + 64;
  const topY = isStory ? 180 : 148;
  ctx.font = "600 28px Inter, Arial, sans-serif";
  ctx.fillStyle = p.text;
  ctx.fillText(brain.businessName.toUpperCase(), innerX, topY);

  ctx.font = "500 20px Inter, Arial, sans-serif";
  ctx.fillStyle = p.muted;
  ctx.fillText(brain.category, innerX, topY + 34);

  // Vibe accent ring graphic on top-right
  ctx.save();
  ctx.strokeStyle = p.accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W - innerX - 24, topY + 4, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(W - innerX - 24, topY + 4, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Offer badge pill
  const badgeY = isStory ? 560 : 340;
  ctx.font = "700 24px Inter, Arial, sans-serif";
  const badgeText = (data.badge || "SPECIAL OFFER").toUpperCase();
  const badgeW = Math.min(W - innerX * 2, ctx.measureText(badgeText).width + 52);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.roundRect(innerX, badgeY, badgeW, 56, 28);
  ctx.fill();
  ctx.fillStyle = p.badgeText;
  ctx.fillText(badgeText, innerX + 26, badgeY + 37);

  // Main Headline (wrapped cleanly)
  const contentWidth = W - innerX * 2;
  const headlineSize = isStory ? 92 : 76;
  ctx.font = `700 ${headlineSize}px Inter, Arial, sans-serif`;
  ctx.fillStyle = p.text;
  const headLines = wrapCanvasText(ctx, data.headline || "Limited Time Offer", contentWidth, 3);
  let cursorY = badgeY + (isStory ? 168 : 138);
  for (const line of headLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += headlineSize * 1.12;
  }

  // Supporting subline
  ctx.font = `400 ${isStory ? 34 : 28}px Inter, Arial, sans-serif`;
  ctx.fillStyle = p.muted;
  const subLines = wrapCanvasText(ctx, data.subline || brain.tagline, contentWidth, 3);
  cursorY += 24;
  for (const line of subLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += isStory ? 48 : 40;
  }

  // CTA Pill card near bottom
  const footerH = 128;
  const ctaY = H - pad - footerH - (isStory ? 140 : 96);
  ctx.fillStyle = isLight ? "#18181B" : p.accent;
  ctx.beginPath();
  ctx.roundRect(innerX, ctaY, Math.min(contentWidth, 580), 86, 43);
  ctx.fill();
  ctx.font = "700 28px Inter, Arial, sans-serif";
  ctx.fillStyle = isLight ? "#FFFFFF" : p.badgeText === "#1C120C" ? "#1C120C" : "#FFFFFF";
  ctx.fillText(data.ctaLabel.slice(0, 32), innerX + 42, ctaY + 53);

  // Subtle arrow
  ctx.fillText("→", innerX + Math.min(contentWidth, 580) - 66, ctaY + 52);

  // Footer hairline + contact details
  const lineY = H - pad - footerH;
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, lineY);
  ctx.lineTo(W - innerX, lineY);
  ctx.stroke();

  ctx.font = "500 22px Inter, Arial, sans-serif";
  ctx.fillStyle = p.text;
  ctx.fillText(brain.phone || brain.email, innerX, lineY + 54);
  ctx.font = "400 20px Inter, Arial, sans-serif";
  ctx.fillStyle = p.muted;
  ctx.fillText(brain.address.slice(0, 52), innerX, lineY + 90);

  return canvas.toDataURL("image/png");
}

export function runFallbackAI(
  payload: AIRequestPayload
):
  | InboxAIResult
  | FollowUpAIResult
  | ReviewAIResult
  | MarketingAIResult
  | ExpenseScanAIResult
  | QuickActionAIResult
  | PromoImageAIResult {
  const { brain } = payload;
  const sym = CURRENCY_SYMBOLS[brain.currency] ?? "₹";

  if (payload.mode === "promo_image") {
    return {
      ...buildPromoCopyFallback(payload),
      imageDataUrl: null,
      mimeType: "image/png",
      fallbackReason: "Using HTML5 Canvas poster fallback.",
    };
  }

  if (payload.mode === "expense_scan") {
    const name = (payload.fileName || "").toLowerCase();
    let sample: ExpenseScanAIResult;

    if (name.includes("electric") || name.includes("bescom") || name.includes("utility") || name.includes("power")) {
      sample = {
        vendor: "BESCOM Power Utility",
        date: todayISO(-3),
        category: "Utilities",
        taxAmount: 420,
        totalAmount: 4860,
        summary: "Monthly commercial electricity bill (Indiranagar studio)",
      };
    } else if (name.includes("meta") || name.includes("insta") || name.includes("ads") || name.includes("google")) {
      sample = {
        vendor: "Meta Platforms Ads India",
        date: todayISO(-1),
        category: "Marketing",
        taxAmount: 972,
        totalAmount: 6372,
        summary: "Instagram bridal reels & local boost campaign (incl. 18% GST)",
      };
    } else if (name.includes("rent") || name.includes("lease")) {
      sample = {
        vendor: "Indiranagar Estates Pvt Ltd",
        date: todayISO(-5),
        category: "Rent",
        taxAmount: 8100,
        totalAmount: 53100,
        summary: "Studio monthly lease invoice with GST",
      };
    } else {
      sample = {
        vendor: "Nykaa Pro Beauty Supplies",
        date: todayISO(-2),
        category: "Supplies",
        taxAmount: 1465,
        totalAmount: 9605,
        summary: "Olaplex No.3, Kérastase serum & HydraFacial refill kit",
      };
    }

    return sample;
  }

  if (payload.mode === "quick_action") {
    const text = payload.roughText.trim();
    const lower = text.toLowerCase();
    const matched = matchService(brain, text);
    const amount = extractAmount(text) ?? matched?.price ?? 2500;
    const quantity = extractQuantity(text);
    const customerName = extractPersonName(text);
    const preferredDate = extractDate(text);
    const preferredTime = extractTime(text);
    const channel = /email|mail/i.test(text) ? "email" : "whatsapp";

    let intent: QuickActionIntent = "lead";
    if (/(quote|invoice|bill|estimate|receipt|quotation|bhej\s*do)/i.test(lower) && (/(quote|invoice|bill|estimate|quotation)/i.test(lower) || extractAmount(text) !== null)) {
      intent = "invoice";
    } else if (/(reply|respond|message|tell|bolo|bata\s*do|confirm|text|send\s+msg)/i.test(lower)) {
      intent = "reply";
    } else {
      intent = "lead";
    }

    const phoneMatch = text.match(/(\+?\d[\d\s-]{8,14})/);
    const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    const customerContact =
      emailMatch?.[0] || phoneMatch?.[0]?.trim() || (channel === "email" ? `${customerName.toLowerCase().replace(/\s+/g, ".")}@example.com` : "+91 98200 44120");

    const serviceName = matched?.name ?? "Salon Consultation";
    const replyDraft =
      channel === "email"
        ? `Hi ${customerName.split(" ")[0]},\n\nThank you for connecting with ${brain.businessName}! ${serviceName} is ${sym}${amount.toLocaleString("en-IN")}${preferredTime !== "Flexible" ? ` and we can hold ${preferredDate} at ${preferredTime}` : ""}. ${brain.bookingPolicy}\n\nLet us know if you'd like to confirm!\n\nWarm regards,\n${brain.ownerName}`
        : `Hi ${customerName.split(" ")[0]}! ${serviceName} is ${sym}${amount.toLocaleString("en-IN")}${preferredTime !== "Flexible" ? ` — we can hold ${preferredDate} at ${preferredTime}` : ""}. ${brain.faqs[0]?.answer ?? ""} Would you like me to confirm your slot?`;

    const summary =
      intent === "invoice"
        ? `Create ${sym}${(amount * quantity).toLocaleString("en-IN")} quote for ${customerName} (${serviceName})`
        : intent === "reply"
        ? `Draft ${channel === "whatsapp" ? "WhatsApp" : "Email"} reply to ${customerName}`
        : `Add ${customerName} to Pipeline (${serviceName} · ${sym}${(amount * quantity).toLocaleString("en-IN")})`;

    return {
      intent,
      confidence: 92,
      summary,
      customerName,
      customerContact,
      channel,
      service: serviceName,
      amount,
      quantity,
      preferredDate,
      preferredTime,
      replyDraft,
      notes: `Parsed from quick note: "${text}"`,
    };
  }

  if (payload.mode === "inbox_reply") {
    const msg = payload.latestMessage;
    const lower = msg.toLowerCase();
    const matched = matchService(brain, msg);
    const qty = extractQuantity(msg);
    const time = extractTime(msg);
    const prefDate = extractDate(msg);
    const firstName = payload.customerName.split(" ")[0] || "there";

    const isGroup = qty >= 4 || lower.includes("group") || lower.includes("team") || lower.includes("corporate");
    const subtotal = (matched?.price ?? 2500) * qty;
    const discount = isGroup ? Math.round(subtotal * 0.15) : 0;
    const hasVenueFee = lower.includes("venue") || lower.includes("location") || lower.includes("travel") || lower.includes("koramangala") || lower.includes("whitefield");
    const travelFee = hasVenueFee ? 3500 : 0;
    const estValue = subtotal - discount + travelFee;

    const matchedFaqBits: string[] = [];
    if (lower.includes("parking") || lower.includes("valet")) {
      const f = brain.faqs.find((x) => x.question.toLowerCase().includes("park"));
      if (f) matchedFaqBits.push(f.answer);
    }
    if (lower.includes("reschedul") || lower.includes("cancel") || lower.includes("flight")) {
      const f = brain.faqs.find((x) => x.question.toLowerCase().includes("cancel") || x.question.toLowerCase().includes("reschedul"));
      if (f) matchedFaqBits.push(f.answer);
    }
    if (lower.includes("product") || lower.includes("sulfate")) {
      const f = brain.faqs.find((x) => x.question.toLowerCase().includes("product"));
      if (f) matchedFaqBits.push(f.answer);
    }
    if (hasVenueFee) {
      const f = brain.faqs.find((x) => x.question.toLowerCase().includes("venue"));
      if (f) matchedFaqBits.push(f.answer);
    }

    const isHot =
      lower.includes("book") ||
      lower.includes("slot") ||
      lower.includes("quote") ||
      lower.includes("tomorrow") ||
      lower.includes("bridal") ||
      lower.includes("gst") ||
      qty >= 2;

    const priceLine = matched
      ? `${matched.name} (${matched.unit}) is ${sym}${matched.price.toLocaleString("en-IN")}${qty > 1 ? ` × ${qty} = ${sym}${subtotal.toLocaleString("en-IN")}` : ""}.`
      : "We'd be happy to share our current menu and pricing.";

    const discountLine = isGroup
      ? ` Since you're booking for ${qty} guests, you qualify for our 15% weekday group discount (estimated total ${sym}${estValue.toLocaleString("en-IN")} + ${brain.taxRate}% ${brain.taxLabel}).`
      : "";

    const policyLine =
      lower.includes("advance") || lower.includes("lock") || lower.includes("bridal") || isHot
        ? ` ${brain.bookingPolicy}`
        : "";

    const faqLine = matchedFaqBits.length > 0 ? ` ${matchedFaqBits.join(" ")}` : "";

    const greeting =
      payload.channel === "email"
        ? `Hi ${firstName},\n\nThank you for contacting ${brain.businessName}! `
        : `Hi ${firstName}! `;

    const closing =
      payload.channel === "email"
        ? `\n\nWould you like me to hold ${time !== "Flexible" ? `the ${time} slot` : "a slot"} or share a formal PDF quote?\n\nWarm regards,\n${brain.businessName}`
        : ` Would you like me to reserve ${time !== "Flexible" ? `the ${time} slot` : "a preferred slot"} for you?`;

    const reply = `${greeting}${priceLine}${discountLine}${faqLine}${policyLine}${closing}`;

    const ownerAlert = `${isHot ? "🔥 Hot lead" : "💬 New enquiry"} (${sym}${estValue.toLocaleString("en-IN")} est.) — ${payload.customerName} asked about ${matched?.name ?? "services"}${qty > 1 ? ` for ${qty} guests` : ""} on ${payload.channel === "whatsapp" ? "WhatsApp" : "Email"}.`;

    return {
      reply,
      ownerAlert,
      temperature: isHot ? "hot" : "warm",
      confidence: matched ? 95 : 86,
      extracted: {
        customerName: payload.customerName,
        contact: payload.customerContact,
        service: matched?.name ?? "General Consultation",
        preferredDate: prefDate,
        preferredTime: time,
        quantity: qty,
        estimatedValue: estValue,
        intent: isGroup
          ? "Corporate / Group Quote"
          : lower.includes("bridal")
          ? "Bridal Booking Inquiry"
          : "Appointment Booking",
        confidence: matched ? 95 : 86,
        notes: hasVenueFee
          ? "On-location travel fee noted. Confirm exact address."
          : isGroup
          ? "15% weekday group discount mentioned. Needs GST quote."
          : "Generated strictly from Business Brain (Demo Mode).",
      },
    };
  }

  if (payload.mode === "followup") {
    const firstName = payload.customerName.split(" ")[0];
    const toneLine =
      payload.tone === "Urgent Value"
        ? `Just a quick heads-up that our prime weekend slots for ${payload.service} are nearly full.`
        : payload.tone === "Short Check-in"
        ? `Quickly checking in on your ${payload.service} enquiry from earlier.`
        : `Hope your week is going well! Wanted to gently follow up on your ${payload.service} enquiry.`;

    const message =
      payload.channel === "email"
        ? `Hi ${firstName},\n\n${toneLine} Happy to hold a convenient time or answer any questions about pricing and policies.\n\nJust reply here with what works best for you!\n\nWarmly,\n${brain.ownerName}\n${brain.businessName}`
        : `Hi ${firstName}! ${toneLine} Happy to hold a slot or clarify anything if you're still interested — just let me know 😊`;

    return {
      message,
      subject:
        payload.channel === "email"
          ? `Quick check-in: your ${payload.service} enquiry at ${brain.businessName}`
          : undefined,
      tip: `Best sent between 11 AM–1 PM or 5 PM–7 PM for higher reply rates.`,
    };
  }

  if (payload.mode === "review_reply") {
    const firstName = payload.reviewerName.split(" ")[0] || "there";
    const sentiment =
      payload.rating >= 4 ? "positive" : payload.rating === 3 ? "neutral" : "negative";

    let reply = "";
    if (sentiment === "positive") {
      reply =
        payload.tone === "Short & Crisp"
          ? `Thank you so much, ${firstName}! So glad you loved your visit to ${brain.businessName}. See you again soon!`
          : payload.tone === "Promotional"
          ? `Thank you for the wonderful ${payload.rating}-star review, ${firstName}! We're so glad you had a glowing experience at ${brain.businessName}. Don't forget to check out our weekday group perks next time you visit with friends!`
          : `Thank you so much for your kind ${payload.rating}-star review, ${firstName}! Hearing how much you enjoyed your experience truly makes our team's day at ${brain.businessName}. We look forward to welcoming you back soon!`;
    } else if (sentiment === "neutral") {
      reply = `Thank you for the honest feedback, ${firstName}. We're happy you loved the quality of service, and we're genuinely sorry about the delay. We've shared this with our scheduling team so your next visit to ${brain.businessName} runs right on time!`;
    } else {
      reply = `Hi ${firstName}, thank you for bringing this to our attention — we're truly sorry for the confusion. Clear, upfront pricing is very important to us at ${brain.businessName}. Please reach out to us at ${brain.phone} or ${brain.email} so ${brain.ownerName} can make this right personally.`;
    }

    return {
      reply,
      sentiment,
      tip:
        sentiment === "negative"
          ? "Respond within 24 hours and invite the customer offline so future readers see fast accountability."
          : "Replying to 5-star reviews boosts local Google Maps search ranking.",
    };
  }

  // marketing_caption
  const offer = payload.includeOffer.trim() || "Limited slots open this week";
  const isWA = payload.platform === "WhatsApp Broadcast";
  const caption = isWA
    ? `✨ *${payload.offerTopic}* at ${brain.businessName}\n\n${offer}. Treat yourself before our slots fill up!\n\n📍 ${brain.address}\nReply *BOOK* right here to grab your preferred time.`
    : payload.vibe === "Luxury / Premium"
    ? `${payload.offerTopic}.\n\nCrafted with care at ${brain.businessName} — ${brain.tagline.toLowerCase()}. ${offer}.\n\nReserve your private session via the link in bio.`
    : `${payload.offerTopic} ✨\n\nReady for a fresh reset? ${offer} at ${brain.businessName}. Drop us a DM or WhatsApp to lock your slot before the weekend rush!`;

  return {
    caption,
    hashtags: isWA
      ? []
      : [
          `#${brain.businessName.replace(/\s+/g, "")}`,
          "#LocalBusinessLove",
          "#SelfCareRitual",
          "#WeekendGlow",
          "#BengaluruWellness",
        ],
    cta: isWA ? "Reply BOOK to claim your slot" : "DM us or tap the link in bio to book",
    bestTime: isWA ? "Thu / Fri · 5:30 PM – 7:00 PM" : "Fri · 6:45 PM or Sun · 11:00 AM",
  };
}

export function buildGeminiPrompt(payload: AIRequestPayload): string {
  const kb = formatBrainSummary(payload.brain);

  if (payload.mode === "promo_image") {
    return `You are a creative director and WhatsApp marketing copywriter for "${payload.brain.businessName}" (${payload.brain.category}).
Brand tone: ${payload.brain.brandTone}
Promotion brief: "${payload.prompt}"
Chosen visual vibe: ${payload.vibe}
Aspect ratio: ${payload.aspectRatio}

Write crisp, punchy English copy for a promotional poster + a short WhatsApp-ready note.
Respond ONLY with valid JSON (no markdown fences):
{
  "headline": "string (max 6 words, punchy poster headline)",
  "subline": "string (max 16 words, clear offer or benefit)",
  "badge": "string (2-3 uppercase words, e.g. FLASH DEAL, 20% OFF, NOW BOOKING)",
  "whatsappNote": "string (2-3 crisp lines in English, ready to send on WhatsApp with *bold* highlight on the main offer; do NOT include URLs inside this text)",
  "ctaLabel": "string (3-5 words, e.g. Reserve Your Slot Now)"
}`;
  }

  if (payload.mode === "expense_scan") {
    const categories: ExpenseCategory[] = [
      "Supplies",
      "Utilities",
      "Rent",
      "Marketing",
      "Staff",
      "Other",
    ];
    return `You are an accounting receipt parser for a small business (${payload.brain.businessName}).
Examine the attached receipt/bill image carefully and extract accurate structured data.
If a field is unclear, make the most reasonable conservative estimate. Today's date is ${todayISO(0)}.

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "vendor": "string (shop / supplier / utility company name)",
  "date": "YYYY-MM-DD",
  "category": "${categories.join('" | "')}",
  "taxAmount": number (numeric GST/tax amount only, 0 if none shown),
  "totalAmount": number (numeric grand total payable/paid),
  "summary": "string (short 1-line summary of items or bill period)"
}`;
  }

  if (payload.mode === "quick_action") {
    return `You are a voice-command & rough-note AI assistant for a small business owner.
Input may be in English, Hindi, or Hinglish (e.g. "Rahul ko 2500 ka facial quote bhej do Friday 4pm").
Strictly reference this Business Knowledge Base for pricing, tone, and policies when filling defaults:

=== BUSINESS KNOWLEDGE BASE ===
${kb}
=== END KNOWLEDGE BASE ===

User note: "${payload.roughText}"
Today's date is ${todayISO(0)}.

Classify the owner's intent into exactly one of:
- "invoice": wants to send/create a quote, estimate, or bill
- "reply": wants to draft a quick customer reply / message / confirmation
- "lead": wants to capture/add a new sales lead or enquiry onto the CRM pipeline

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "intent": "reply" | "invoice" | "lead",
  "confidence": number (0 to 100),
  "summary": "string (1 concise action summary for the owner)",
  "customerName": "string",
  "customerContact": "string (phone/email if mentioned, otherwise realistic placeholder)",
  "channel": "whatsapp" | "email",
  "service": "string (matched from Knowledge Base when possible)",
  "amount": number (unit price in ${payload.brain.currency}),
  "quantity": number (default 1),
  "preferredDate": "YYYY-MM-DD",
  "preferredTime": "string (e.g. 4:00 PM or Flexible)",
  "replyDraft": "string (ready-to-send customer message using the Knowledge Base)",
  "notes": "string (short contextual note)"
}`;
  }

  if (payload.mode === "inbox_reply") {
    const history = payload.conversationHistory
      .slice(-6)
      .map((m) => `${m.sender.toUpperCase()}: ${m.text}`)
      .join("\n");

    return `You are the AI Front-Desk Assistant for a small business.
Strictly obey this Knowledge Base. Do NOT invent services, prices, or policies outside it. If something is missing from the Knowledge Base, politely note you'll confirm with the owner (${payload.brain.ownerName}).

=== BUSINESS KNOWLEDGE BASE ===
${kb}
=== END KNOWLEDGE BASE ===

Channel: ${payload.channel.toUpperCase()}
Customer Name: ${payload.customerName}
Customer Contact: ${payload.customerContact}
${payload.subject ? `Email Subject: ${payload.subject}\n` : ""}
Recent Thread:
${history || "(New enquiry)"}

Latest Customer Message:
"${payload.latestMessage}"

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "reply": "string (concise, warm, ready-to-send reply matching the channel & brand tone)",
  "ownerAlert": "string (1 crisp actionable line for the business owner, e.g. with estimated value)",
  "temperature": "hot" | "warm" | "cold",
  "confidence": number (0 to 100),
  "extracted": {
    "customerName": "string",
    "contact": "string",
    "service": "string",
    "preferredDate": "YYYY-MM-DD",
    "preferredTime": "string",
    "quantity": number,
    "estimatedValue": number (numeric only in ${payload.brain.currency}),
    "intent": "string",
    "confidence": number (0 to 100),
    "notes": "string"
  }
}
Today's date is ${todayISO(0)}.`;
  }

  if (payload.mode === "followup") {
    return `You are the sales follow-up assistant for ${payload.brain.businessName}.
Knowledge Base Summary:
${kb}

Write a polite, human, non-pushy follow-up message for a cold/unreplied lead.
Channel: ${payload.channel.toUpperCase()}
Customer: ${payload.customerName}
Interested Service: ${payload.service}
Hours Since Last Reply: ${payload.hoursSinceReply}h
Tone: ${payload.tone}
Context: ${payload.conversationSummary}

Respond ONLY with valid JSON (no markdown fences):
{
  "message": "string",
  "subject": "string or null (only if email)",
  "tip": "string (1 short timing or conversion tip)"
}`;
  }

  if (payload.mode === "review_reply") {
    return `You are replying to a Google Review on behalf of ${payload.brain.businessName} (owner: ${payload.brain.ownerName}).
Tone requested: ${payload.tone}
Brand voice: ${payload.brain.brandTone}
Contact for offline escalation if negative: ${payload.brain.phone} / ${payload.brain.email}

Rating: ${payload.rating} / 5 stars
Reviewer: ${payload.reviewerName}
Review text: "${payload.reviewText}"

Respond ONLY with valid JSON (no markdown fences):
{
  "reply": "string (authentic, empathetic, never defensive, 2-4 sentences)",
  "sentiment": "positive" | "neutral" | "negative",
  "tip": "string (1 short reputation-management tip)"
}`;
  }

  return `You are a sharp social media copywriter for ${payload.brain.businessName}.
Knowledge Base:
${kb}

Create a ready-to-publish promo caption.
Platform: ${payload.platform}
Topic: ${payload.offerTopic}
Vibe: ${payload.vibe}
Offer / Hook: ${payload.includeOffer || "None specified"}

Respond ONLY with valid JSON (no markdown fences):
{
  "caption": "string (formatted nicely for the platform; use WhatsApp *bold* lightly if WhatsApp)",
  "hashtags": ["array", "of", "5", "relevant", "hashtags (empty array for WhatsApp)"],
  "cta": "string",
  "bestTime": "string (recommended posting window)"
}`;
}
