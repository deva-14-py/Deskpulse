# DeskPulse — AI Command Center for Small Businesses

A standalone, dark-mode-first SaaS dashboard built with **Next.js (App Router)**, **Tailwind CSS v4**, **Framer Motion**, **Lucide React**, **Recharts**, and **@google/genai**.

Everything runs out of the box in **Phase 1** using Local Storage + a smart Knowledge-Base-grounded AI simulator, and switches seamlessly to **live Google Gemini AI** the moment you add your `GEMINI_API_KEY` to `.env.local`.

---

## Core Modules

1. **Overview / Morning Brief** — Animated KPI cards, Recharts area chart (`7D / 14D / 30D`), live Owner Alerts feed, channel breakdown, and AI-extracted bookings.
2. **Unified AI Inbox (WhatsApp + Email Simulator)** — Two-pane inbox + live AI inspector, scenario launcher & custom enquiry composer, glowing live AI processing status badge, editable draft approval, booking extraction, and 1-line Owner Alert.
3. **Follow-Up Radar** — Flags silent cold leads, tracks revenue at risk, and generates one-click polite follow-ups (individually or in batch).
4. **Quick Quote / Invoice Maker** — Turn any enquiry into a crisp, print-ready A4 PDF quote or tax invoice (`window.print()`), plus WhatsApp-formatted summary copy.
5. **Review & Marketing Studio** — Google Review reply generator + WhatsApp Broadcast / Instagram Post / Story caption studio with live mobile preview.
6. **Business Brain (Settings)** — Edit business identity, timings, services/prices, FAQs, policies, industry presets (`Salon`, `Dental`, `Bakery`, `Interiors`), autopilot controls, and Phase 2 WhatsApp/Gmail/Google Business connector placeholders.

---

## Quick Start (Exact Commands)

### 0. Install Node.js (if not already installed)
```powershell
winget install OpenJS.NodeJS.LTS
```
*(Close and reopen your terminal after installing so `node` and `npm` are added to `PATH`.)*

### 1. Install Dependencies
```powershell
npm install
```

### 2. Configure Your Gemini API Key (Optional — Demo Mode works immediately!)
Copy `.env.example` to `.env.local`:
```powershell
copy .env.example .env.local
```
Open `.env.local` and paste your free-tier key from [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY=your_real_gemini_api_key
```

### 3. Run Locally
```powershell
npm run dev
```
Open **http://localhost:3000** in your browser. Press **`Ctrl+K`** (or **`⌘K`**) anytime to open the Command Palette!

### 4. Production Build Check
```powershell
npm run build
npm run start
```

---

## Rebrand or Change the Gemini Model

Open **`src/config/app.ts`** — both the app name and the default Gemini model live in one place:

```ts
export const APP_CONFIG = {
  name: "DeskPulse",
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
  // ...
};
```

You can also override the model without touching code by adding `GEMINI_MODEL=gemini-2.0-flash` to `.env.local`.
