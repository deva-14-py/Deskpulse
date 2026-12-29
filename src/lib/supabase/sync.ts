import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AppState,
  BusinessBrain,
  Enquiry,
  ExpenseRecord,
  InvoiceDoc,
  PipelineLead,
  StudioHistoryItem,
} from "@/types";
import { createInitialState } from "@/data/seed";

function computeInvoiceTotal(inv: InvoiceDoc): number {
  const sub = inv.items.reduce((sum, it) => sum + (it.quantity || 0) * (it.unitPrice || 0), 0);
  const taxable = Math.max(0, sub - (inv.discount || 0));
  return Math.round(taxable * (1 + (inv.taxRate || 0) / 100) * 100) / 100;
}

export interface HydratedCloudWorkspace {
  brain: BusinessBrain;
  enquiries: Enquiry[];
  pipelineLeads: PipelineLead[];
  invoices: InvoiceDoc[];
  expenses: ExpenseRecord[];
  studioHistory: StudioHistoryItem[];
}

/**
 * Loads the authenticated user's workspace from Supabase.
 * Returns null when the account is brand new (no `businesses` row yet).
 */
export async function fetchWorkspaceFromSupabase(
  supabase: SupabaseClient,
  userId: string
): Promise<HydratedCloudWorkspace | null> {
  const [bizRes, inboxRes, leadRes, expRes, invRes, studioRes] = await Promise.all([
    supabase.from("businesses").select("brain_json").eq("user_id", userId).maybeSingle(),
    supabase
      .from("inbox_threads")
      .select("payload")
      .eq("user_id", userId)
      .order("last_activity_at", { ascending: false }),
    supabase
      .from("pipeline_leads")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("expenses")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false }),
    supabase
      .from("invoices")
      .select("payload")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("studio_items")
      .select("payload")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (bizRes.error) throw bizRes.error;
  if (!bizRes.data) return null;

  const fallback = createInitialState();
  const savedBrain = (bizRes.data.brain_json ?? {}) as Partial<BusinessBrain>;

  const brain: BusinessBrain = {
    ...fallback.brain,
    ...savedBrain,
    autopilot: {
      ...fallback.brain.autopilot,
      ...(savedBrain.autopilot ?? {}),
    },
    connections: {
      ...fallback.brain.connections,
      ...(savedBrain.connections ?? {}),
    },
  };

  const enquiries: Enquiry[] = (inboxRes.data ?? []).map((r) => r.payload as Enquiry);

  const pipelineLeads: PipelineLead[] = (leadRes.data ?? []).map((r) => ({
    id: r.id as string,
    name: r.name as string,
    contact: (r.contact as string) ?? "",
    service: (r.service as string) ?? "",
    value: Number(r.value) || 0,
    quantity: Number(r.quantity) || 1,
    stage: r.stage as PipelineLead["stage"],
    channel: (r.channel as PipelineLead["channel"]) ?? "whatsapp",
    temperature: (r.temperature as PipelineLead["temperature"]) ?? "warm",
    enquiryId: (r.enquiry_id as string) || undefined,
    invoiceId: (r.invoice_id as string) || undefined,
    notes: (r.notes as string) || undefined,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }));

  const expenses: ExpenseRecord[] = (expRes.data ?? []).map((r) => ({
    id: r.id as string,
    vendor: r.vendor as string,
    date: r.date as string,
    category: r.category as ExpenseRecord["category"],
    taxAmount: Number(r.tax_amount) || 0,
    totalAmount: Number(r.total_amount) || 0,
    summary: (r.summary as string) ?? "",
    thumbnailUrl: (r.thumbnail_url as string) || undefined,
    source: (r.source as ExpenseRecord["source"]) ?? "manual",
    createdAt: r.created_at as string,
  }));

  const invoices: InvoiceDoc[] = (invRes.data ?? []).map((r) => r.payload as InvoiceDoc);
  const studioHistory: StudioHistoryItem[] = (studioRes.data ?? []).map(
    (r) => r.payload as StudioHistoryItem
  );

  return {
    brain,
    enquiries,
    pipelineLeads,
    invoices,
    expenses,
    studioHistory,
  };
}

/**
 * Syncs the entire current local workspace snapshot to Supabase (used for
 * one-click "Sync local data to account" and initial account seeding).
 */
export async function syncWorkspaceToSupabase(
  supabase: SupabaseClient,
  userId: string,
  state: AppState
): Promise<void> {
  await Promise.all([
    syncBrainToSupabase(supabase, userId, state.brain),
    syncEnquiriesToSupabase(supabase, userId, state.enquiries),
    syncLeadsToSupabase(supabase, userId, state.pipelineLeads),
    syncExpensesToSupabase(supabase, userId, state.expenses),
    syncInvoicesToSupabase(supabase, userId, state.invoices),
    syncStudioToSupabase(supabase, userId, state.studioHistory),
  ]);
}

