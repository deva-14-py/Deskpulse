import { NextResponse } from "next/server";
import {
  getActiveImageModelName,
  getActiveModelName,
  isGeminiConfigured,
} from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    configured: isGeminiConfigured(),
    model: getActiveModelName(),
    imageModel: getActiveImageModelName(),
    mode: isGeminiConfigured() ? "live" : "demo",
  });
}
