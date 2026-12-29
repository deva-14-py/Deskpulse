import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/config/app";
import { generateAIResponse } from "@/lib/gemini";
import type { AIRequestPayload } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
// Base64 overhead is ~4/3 of binary size, plus small headroom for metadata
const MAX_BASE64_LENGTH = Math.ceil(APP_CONFIG.maxReceiptBytes * 1.4);

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as AIRequestPayload;
    if (!payload || !payload.mode || !payload.brain) {
      return NextResponse.json(
        { error: "Invalid request payload. Expected mode and brain." },
        { status: 400 }
      );
    }

    if (payload.mode === "expense_scan" && payload.image) {
      if (!ALLOWED_IMAGE_MIME.has(payload.image.mimeType)) {
        return NextResponse.json(
          { error: "Unsupported receipt format. Please upload PNG, JPG, or WEBP." },
          { status: 400 }
        );
      }
      if (!payload.image.base64 || payload.image.base64.length > MAX_BASE64_LENGTH) {
        return NextResponse.json(
          { error: "Receipt image exceeds the 4 MB size limit." },
          { status: 413 }
        );
      }
    }

    if (payload.mode === "promo_image") {
      if (!payload.prompt || !payload.prompt.trim()) {
        return NextResponse.json(
          { error: "Please describe what you are promoting." },
          { status: 400 }
        );
      }
    }

    const result = await generateAIResponse(payload);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
