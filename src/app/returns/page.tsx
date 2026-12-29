"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Shell from "@/components/Shell";
import Pager from "@/components/Pager";
import { ErrorText } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Return = {
  id: string;
  orderNumber: string;
  customer: string;
  phone?: string;
  seller: string;
  items: { title: string; quantity: number; price: number }[];
  reason: string;
  details?: string;
  status: "requested" | "approved" | "rejected" | "received" | "cancelled";
  decisionNote?: string;
  refundAmount?: number;
  createdAt: string;
};

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const STATUS = { requested: "Waiting for your decision", approved: "Approved: waiting for the items", rejected: "Rejected", received: "Received", cancelled: "Cancelled by customer" };
const primary = "min-h-11 cursor-pointer rounded-sm bg-accent px-4 text-sm font-semibold disabled:opacity-60";
const secondary = "min-h-11 cursor-pointer rounded-sm border border-[#C6C6CB] bg-white px-4 text-sm font-semibold disabled:opacity-60";

export default function ReturnsPage() {
  return (
    <Shell adminOnly>
      <Returns />
    </Shell>
  );
}

function Returns() {
  const { token } = useAuth();
  const [rows, setRows] = useState<Return[] | null>(null);
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api<{ returns: Return[]; pages: number }>(`/admin/returns?page=${page}${all ? "&status=all" : ""}`, { token })
        .then((r) => {
          setRows(r.returns);
          setPages(r.pages);
        })
        .catch((err) => setError(err instanceof Error ? err.message : "Could not load returns")),
    [token, page, all],
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[32px] font-bold tracking-[-0.02em]">Returns</h1>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => {
              setAll(e.target.checked);
              setPage(1);
            }}
          />
          Show finished returns
        </label>
      </div>

      <ErrorText message={error} />

      {rows === null ? (
        !error && <p className="text-sm text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-sm border border-line bg-white p-6 text-sm text-[#45474B]">No returns to deal with.</p>
      ) : (
        rows.map((r) => <Row key={r.id} item={r} token={token} onDone={load} />)
      )}

      <Pager page={page} pages={pages} onPage={setPage} />
    </div>
  );
}

function Row({ item: r, token, onDone }: { item: Return; token: string | null; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(path: "decision" | "receive", body: unknown) {
    setBusy(true);
    setError("");
    try {
      await api(`/admin/returns/${r.id}/${path}`, { method: "POST", token, body });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-sm border border-line bg-white p-6 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/orders/${r.orderNumber}`} className="font-display text-lg font-semibold underline">
          Order {r.orderNumber}
        </Link>
        <span className="rounded-sm bg-surface px-2 py-1 text-xs font-semibold">{STATUS[r.status]}</span>
      </div>
      <p className="text-[#45474B]">
        {r.customer}
        {r.phone ? ` · ${r.phone}` : ""} · sold by {r.seller} · {day(r.createdAt)}
      </p>
      <ul>
        {r.items.map((i, n) => (
          <li key={n}>
            {i.quantity} × {i.title} ({naira.format(i.price)} each)
          </li>
        ))}
      </ul>
      <p>
        <strong>{r.reason}.</strong> {r.details}
      </p>
      {r.decisionNote && <p className="text-[#45474B]">Your note: {r.decisionNote}</p>}
      {r.refundAmount !== undefined && <p>Refund recorded: {naira.format(r.refundAmount)}. Send it from the order page.</p>}

      {(r.status === "requested" || r.status === "approved") && (
        <label className="flex flex-col gap-1 font-semibold">
          {r.status === "requested" ? "Note to the customer (needed to reject; say how to send the items back if you approve)" : "Note (optional)"}
          <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="h-11 rounded-sm border border-[#C6C6CB] px-3 font-normal" />
        </label>
      )}
      {r.status === "requested" && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className={primary} disabled={busy} onClick={() => send("decision", { decision: "approve", note: note.trim() || undefined })}>
            Approve return
          </button>
          <button type="button" className={secondary} disabled={busy} onClick={() => send("decision", { decision: "reject", note: note.trim() || undefined })}>
            Reject
          </button>
        </div>
      )}
      {r.status === "approved" && (
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
            Put the items back in stock (only if they can be sold again)
          </label>
          <button
            type="button"
            className={primary}
            disabled={busy}
            onClick={() => window.confirm("Confirm the items are back? This records the refund and cannot be undone.") && send("receive", { restock, note: note.trim() || undefined })}
          >
            Items received
          </button>
        </div>
      )}
      <ErrorText message={error} />
    </section>
  );
}
