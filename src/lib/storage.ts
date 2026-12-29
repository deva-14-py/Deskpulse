import { APP_CONFIG } from "@/config/app";
import type { AppState } from "@/types";
import { createInitialState } from "@/data/seed";

export function loadAppState(): AppState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(APP_CONFIG.storageKey);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createInitialState();
    if (!parsed || !parsed.brain || !Array.isArray(parsed.enquiries)) {
      return fallback;
    }
    return {
      brain: {
        ...fallback.brain,
        ...parsed.brain,
        autopilot: {
          ...fallback.brain.autopilot,
          ...(parsed.brain.autopilot ?? {}),
        },
        connections: {
          ...fallback.brain.connections,
          ...(parsed.brain.connections ?? {}),
        },
      },
      enquiries: parsed.enquiries,
      pipelineLeads: Array.isArray(parsed.pipelineLeads)
        ? parsed.pipelineLeads
        : fallback.pipelineLeads,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : fallback.invoices,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
      studioHistory: Array.isArray(parsed.studioHistory)
        ? parsed.studioHistory
        : fallback.studioHistory,
      chartSeries: Array.isArray(parsed.chartSeries) ? parsed.chartSeries : fallback.chartSeries,
      statsAdjustment: {
        ...fallback.statsAdjustment,
        ...(parsed.statsAdjustment ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota issues in demo environments
  }
}

export function resetAppState(): AppState {
  const fresh = createInitialState();
  saveAppState(fresh);
  return fresh;
}
