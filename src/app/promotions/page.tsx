"use client";

import { useCallback, useEffect, useState } from "react";
import Shell from "@/components/Shell";
import { ErrorText, Field, PrimaryButton, SelectField } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Promotion = {
  id: string;
  product: { id: string; title: string; image: string | null } | null;
  seller: string;
  days: number;
  startsAt: string;
  endsAt: string;
  price: number;
  refunded: number;
  source: "wallet" | "admin";
  note?: string;
  status: "running" | "ended" | "cancelled";
  unitsSold: number;
};

type Data = {
  enabled: boolean;
  pricePerDay: number;
  products: { id: string; title: string }[];
  promotions: Promotion[];
  durations?: number[]; // vendor
  balance?: number; // vendor
  earned?: number; // admin
};

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const date = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const panel = "rounded-sm border border-line bg-white p-6";
const PILL = { running: "bg-[#ECFDF3] text-[#166534]", ended: "bg-surface text-muted", cancelled: "bg-[#FEF3F2] text-[#B42318]" };

export default function PromotionsPage() {
  return (
    <Shell>
      <Promotions />
    </Shell>
  );
}

// Vendors buy promotion from their wallet. The admin sees them all, can end one, and can start one.
function Promotions() {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "admin";
  const base = isAdmin ? "/admin/promotions" : "/vendor/promotions";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(7);

  const load = useCallback(
    () =>
      api<Data>(base, { token })
        .then(setData)
        .catch((err) => setError(err instanceof Error ? err.message : "Could not load promotions")),
    [base, token],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError("");
    setDone("");
    try {
      await action();
      setDone(message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not work");
    } finally {
      setBusy(false);
    }
  }

  function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!data) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const productId = String(f.get("product"));
    const length = Number(f.get("days"));
    if (!isAdmin && !window.confirm(`Pay ${naira.format(length * data.pricePerDay)} from your wallet to promote this product for ${length} days?`)) return;
    const body = isAdmin ? { productId, days: length, price: Number(f.get("price") || 0), note: String(f.get("note") || "") } : { productId, days: length };
    run(() => api(base, { method: "POST", token, body }).then(() => form.reset()), "The promotion has started.");
  }

  function cancel(p: Promotion) {
    if (!window.confirm(`End the promotion of "${p.product?.title}" now? Unused days paid from a wallet are given back.`)) return;
    run(() => api(`/admin/promotions/${p.id}/cancel`, { method: "PATCH", token }), "The promotion was ended.");
  }

  const canStart = data && (isAdmin || data.enabled);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold tracking-[-0.02em]">Promotions</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#45474B]">
          A promoted product is shown as “Sponsored” on the homepage, the sponsored page, matching search and category results, product pages and checkout.
          {!isAdmin && " It is only shown while it is in stock."}
        </p>
      </div>
      <ErrorText message={error} />
      {done && (
        <p role="status" className="text-sm text-[#166534]">
          {done}
        </p>
      )}

      {!data ? (
        !error && <p className="text-muted">Loading…</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-4">
            <div className={`${panel} min-w-52 flex-1`}>
              <p className="text-sm text-muted">Price per day</p>
              <p className="font-display text-3xl font-bold">{naira.format(data.pricePerDay)}</p>
              {isAdmin && <p className="mt-1 text-[13px] text-muted">Change it under Settings.</p>}
            </div>
            <div className={`${panel} min-w-52 flex-1`}>
              <p className="text-sm text-muted">{isAdmin ? "Earned from promotions" : "Available in your wallet"}</p>
              <p className="font-display text-3xl font-bold">{naira.format((isAdmin ? data.earned : data.balance) ?? 0)}</p>
              {!isAdmin && <p className="mt-1 text-[13px] text-muted">Promotion is paid from this balance.</p>}
            </div>
          </div>

          {!canStart ? (
            <p className={`${panel} text-[15px]`}>Promotions are not available at the moment.</p>
          ) : data.products.length === 0 ? (
            <p className={`${panel} text-[15px]`}>You need a live product that is in stock before you can promote one.</p>
          ) : (
            <form onSubmit={start} className={`${panel} flex flex-col gap-4`}>
              <h2 className="font-display text-lg font-semibold">Promote a product</h2>
              <SelectField label="Product" name="product" required>
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </SelectField>
              {isAdmin ? (
                <>
                  <Field label="Days" name="days" type="number" min={1} max={90} step={1} value={days} onChange={(e) => setDays(Number(e.target.value))} required />
                  <Field label="Money received (₦)" name="price" type="number" min={0} step={1} defaultValue={0} hint="For example a vendor's bank transfer. Leave 0 for a free promotion." />
                  <Field label="Note" name="note" maxLength={200} />
                </>
              ) : (
                <SelectField label="How long" name="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                  {(data.durations ?? []).map((d) => (
                    <option key={d} value={d}>
                      {d} days, {naira.format(d * data.pricePerDay)}
                    </option>
                  ))}
                </SelectField>
              )}
              <PrimaryButton type="submit" busy={busy} className="self-start">
                {isAdmin ? "Start promotion" : `Pay ${naira.format(days * data.pricePerDay)} and promote`}
              </PrimaryButton>
            </form>
          )}

          <section className="rounded-sm border border-line bg-white">
            <h2 className="px-6 py-4 font-display text-lg font-semibold">{isAdmin ? "All promotions" : "Your promotions"}</h2>
            {data.promotions.length === 0 && <p className="border-t border-line px-6 py-5 text-sm text-[#45474B]">No promotions yet.</p>}
            {data.promotions.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-6 py-4 text-sm">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">{p.product?.title ?? "Deleted product"}</p>
                  <p className="text-[13px] text-muted">
                    {isAdmin && `${p.seller} · `}
                    {date(p.startsAt)} to {date(p.endsAt)} · {naira.format(p.price)}
                    {p.refunded > 0 && ` (${naira.format(p.refunded)} given back)`}
                    {p.note && ` · ${p.note}`}
                  </p>
                </div>
                <span className="text-[13px] text-muted">{p.unitsSold} sold while promoted</span>
                <span className={`rounded-sm px-2 py-1 text-[12px] font-semibold capitalize ${PILL[p.status]}`}>{p.status}</span>
                {isAdmin && p.status === "running" && (
                  <button onClick={() => cancel(p)} disabled={busy} className="min-h-11 cursor-pointer text-sm font-semibold text-[#B42318] hover:underline">
                    End now
                  </button>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
