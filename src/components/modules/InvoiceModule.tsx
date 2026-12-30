"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Printer,
  Plus,
  Trash2,
  Copy,
  Save,
  FileText,
  Sparkles,
  CheckCircle2,
  History,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { cn, createId, formatCurrency, generateInvoiceNumber, todayISO } from "@/lib/utils";
import type { InvoiceDoc, InvoiceLineItem } from "@/types";

const ACCENTS = ["#6366f1", "#10b981", "#0f172a", "#e11d48", "#d97706"];

function makeBlankDoc(
  count: number,
  taxRate: number,
  notes: string,
  docType: "quote" | "invoice" = "quote"
): InvoiceDoc {
  return {
    id: createId("inv"),
    docType,
    invoiceNumber: generateInvoiceNumber(count, docType),
    issueDate: todayISO(0),
    dueDate: todayISO(7),
    customerName: "",
    customerContact: "",
    customerAddress: "",
    items: [{ id: createId("li"), description: "", quantity: 1, unitPrice: 0 }],
    discount: 0,
    taxRate,
    notes,
    accentColor: "#6366f1",
    status: "draft",
    createdAt: new Date().toISOString(),
  };
}

export function InvoiceModule() {
  const {
    state,
    invoicePrefillEnquiryId,
    setInvoicePrefillEnquiryId,
    invoicePrefillDraft,
    setInvoicePrefillDraft,
    saveInvoice,
    deleteInvoice,
    pushToast,
  } = useApp();

  const [doc, setDoc] = useState<InvoiceDoc>(() =>
    state.invoices[0]
      ? structuredClone(state.invoices[0])
      : makeBlankDoc(0, state.brain.taxRate, state.brain.bookingPolicy)
  );
  const [showSaved, setShowSaved] = useState(false);

  const loadFromEnquiry = (enquiryId: string) => {
    const enq = state.enquiries.find((e) => e.id === enquiryId);
    if (!enq) return;

    const unitPrice =
      enq.extracted.quantity > 0
        ? Math.round(enq.extracted.estimatedValue / enq.extracted.quantity)
        : enq.extracted.estimatedValue;

    setDoc({
      id: createId("inv"),
      docType: "quote",
      invoiceNumber: generateInvoiceNumber(state.invoices.length, "quote"),
      issueDate: todayISO(0),
      dueDate: todayISO(7),
      enquiryId: enq.id,
      customerName: enq.customerName,
      customerContact: enq.customerContact,
      customerAddress: "",
      items: [
        {
          id: createId("li"),
          description: enq.extracted.service,
          quantity: Math.max(1, enq.extracted.quantity),
          unitPrice: unitPrice || state.brain.services[0]?.price || 1500,
        },
      ],
      discount: 0,
      taxRate: state.brain.taxRate,
      notes: enq.extracted.notes
        ? `${enq.extracted.notes} ${state.brain.bookingPolicy}`
        : state.brain.bookingPolicy,
      accentColor: "#6366f1",
      status: "draft",
      createdAt: new Date().toISOString(),
    });
    pushToast({
      title: `Imported from ${enq.customerName}`,
      description: "Ready to edit, copy, or print as PDF.",
      tone: "success",
    });
  };

  useEffect(() => {
    if (invoicePrefillEnquiryId) {
      loadFromEnquiry(invoicePrefillEnquiryId);
      setInvoicePrefillEnquiryId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoicePrefillEnquiryId]);

  useEffect(() => {
    if (!invoicePrefillDraft) return;
    const d = invoicePrefillDraft;
    const docType = d.docType ?? "quote";
    setDoc({
      id: createId("inv"),
      docType,
      invoiceNumber: generateInvoiceNumber(state.invoices.length, docType),
      issueDate: todayISO(0),
      dueDate: todayISO(7),
      enquiryId: d.enquiryId,
      leadId: d.leadId,
      customerName: d.customerName,
      customerContact: d.customerContact ?? "",
      customerAddress: "",
      items: [
        {
          id: createId("li"),
          description: d.service,
          quantity: Math.max(1, d.quantity || 1),
          unitPrice: Math.max(0, d.unitPrice || 0),
        },
      ],
      discount: 0,
      taxRate: state.brain.taxRate,
      notes: d.notes ? `${d.notes} ${state.brain.bookingPolicy}` : state.brain.bookingPolicy,
      accentColor: "#6366f1",
      status: "draft",
      createdAt: new Date().toISOString(),
    });
    setInvoicePrefillDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoicePrefillDraft]);

  const totals = useMemo(() => {
    const subtotal = doc.items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0
    );
    const discount = Math.min(subtotal, Math.max(0, Number(doc.discount) || 0));
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * ((Number(doc.taxRate) || 0) / 100) * 100) / 100;
    const grandTotal = taxable + tax;
    return { subtotal, discount, taxable, tax, grandTotal };
  }, [doc]);

  const updateItem = (id: string, patch: Partial<InvoiceLineItem>) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addCatalogItem = (serviceId: string) => {
    const svc = state.brain.services.find((s) => s.id === serviceId);
    if (!svc) return;
    setDoc((prev) => ({
      ...prev,
      items: [
        ...prev.items.filter((i) => i.description.trim() || i.unitPrice > 0),
        { id: createId("li"), description: `${svc.name} (${svc.unit})`, quantity: 1, unitPrice: svc.price },
      ],
    }));
  };

  const handleSave = () => {
    const nextDoc: InvoiceDoc = {
      ...doc,
      status: doc.status === "draft" ? "sent" : doc.status,
      createdAt: new Date().toISOString(),
    };
    setDoc(nextDoc);
    saveInvoice(nextDoc);
    pushToast({
      title: `${doc.docType === "quote" ? "Quote" : "Invoice"} saved`,
      description: `${doc.invoiceNumber} (${nextDoc.status}) synced locally.`,
      tone: "success",
    });
  };

  const handlePrint = () => {
    saveInvoice({ ...doc, createdAt: new Date().toISOString() });
    window.print();
  };

  const handleCopyWhatsApp = async () => {
    const cur = state.brain.currency;
    const lines = doc.items
      .filter((i) => i.description.trim())
      .map(
        (i) =>
          `• ${i.description} × ${i.quantity} = ${formatCurrency(i.quantity * i.unitPrice, cur)}`
      )
      .join("\n");

    const summary = [
      `*${state.brain.businessName} — ${doc.docType === "quote" ? "QUOTE" : "INVOICE"} (${doc.invoiceNumber})*`,
      doc.customerName ? `For: ${doc.customerName}` : "",
      "",
      lines,
      "",
      doc.discount > 0 ? `Discount: -${formatCurrency(totals.discount, cur)}` : "",
      doc.taxRate > 0 ? `${state.brain.taxLabel} (${doc.taxRate}%): ${formatCurrency(totals.tax, cur)}` : "",
      `*Total: ${formatCurrency(totals.grandTotal, cur)}*`,
      "",
      state.brain.paymentInstructions,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      pushToast({ title: "Copied formatted summary for WhatsApp", tone: "success" });
    } catch {
      pushToast({ title: "Copy failed", tone: "error" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Quick Quote / Invoice Maker
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Convert any enquiry into a clean, print-ready PDF quote or tax invoice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSaved((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <History className="h-3.5 w-3.5" />
            Saved ({state.invoices.length})
          </button>
          <button
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <Copy className="h-3.5 w-3.5" />
            WhatsApp Copy
          </button>
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Saved Docs Strip */}
      {showSaved && (
        <div className="no-print bento-card p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Saved Quotes & Invoices
            </p>
            <button
              onClick={() =>
                setDoc(makeBlankDoc(state.invoices.length, state.brain.taxRate, state.brain.bookingPolicy))
              }
              className="text-[11px] font-medium text-indigo-500 hover:underline"
            >
              + New Blank
            </button>
          </div>
          {state.invoices.length === 0 ? (
            <p className="text-xs text-zinc-500">No saved drafts yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {state.invoices.map((inv) => (
                <div
                  key={inv.id}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs",
                    inv.id === doc.id
                      ? "border-indigo-500/40 bg-indigo-500/10"
                      : "border-zinc-200 bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  )}
                >
                  <button
                    onClick={() => setDoc(structuredClone(inv))}
                    className="text-left"
                  >
                    <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                      {inv.invoiceNumber}
                    </span>
                    <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                      {inv.customerName || "Unnamed"}
                    </span>
                  </button>
                  <button
                    onClick={() => deleteInvoice(inv.id)}
                    className="text-zinc-400 hover:text-rose-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Two-Column Builder + Live Print Preview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Editor Panel */}
        <div className="no-print space-y-4 xl:col-span-5">
          {/* Import from Enquiry */}
          <div className="bento-card p-4">
            <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Auto-Fill from Inbox Enquiry
            </label>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) loadFromEnquiry(e.target.value);
                e.target.value = "";
              }}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-[#0d0d11] dark:text-zinc-100"
            >
              <option value="">Choose an enquiry to convert...</option>
              {state.enquiries.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.customerName} — {e.extracted.service} (
                  {formatCurrency(e.extracted.estimatedValue, state.brain.currency)})
                </option>
              ))}
            </select>
          </div>

          {/* Meta & Client Details */}
          <div className="bento-card space-y-3.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-white/10 dark:bg-white/[0.04]">
                {(["quote", "invoice"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() =>
                      setDoc((prev) => ({
                        ...prev,
                        docType: t,
                        invoiceNumber: prev.invoiceNumber.replace(
                          /^(QT|INV)/,
                          t === "quote" ? "QT" : "INV"
                        ),
                      }))
                    }
                    className={cn(
                      "rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors",
                      doc.docType === t
                        ? "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.14] dark:text-white"
                        : "text-zinc-500"
                    )}
                  >
                    {t === "invoice" ? "Tax Invoice" : "Quote"}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-white/10 dark:bg-white/[0.04]">
                {(["draft", "sent", "paid"] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      const updated = { ...doc, status: st };
                      setDoc(updated);
                      saveInvoice(updated);
                      pushToast({
                        title: `Marked ${doc.invoiceNumber} as ${st}`,
                        description:
                          st === "paid"
                            ? "Added to Revenue & Expenses summary."
                            : st === "sent"
                            ? "Synced linked lead to Quoted."
                            : undefined,
                        tone: st === "paid" ? "success" : "default",
                      });
                    }}
                    className={cn(
                      "rounded-md px-2 py-1 text-[10.5px] font-medium capitalize transition-colors",
                      doc.status === st
                        ? st === "paid"
                          ? "bg-emerald-500 text-white shadow-sm"
                          : "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.14] dark:text-white"
                        : "text-zinc-500"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {ACCENTS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setDoc((prev) => ({ ...prev, accentColor: c }))}
                    className={cn(
                      "h-5 w-5 rounded-full border-2 transition-transform hover:scale-110",
                      doc.accentColor === c
                        ? "border-zinc-900 dark:border-white"
                        : "border-transparent"
                    )}
                    style={{ backgroundColor: c }}
                    aria-label={`Accent ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Doc #
                </label>
                <input
                  value={doc.invoiceNumber}
                  onChange={(e) => setDoc((prev) => ({ ...prev, invoiceNumber: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={doc.issueDate}
                  onChange={(e) => setDoc((prev) => ({ ...prev, issueDate: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Valid / Due
                </label>
                <input
                  type="date"
                  value={doc.dueDate}
                  onChange={(e) => setDoc((prev) => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Bill To
                </label>
                <input
                  value={doc.customerName}
                  onChange={(e) => setDoc((prev) => ({ ...prev, customerName: e.target.value }))}
                  placeholder="Client / Company name"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Phone / Email
                </label>
                <input
                  value={doc.customerContact}
                  onChange={(e) => setDoc((prev) => ({ ...prev, customerContact: e.target.value }))}
                  placeholder="+91... or email"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                Client Address (optional)
              </label>
              <input
                value={doc.customerAddress}
                onChange={(e) => setDoc((prev) => ({ ...prev, customerAddress: e.target.value }))}
                placeholder="Locality / City"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="bento-card space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
                Line Items
              </h3>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) addCatalogItem(e.target.value);
                  e.target.value = "";
                }}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] dark:border-white/10 dark:bg-[#0d0d11]"
              >
                <option value="">+ From Price Catalog</option>
                {state.brain.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatCurrency(s.price, state.brain.currency)})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {doc.items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 items-center gap-2">
                  <input
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Service / item description"
                    className="col-span-6 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
                    className="col-span-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-center font-mono text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
                    className="col-span-3 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-right font-mono text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
                  />
                  <button
                    onClick={() =>
                      setDoc((prev) => ({
                        ...prev,
                        items:
                          prev.items.length > 1
                            ? prev.items.filter((x) => x.id !== item.id)
                            : prev.items,
                      }))
                    }
                    className="col-span-1 flex justify-center text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() =>
                setDoc((prev) => ({
                  ...prev,
                  items: [
                    ...prev.items,
                    { id: createId("li"), description: "", quantity: 1, unitPrice: 0 },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Add blank line item
            </button>

            <div className="grid grid-cols-2 gap-3 border-t border-zinc-200/70 pt-3 dark:border-white/[0.07]">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  Discount ({state.brain.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={doc.discount}
                  onChange={(e) => setDoc((prev) => ({ ...prev, discount: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                  {state.brain.taxLabel} (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={doc.taxRate}
                  onChange={(e) => setDoc((prev) => ({ ...prev, taxRate: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase text-zinc-500">
                Notes / Terms
              </label>
              <textarea
                rows={2}
                value={doc.notes}
                onChange={(e) => setDoc((prev) => ({ ...prev, notes: e.target.value }))}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs focus:border-indigo-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
          </div>
        </div>

        {/* Live Print-Ready Paper Preview */}
        <div className="xl:col-span-7">
          <div className="invoice-print-sheet mx-auto overflow-hidden rounded-2xl border border-zinc-200/80 bg-white text-zinc-900 shadow-2xl">
            <div className="h-2 w-full" style={{ backgroundColor: doc.accentColor }} />
            <div className="p-7 sm:p-10">
              {/* Top Brand Row */}
              <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-7 sm:flex-row">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: doc.accentColor }}
                    >
                      <FileText className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                        {state.brain.businessName || "Your Business Name"}
                      </h2>
                      <p className="text-xs text-zinc-500">
                        {state.brain.category || "Add details in Business Brain"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-0.5 text-xs text-zinc-500">
                    <p>{state.brain.address}</p>
                    <p>
                      {state.brain.phone} · {state.brain.email}
                    </p>
                    {state.brain.website && <p>{state.brain.website}</p>}
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white"
                    style={{ backgroundColor: doc.accentColor }}
                  >
                    {doc.docType === "quote" ? "Estimate / Quote" : "Tax Invoice"}
                  </span>
                  <p className="mt-3 font-mono text-xl font-bold text-zinc-900">
                    {doc.invoiceNumber}
                  </p>
                  <div className="mt-2 space-y-0.5 font-mono text-[11px] text-zinc-500">
                    <p>Issued: {doc.issueDate}</p>
                    <p>
                      {doc.docType === "quote" ? "Valid Until" : "Due Date"}: {doc.dueDate}
                    </p>
                  </div>
                </div>
              </div>

              {/* Client Block */}
              <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    Prepared For
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-900">
                    {doc.customerName || "Client Name"}
                  </p>
                  {doc.customerContact && (
                    <p className="text-xs text-zinc-500">{doc.customerContact}</p>
                  )}
                  {doc.customerAddress && (
                    <p className="text-xs text-zinc-500">{doc.customerAddress}</p>
                  )}
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Print-Ready · Clean A4 Format
                </div>
              </div>

              {/* Line Items Table */}
              <div className="mt-7 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-y border-zinc-200 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="py-3 pr-4">Description</th>
                      <th className="w-16 py-3 text-center">Qty</th>
                      <th className="w-28 py-3 text-right">Rate</th>
                      <th className="w-28 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {doc.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3.5 pr-4 font-medium text-zinc-800">
                          {item.description || "Service line item"}
                        </td>
                        <td className="py-3.5 text-center font-mono text-zinc-600">
                          {item.quantity}
                        </td>
                        <td className="py-3.5 text-right font-mono text-zinc-600">
                          {formatCurrency(item.unitPrice, state.brain.currency)}
                        </td>
                        <td className="py-3.5 text-right font-mono font-semibold text-zinc-900">
                          {formatCurrency(item.quantity * item.unitPrice, state.brain.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Block */}
              <div className="mt-6 flex justify-end">
                <div className="w-full max-w-xs space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-500">
                    <span>Subtotal</span>
                    <span className="font-mono text-zinc-800">
                      {formatCurrency(totals.subtotal, state.brain.currency)}
                    </span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount</span>
                      <span className="font-mono">
                        -{formatCurrency(totals.discount, state.brain.currency)}
                      </span>
                    </div>
                  )}
                  {doc.taxRate > 0 && (
                    <div className="flex justify-between text-zinc-500">
                      <span>
                        {state.brain.taxLabel} ({doc.taxRate}%)
                      </span>
                      <span className="font-mono text-zinc-800">
                        {formatCurrency(totals.tax, state.brain.currency)}
                      </span>
                    </div>
                  )}
                  <div
                    className="flex items-center justify-between rounded-xl px-3.5 py-3 text-white"
                    style={{ backgroundColor: doc.accentColor }}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      Grand Total
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatCurrency(totals.grandTotal, state.brain.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment & Notes Footer */}
              <div className="mt-8 grid grid-cols-1 gap-5 border-t border-zinc-200 pt-6 text-[11px] text-zinc-500 sm:grid-cols-2">
                <div>
                  <p className="mb-1 font-semibold uppercase tracking-wider text-zinc-700">
                    Payment Instructions
                  </p>
                  <p className="leading-relaxed">{state.brain.paymentInstructions}</p>
                </div>
                <div>
                  <p className="mb-1 font-semibold uppercase tracking-wider text-zinc-700">
                    Terms & Notes
                  </p>
                  <p className="leading-relaxed">{doc.notes || state.brain.bookingPolicy}</p>
                </div>
              </div>

              <p className="mt-8 text-center text-[10px] text-zinc-400">
                Thank you for choosing {state.brain.businessName} · Generated with crisp precision
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
