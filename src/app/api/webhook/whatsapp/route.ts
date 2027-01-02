import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { EMPTY_BRAIN } from "@/data/seed";
import { generateAIResponse, isGeminiConfigured } from "@/lib/gemini";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getInitials, todayISO } from "@/lib/utils";
import type { BusinessBrain, Enquiry, InboxAIResult, Message } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface MetaWebhookContact {
  wa_id?: string;
  user_id?: string;
  profile?: {
    name?: string;
  };
}

interface MetaWebhookMessage {
  id?: string;
  from?: string;
  from_user_id?: string;
  user_id?: string;
  timestamp?: string;
  type?: string;
  text?: {
    body?: string;
  };
  button?: {
    text?: string;
  };
  interactive?: {
    button_reply?: { title?: string };
    list_reply?: { title?: string };
  };
}

interface MetaWebhookStatus {
  id?: string;
  status?: "sent" | "delivered" | "read" | "failed" | string;
  timestamp?: string;
  recipient_id?: string;
  recipient_user_id?: string;
}

interface MetaWebhookValue {
  messaging_product?: string;
  metadata?: {
    display_phone_number?: string;
    phone_number_id?: string;
  };
  contacts?: MetaWebhookContact[];
  messages?: MetaWebhookMessage[];
  statuses?: MetaWebhookStatus[];
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: MetaWebhookValue;
    }>;
  }>;
}

interface BusinessRow {
  user_id: string;
  business_name: string | null;
  category: string | null;
  brain_json: Partial<BusinessBrain> | null;
  updated_at: string;
}

