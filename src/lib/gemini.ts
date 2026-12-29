import type { Part } from "@google/genai";
import { GoogleGenAI } from "@google/genai";
import { APP_CONFIG } from "@/config/app";
import {
  buildGeminiPrompt,
  buildPromoCopyFallback,
  buildPromoImagePrompt,
  runFallbackAI,
} from "@/lib/fallback-ai";
import type { AIRequestPayload, PromoImageAIResult } from "@/types";

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here" && key.length > 10);
}

export function getActiveModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || APP_CONFIG.geminiModel;
}

export function getActiveImageModelName(): string {
  return process.env.GEMINI_IMAGE_MODEL?.trim() || APP_CONFIG.geminiImageModel;
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function generatePromoImageAction(
  payload: Extract<AIRequestPayload, { mode: "promo_image" }>
) {
  const textModel = getActiveModelName();
  const imageModel = getActiveImageModelName();
  const fallbackCopy = buildPromoCopyFallback(payload);

  if (!isGeminiConfigured()) {
    const data: PromoImageAIResult = {
      ...fallbackCopy,
      imageDataUrl: null,
      mimeType: "image/png",
      imageModel,
      fallbackReason: "GEMINI_API_KEY not configured — using HTML5 Canvas poster fallback.",
    };
    return {
      source: "demo" as const,
      model: imageModel,
      data,
      note: "GEMINI_API_KEY not set in .env.local — rendered with HTML5 Canvas fallback.",
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // 1) Generate short English WhatsApp-style note + poster headline/badge via text model
  let copy: PromoImageAIResult = {
    ...fallbackCopy,
    imageDataUrl: null,
    mimeType: "image/png",
    imageModel,
  };

  try {
    const copyRes = await ai.models.generateContent({
      model: textModel,
      contents: [
        {
          role: "user",
          parts: [{ text: buildGeminiPrompt(payload) }],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });
    if (copyRes.text) {
      const parsed = JSON.parse(stripJsonFences(copyRes.text)) as Partial<PromoImageAIResult>;
      copy = {
        ...copy,
        headline: parsed.headline?.trim() || copy.headline,
        subline: parsed.subline?.trim() || copy.subline,
        badge: parsed.badge?.trim() || copy.badge,
        whatsappNote: parsed.whatsappNote?.trim() || copy.whatsappNote,
        ctaLabel: parsed.ctaLabel?.trim() || copy.ctaLabel,
      };
    }
  } catch (err) {
    console.warn("[DeskPulse Promo Copy] Using local copy fallback:", err);
  }

  // 2) Generate task-matched promotional image via configured image model
  const imagePrompt = buildPromoImagePrompt(payload, copy);

  try {
    let base64: string | undefined;
    let mimeType = "image/png";

    if (imageModel.toLowerCase().startsWith("imagen-")) {
      const imgRes = await ai.models.generateImages({
        model: imageModel,
        prompt: imagePrompt,
        config: {
          numberOfImages: 1,
          aspectRatio: payload.aspectRatio,
          outputMimeType: "image/png",
        },
      });
      const first = imgRes.generatedImages?.[0]?.image;
      base64 = first?.imageBytes;
      mimeType = first?.mimeType || "image/png";
    } else {
      const imgRes = await ai.models.generateContent({
        model: imageModel,
        contents: [
          {
            role: "user",
            parts: [{ text: imagePrompt }],
          },
        ],
        config: {
          responseModalities: ["IMAGE", "TEXT"],
          imageConfig: {
            aspectRatio: payload.aspectRatio,
          },
        },
      });
      const candidates = imgRes.candidates ?? [];
      for (const cand of candidates) {
        const parts = cand.content?.parts ?? [];
        for (const p of parts) {
          if (p.inlineData?.data && p.inlineData?.mimeType?.startsWith("image/")) {
            base64 = p.inlineData.data;
            mimeType = p.inlineData.mimeType;
            break;
          }
        }
        if (base64) break;
      }
    }

    if (!base64) {
      throw new Error("Image model returned no image bytes.");
    }

    return {
      source: "gemini" as const,
      model: imageModel,
      data: {
        ...copy,
        imageDataUrl: `data:${mimeType};base64,${base64}`,
        mimeType,
        imageModel,
      } satisfies PromoImageAIResult,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Image generation failed";
    console.warn("[DeskPulse Promo Image] Falling back to HTML5 Canvas poster:", message);
    return {
      source: "demo" as const,
      model: imageModel,
      data: {
        ...copy,
        imageDataUrl: null,
        mimeType: "image/png",
        imageModel,
        fallbackReason: message,
      } satisfies PromoImageAIResult,
      note: `Live image model fell back to HTML5 Canvas (${message}).`,
    };
  }
}

export async function generateAIResponse(payload: AIRequestPayload) {
  if (payload.mode === "promo_image") {
    return generatePromoImageAction(payload);
  }

  const model = getActiveModelName();

  if (!isGeminiConfigured()) {
    return {
      source: "demo" as const,
      model,
      data: runFallbackAI(payload),
      note: "GEMINI_API_KEY not set in .env.local — running local Knowledge Base simulator.",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = buildGeminiPrompt(payload);

    const parts: Part[] = [{ text: prompt }];

    // Optional inline image payload for receipt/bill scanning
    if (payload.mode === "expense_scan" && payload.image?.base64 && payload.image?.mimeType) {
      parts.push({
        inlineData: {
          data: payload.image.base64,
          mimeType: payload.image.mimeType,
        },
      });
    }

    // Explicitly keep last turn role as "user" and omit penalty/temperature/topK/topP
    // overrides for clean compatibility with gemini-3.5-flash-lite.
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response returned by Gemini.");
    }

    const parsed = JSON.parse(stripJsonFences(text));
    return {
      source: "gemini" as const,
      model,
      data: parsed,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gemini request failed";
    console.warn("[DeskPulse AI] Falling back to local simulator:", message);
    return {
      source: "demo" as const,
      model,
      data: runFallbackAI(payload),
      note: `Live Gemini call fell back to simulator (${message}).`,
    };
  }
}