export async function syncBrainToSupabase(
  supabase: SupabaseClient,
  userId: string,
  brain: BusinessBrain
) {
  const { error } = await supabase.from("businesses").upsert(
    {
      user_id: userId,
      business_name: brain.businessName,
      category: brain.category,
      brain_json: brain,
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

async function pruneDeletedRows(
  supabase: SupabaseClient,
  table: string,
  userId: string,
  keepIds: string[]
) {
  const { data, error } = await supabase.from(table).select("id").eq("user_id", userId);
  if (error || !data) return;
  const keepSet = new Set(keepIds);
  const stale = data.map((r) => r.id as string).filter((id) => !keepSet.has(id));
  if (stale.length > 0) {
    await supabase.from(table).delete().eq("user_id", userId).in("id", stale);
  }
}

export async function syncEnquiriesToSupabase(
  supabase: SupabaseClient,
  userId: string,
  enquiries: Enquiry[]
) {
  if (enquiries.length > 0) {
    const rows = enquiries.map((e) => ({
      user_id: userId,
      id: e.id,
      channel: e.channel,
      customer_name: e.customerName,
      customer_contact: e.customerContact,
      status: e.status,
      temperature: e.temperature,
      unread: e.unread,
      last_activity_at: e.lastActivityAt,
      payload: e,
    }));
    const { error } = await supabase
      .from("inbox_threads")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
  }
  await pruneDeletedRows(
    supabase,
    "inbox_threads",
    userId,
    enquiries.map((e) => e.id)
  );
}

export async function syncLeadsToSupabase(
  supabase: SupabaseClient,
  userId: string,
  leads: PipelineLead[]
) {
  if (leads.length > 0) {
    const rows = leads.map((l) => ({
      user_id: userId,
      id: l.id,
      name: l.name,
      contact: l.contact,
      service: l.service,
      value: l.value,
      quantity: l.quantity,
      stage: l.stage,
      channel: l.channel,
      temperature: l.temperature,
      enquiry_id: l.enquiryId ?? null,
      invoice_id: l.invoiceId ?? null,
      notes: l.notes ?? null,
      created_at: l.createdAt,
      updated_at: l.updatedAt,
    }));
    const { error } = await supabase
      .from("pipeline_leads")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
  }
  await pruneDeletedRows(
    supabase,
    "pipeline_leads",
    userId,
    leads.map((l) => l.id)
  );
}

export async function syncExpensesToSupabase(
  supabase: SupabaseClient,
  userId: string,
  expenses: ExpenseRecord[]
) {
  if (expenses.length > 0) {
    const rows = expenses.map((ex) => ({
      user_id: userId,
      id: ex.id,
      vendor: ex.vendor,
      date: ex.date,
      category: ex.category,
      tax_amount: ex.taxAmount,
      total_amount: ex.totalAmount,
      summary: ex.summary,
      // Keep inline SVG thumbnails; skip huge user-uploaded data URLs if needed
      thumbnail_url:
        ex.thumbnailUrl && ex.thumbnailUrl.length < 250000 ? ex.thumbnailUrl : null,
      source: ex.source,
      created_at: ex.createdAt,
    }));
    const { error } = await supabase
      .from("expenses")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
  }
  await pruneDeletedRows(
    supabase,
    "expenses",
    userId,
    expenses.map((ex) => ex.id)
  );
}

export async function syncInvoicesToSupabase(
  supabase: SupabaseClient,
  userId: string,
  invoices: InvoiceDoc[]
) {
  if (invoices.length > 0) {
    const rows = invoices.map((inv) => ({
      user_id: userId,
      id: inv.id,
      doc_type: inv.docType,
      invoice_number: inv.invoiceNumber,
      issue_date: inv.issueDate,
      due_date: inv.dueDate,
      enquiry_id: inv.enquiryId ?? null,
      lead_id: inv.leadId ?? null,
      customer_name: inv.customerName,
      customer_contact: inv.customerContact,
      status: inv.status,
      total_amount: computeInvoiceTotal(inv),
      payload: inv,
      created_at: inv.createdAt,
    }));
    const { error } = await supabase
      .from("invoices")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
  }
  await pruneDeletedRows(
    supabase,
    "invoices",
    userId,
    invoices.map((inv) => inv.id)
  );
}

export async function syncStudioToSupabase(
  supabase: SupabaseClient,
  userId: string,
  items: StudioHistoryItem[]
) {
  if (items.length > 0) {
    const rows = items.map((item) => ({
      user_id: userId,
      id: item.id,
      kind: item.kind,
      platform: item.platform,
      input_summary: item.inputSummary,
      output: item.output,
      source: item.source,
      payload: {
        ...item,
        // Cap oversized base64 images from blowing up row payloads
        imageDataUrl:
          item.imageDataUrl && item.imageDataUrl.length < 400000
            ? item.imageDataUrl
            : undefined,
      },
      created_at: item.createdAt,
    }));
    const { error } = await supabase
      .from("studio_items")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw error;
  }
  await pruneDeletedRows(
    supabase,
    "studio_items",
    userId,
    items.map((item) => item.id)
  );
}