const VALID_MSG_STATUSES = new Set<NonNullable<Message["status"]>>([
  "sent",
  "delivered",
  "read",
  "failed",
]);

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyMetaSignature(rawBody: string, headerValue: string | null, appSecret: string): boolean {
  if (!headerValue || !headerValue.startsWith("sha256=")) return false;
  const receivedHex = headerValue.slice("sha256=".length).trim().toLowerCase();
  if (!receivedHex) return false;

  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex")
    .toLowerCase();

  const receivedBuf = Buffer.from(receivedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (receivedBuf.length !== expectedBuf.length || receivedBuf.length === 0) return false;
  return crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

function metaTimestampToISO(ts?: string): string {
  if (!ts) return new Date().toISOString();
  const num = Number(ts);
  if (Number.isFinite(num) && num > 0) {
    return new Date(num > 1e12 ? num : num * 1000).toISOString();
  }
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString();
}

function normalizeThreadId(senderId: string): string {
  const safe = senderId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `wa_${safe || "unknown"}`;
}

function extractMessageText(msg: MetaWebhookMessage): string | null {
  if (msg.type === "text" && msg.text?.body?.trim()) {
    return msg.text.body.trim();
  }
  if (msg.button?.text?.trim()) {
    return msg.button.text.trim();
  }
  const interactiveTitle =
    msg.interactive?.button_reply?.title?.trim() ||
    msg.interactive?.list_reply?.title?.trim();
  if (interactiveTitle) {
    return interactiveTitle;
  }
  return null;
}

function hydrateBrain(row: BusinessRow): BusinessBrain {
  const saved = row.brain_json ?? {};
  return {
    ...EMPTY_BRAIN,
    ...saved,
    businessName: saved.businessName || row.business_name || "My Business",
    category: saved.category || row.category || "",
    autopilot: {
      ...EMPTY_BRAIN.autopilot,
      ...(saved.autopilot ?? {}),
    },
    connections: {
      ...EMPTY_BRAIN.connections,
      ...(saved.connections ?? {}),
    },
  };
}

async function resolveBusinessForWebhook(
  supabase: SupabaseClient,
  metadata?: MetaWebhookValue["metadata"]
): Promise<{ userId: string; brain: BusinessBrain } | null> {
  const { data, error } = await supabase
    .from("businesses")
    .select("user_id, business_name, category, brain_json, updated_at")
    .order("updated_at", { ascending: false })
    .limit(25);

  if (error || !data || data.length === 0) {
    return null;
  }

  const rows = data as BusinessRow[];
  const targetPhoneId = metadata?.phone_number_id?.trim() || "";
  const targetDisplayDigits = (metadata?.display_phone_number || "").replace(/\D/g, "");

  const matched = rows.find((r) => {
    const waIdent = r.brain_json?.connections?.whatsapp?.identifier || "";
    const bizDigits = (r.brain_json?.phone || "").replace(/\D/g, "");
    const identDigits = waIdent.replace(/\D/g, "");
    if (targetPhoneId && waIdent.includes(targetPhoneId)) return true;
    if (
      targetDisplayDigits &&
      targetDisplayDigits.length >= 8 &&
      ((bizDigits && bizDigits.endsWith(targetDisplayDigits.slice(-8))) ||
        (identDigits && identDigits.endsWith(targetDisplayDigits.slice(-8))))
    ) {
      return true;
    }
    return false;
  });

  const chosen = matched ?? rows[0];
  return {
    userId: chosen.user_id,
    brain: hydrateBrain(chosen),
  };
}

async function findExistingThread(
  supabase: SupabaseClient,
  userId: string,
  threadId: string,
  senderId: string
): Promise<{ id: string; payload: Enquiry } | null> {
  const byId = await supabase
    .from("inbox_threads")
    .select("id, payload")
    .eq("user_id", userId)
    .eq("id", threadId)
    .maybeSingle();

  if (byId.data?.payload) {
    return {
      id: byId.data.id as string,
      payload: byId.data.payload as Enquiry,
    };
  }

  const byContact = await supabase
    .from("inbox_threads")
    .select("id, payload")
    .eq("user_id", userId)
    .eq("channel", "whatsapp")
    .eq("customer_contact", senderId)
    .order("last_activity_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (byContact.data?.payload) {
    return {
      id: byContact.data.id as string,
      payload: byContact.data.payload as Enquiry,
    };
  }

  return null;
}

async function persistThread(
  supabase: SupabaseClient,
  userId: string,
  thread: Enquiry
): Promise<void> {
  const { error } = await supabase.from("inbox_threads").upsert(
    {
      user_id: userId,
      id: thread.id,
      channel: thread.channel,
      customer_name: thread.customerName,
      customer_contact: thread.customerContact,
      status: thread.status,
      temperature: thread.temperature,
      unread: thread.unread,
      last_activity_at: thread.lastActivityAt,
      payload: thread,
    },
    { onConflict: "user_id,id" }
  );
  if (error) {
    console.warn("[WhatsApp Webhook] Failed to upsert inbox thread:", error.message);
  }
}

async function handleIncomingMessage(
  supabase: SupabaseClient,
  userId: string,
  brain: BusinessBrain,
  msg: MetaWebhookMessage,
  contacts: MetaWebhookContact[]
): Promise<void> {
  // Support both phone numbers (`from`) and Meta BSUIDs (`from_user_id` / `user_id`)
  const senderId =
    msg.from?.trim() || msg.from_user_id?.trim() || msg.user_id?.trim() || "";
  if (!senderId) return;

  const messageId = msg.id?.trim() || `wamid_local_${Date.now()}`;
  const text = extractMessageText(msg);
  if (!text) return;

  const contactMatch = contacts.find(
    (c) =>
      (c.wa_id && c.wa_id === senderId) ||
      (c.user_id && c.user_id === senderId)
  );
  const profileName = contactMatch?.profile?.name?.trim();
  const displayName =
    profileName ||
    (msg.from ? `WhatsApp ${senderId.slice(-4)}` : `WA User ${senderId.slice(-6)}`);

  const timestamp = metaTimestampToISO(msg.timestamp);
  const threadId = normalizeThreadId(senderId);

  const existing = await findExistingThread(supabase, userId, threadId, senderId);

  // Deduplicate by Meta `message.id` (`wamid...`) so retries never duplicate messages
  if (existing && existing.payload.messages.some((m) => m.id === messageId)) {
    return;
  }

  const customerMsg: Message = {
    id: messageId,
    sender: "customer",
    text,
    timestamp,
    status: "read",
  };

  let thread: Enquiry = existing
    ? {
        ...existing.payload,
        customerName:
          profileName && existing.payload.customerName.startsWith("WhatsApp ")
            ? profileName
            : existing.payload.customerName,
        messages: [...existing.payload.messages, customerMsg],
        unread: true,
        status: "new",
        lastActivityAt: timestamp,
        lastCustomerMessageAt: timestamp,
      }
    : {
        id: threadId,
        channel: "whatsapp",
        customerName: displayName,
        customerContact: senderId,
        avatarInitials: getInitials(displayName),
        messages: [customerMsg],
        status: "new",
        temperature: "warm",
        createdAt: timestamp,
        lastActivityAt: timestamp,
        lastCustomerMessageAt: timestamp,
        unread: true,
        ownerAlert: `New WhatsApp message from ${displayName}.`,
        aiDraftReply: "",
        aiConfidence: 0,
        extracted: {
          customerName: displayName,
          contact: senderId,
          service: "General Enquiry",
          preferredDate: todayISO(1),
          preferredTime: "Flexible",
          quantity: 1,
          estimatedValue: 0,
          intent: "Incoming WhatsApp Message",
          confidence: 0,
        },
        followUpSentCount: 0,
      };

  // Persist incoming message first so it is never lost even if AI drafting fails
  await persistThread(supabase, userId, thread);

  // Optionally generate a draft AI reply grounded in the user's Business Brain
  if (isGeminiConfigured()) {
    try {
      const aiRes = await generateAIResponse({
        mode: "inbox_reply",
        brain,
        channel: "whatsapp",
        customerName: thread.customerName,
        customerContact: thread.customerContact,
        conversationHistory: thread.messages.map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
        latestMessage: text,
      });

      const data = aiRes.data as InboxAIResult;
      if (data?.reply) {
        const draftTimestamp = new Date().toISOString();
        const nonDraftMessages = thread.messages.filter((m) => m.status !== "draft");
        const draftMsg: Message = {
          id: `draft_${messageId}`,
          sender: "ai",
          text: data.reply,
          timestamp: draftTimestamp,
          status: "draft",
          source: aiRes.source,
        };

        thread = {
          ...thread,
          messages: [...nonDraftMessages, draftMsg],
          status: "draft_ready",
          temperature: data.temperature || thread.temperature,
          ownerAlert: data.ownerAlert || thread.ownerAlert,
          aiDraftReply: data.reply,
          aiConfidence: data.confidence ?? 90,
          aiSource: aiRes.source,
          lastActivityAt: draftTimestamp,
          extracted: {
            ...thread.extracted,
            ...(data.extracted ?? {}),
          },
        };

        await persistThread(supabase, userId, thread);
      }
    } catch (err) {
      console.warn(
        "[WhatsApp Webhook] AI draft generation skipped:",
        err instanceof Error ? err.message : err
      );
    }
  }
}

async function handleStatusUpdate(
  supabase: SupabaseClient,
  userId: string,
  statusEvent: MetaWebhookStatus
): Promise<void> {
  const targetMessageId = statusEvent.id?.trim();
  const nextStatus = statusEvent.status?.trim().toLowerCase() as
    | NonNullable<Message["status"]>
    | undefined;

  if (!targetMessageId || !nextStatus || !VALID_MSG_STATUSES.has(nextStatus)) {
    return;
  }

  const recipientId =
    statusEvent.recipient_id?.trim() || statusEvent.recipient_user_id?.trim() || "";

  // First try targeted lookup by recipient thread
  let candidateRows: Array<{ id: string; payload: Enquiry }> = [];
  if (recipientId) {
    const found = await findExistingThread(
      supabase,
      userId,
      normalizeThreadId(recipientId),
      recipientId
    );
    if (found) candidateRows = [found];
  }

  // Fallback: check recent WhatsApp threads if recipient wasn't matched directly
  if (candidateRows.length === 0) {
    const recent = await supabase
      .from("inbox_threads")
      .select("id, payload")
      .eq("user_id", userId)
      .eq("channel", "whatsapp")
      .order("last_activity_at", { ascending: false })
      .limit(20);

    if (recent.data) {
      candidateRows = recent.data.map((r) => ({
        id: r.id as string,
        payload: r.payload as Enquiry,
      }));
    }
  }

  for (const row of candidateRows) {
    const hasMatch = row.payload.messages.some((m) => m.id === targetMessageId);
    if (!hasMatch) continue;

    const updatedThread: Enquiry = {
      ...row.payload,
      messages: row.payload.messages.map((m) =>
        m.id === targetMessageId ? { ...m, status: nextStatus } : m
      ),
    };
    await persistThread(supabase, userId, updatedThread);
    break;
  }
}

/**
 * GET /api/webhook/whatsapp
 * Meta Webhook Verification Challenge Handshake
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();

  if (
    mode === "subscribe" &&
    expectedToken &&
    token &&
    challenge !== null &&
    safeEqualStrings(token, expectedToken)
  ) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new Response("Forbidden", { status: 403 });
}

/**
 * POST /api/webhook/whatsapp
 * Receives incoming WhatsApp messages & delivery status updates from Meta Cloud API.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();

  // Validate HMAC-SHA256 signature when META_APP_SECRET is configured
  const appSecret = process.env.META_APP_SECRET?.trim();
  if (appSecret) {
    const sigHeader = req.headers.get("x-hub-signature-256");
    if (!verifyMetaSignature(rawBody, sigHeader, appSecret)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let body: MetaWebhookPayload;
  try {
    body = JSON.parse(rawBody) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ status: "ok", ignored: "invalid_json" }, { status: 200 });
  }

  if (body.object !== "whatsapp_business_account" || !Array.isArray(body.entry)) {
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    console.warn(
      "[WhatsApp Webhook] Supabase service-role client unavailable — skipping persistence."
    );
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  try {
    for (const entry of body.entry) {
      for (const change of entry.changes ?? []) {
        if (change.field && change.field !== "messages") continue;
        const value = change.value;
        if (!value) continue;

        const target = await resolveBusinessForWebhook(supabase, value.metadata);
        if (!target) {
          console.warn("[WhatsApp Webhook] No DeskPulse business found in Supabase.");
          continue;
        }

        const contacts = Array.isArray(value.contacts) ? value.contacts : [];

        if (Array.isArray(value.messages)) {
          for (const msg of value.messages) {
            await handleIncomingMessage(
              supabase,
              target.userId,
              target.brain,
              msg,
              contacts
            );
          }
        }

        if (Array.isArray(value.statuses)) {
          for (const st of value.statuses) {
            await handleStatusUpdate(supabase, target.userId, st);
          }
        }
      }
    }
  } catch (err) {
    console.error("[WhatsApp Webhook] Unexpected processing error:", err);
  }

  // Always return HTTP 200 quickly to prevent Meta retry storms
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
