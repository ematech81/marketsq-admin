"use client";

import { useEffect, useState } from "react";
import Shell from "@/components/Shell";
import { ErrorText, Field, PrimaryButton } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Settings = {
  defaultCommissionRate: number;
  minPayoutAmount: number;
  requireListingApproval: boolean;
  listingReviewMode: "all" | "smart" | "none";
  provenAfterApprovals: number;
  codEnabled: boolean;
  codMaxAmount: number;
  payoutHoldDays: number;
  newVendorExtraHoldDays: number;
  promotionEnabled: boolean;
  promotionPricePerDay: number;
  bannerPricePerWeek: number;
  bannerSlots: number;
  bannerAutoPublish: boolean;
};

export default function SettingsPage() {
  return (
    <Shell adminOnly>
      <SettingsForm />
    </Shell>
  );
}

function SettingsForm() {
  const { token } = useAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ settings: Settings }>("/admin/settings", { token })
      .then((r) => setSettings(r.settings))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load settings"));
  }, [token]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const res = await api<{ settings: Settings }>("/admin/settings", {
        method: "PUT",
        token,
        body: {
          defaultCommissionRate: Number(f.get("commission")),
          minPayoutAmount: Number(f.get("minPayout")),
          listingReviewMode: String(f.get("reviewMode")),
          provenAfterApprovals: Number(f.get("proven")),
          codEnabled: f.get("cod") === "on",
          codMaxAmount: Number(f.get("codMax")),
          payoutHoldDays: Number(f.get("holdDays")),
          newVendorExtraHoldDays: Number(f.get("newVendorDays")),
          promotionEnabled: f.get("promo") === "on",
          promotionPricePerDay: Number(f.get("promoPrice")),
          bannerPricePerWeek: Number(f.get("bannerPrice")),
          bannerSlots: Number(f.get("bannerSlots")),
          bannerAutoPublish: f.get("bannerAuto") === "on",
        },
      });
      setSettings(res.settings);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold tracking-[-0.02em]">Settings</h1>
        <p className="mt-1 text-sm text-[#45474B]">Rules for vendors who sell on Square Market. Changes apply from now on.</p>
      </div>
      <ErrorText message={error} />
      {!settings ? (
        !error && <p className="text-muted">Loading…</p>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-sm border border-line bg-white p-6">
          <Field
            label="Commission (%)"
            name="commission"
            type="number"
            min={0}
            max={100}
            step="0.1"
            defaultValue={settings.defaultCommissionRate}
            hint="Square Market keeps this share of each vendor sale. You can give one vendor a different rate on the Vendors page."
            required
          />
          <Field
            label="Smallest payout (₦)"
            name="minPayout"
            type="number"
            min={0}
            step={1}
            defaultValue={settings.minPayoutAmount}
            hint="A vendor cannot ask to be paid less than this."
            required
          />
          <fieldset className="flex flex-col gap-3 border-0 p-0">
            <legend className="mb-1 font-display text-lg font-semibold">Checking vendors&apos; products</legend>
            {(
              [
                { value: "all", title: "Check every product (recommended)", body: "Every new product, and every change to a name, description, category or photo, waits for your approval, the way Jumia and Konga do it." },
                {
                  value: "smart",
                  title: "Check new vendors, trust proven ones",
                  body: "A vendor's products are checked until you have approved enough of them. After that, their new products and changes go live straight away.",
                },
                { value: "none", title: "Let vendors publish directly", body: "Products go live as soon as the vendor publishes them. You can still take a product down." },
              ] as const
            ).map((o) => (
              <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-sm border border-[#C6C6CB] p-3.5 text-sm has-[:checked]:border-foreground has-[:checked]:bg-[#F8F9FA]">
                <input type="radio" name="reviewMode" value={o.value} defaultChecked={settings.listingReviewMode === o.value} className="mt-0.5 size-[18px] accent-accent" />
                <span>
                  <span className="font-medium">{o.title}</span>
                  <span className="block text-[13px] text-muted">{o.body}</span>
                </span>
              </label>
            ))}
            <Field
              label="A vendor is proven after (approved products)"
              name="proven"
              type="number"
              min={1}
              max={50}
              step={1}
              defaultValue={settings.provenAfterApprovals}
              hint={'Only used by the "check new vendors" option. You can also mark one vendor as always checked, or trusted, on the Vendors page.'}
              required
            />
            <p className="text-[13px] text-muted">
              Products for adults only (18+) are always checked, whichever option you choose. Price and stock changes never need a check.
            </p>
          </fieldset>
          <div className="flex flex-col gap-5 border-t border-line pt-5">
            <p className="font-display text-lg font-semibold">When vendors are paid</p>
            <Field
              label="Waiting period after delivery (days)"
              name="holdDays"
              type="number"
              min={0}
              max={60}
              step={1}
              defaultValue={settings.payoutHoldDays}
              hint="After an order is delivered, the vendor's earnings wait this long before they can be paid out. The customer can report a problem in this time. Use 0 to pay at once."
              required
            />
            <Field
              label="Extra days for a new vendor's first 3 deliveries"
              name="newVendorDays"
              type="number"
              min={0}
              max={60}
              step={1}
              defaultValue={settings.newVendorExtraHoldDays}
              hint="New vendors have no track record yet, so their first deliveries wait a little longer."
              required
            />
          </div>
          <div className="flex flex-col gap-5 border-t border-line pt-5">
            <p className="font-display text-lg font-semibold">Pay on delivery</p>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" name="cod" defaultChecked={settings.codEnabled} className="mt-0.5 size-[18px] accent-accent" />
              <span>
                <span className="font-medium">Let customers pay on delivery</span>
                <span className="block text-[13px] text-muted">
                  Customers choose it at checkout. The order is placed straight away and you collect the money when it is delivered. It is marked
                  paid, and the vendor is credited, when you mark the last shipment delivered.
                </span>
              </span>
            </label>
            <Field
              label="Largest pay-on-delivery order (₦)"
              name="codMax"
              type="number"
              min={0}
              step={1}
              defaultValue={settings.codMaxAmount}
              hint="Bigger orders must be paid online. A customer can also have at most 3 pay-on-delivery orders waiting to be delivered."
              required
            />
          </div>
          <fieldset className="flex flex-col gap-3 border-0 p-0">
            <legend className="mb-1 font-display text-lg font-semibold">Paid promotion</legend>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" name="promo" defaultChecked={settings.promotionEnabled} className="mt-0.5 size-[18px] accent-accent" />
              <span className="font-medium">Let vendors pay to promote their products</span>
            </label>
            <Field
              label="Price per day (₦)"
              name="promoPrice"
              type="number"
              min={0}
              step={1}
              defaultValue={settings.promotionPricePerDay}
              hint="For a Sponsored product. Vendors buy 7, 14 or 30 days, by KoraPay or from their wallet."
              required
            />
            <Field
              label="Homepage banner price per week (₦)"
              name="bannerPrice"
              type="number"
              min={0}
              step={1}
              defaultValue={settings.bannerPricePerWeek}
              hint="Vendors buy 1, 2 or 4 weeks."
              required
            />
            <Field
              label="Paid banners at once"
              name="bannerSlots"
              type="number"
              min={0}
              max={50}
              step={1}
              defaultValue={settings.bannerSlots}
              hint="The most that can be booked at the same time, up to 50. Use 0 to stop selling them. Fewer slots means each one is seen more."
              required
            />
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" name="bannerAuto" defaultChecked={settings.bannerAutoPublish} className="mt-0.5 size-[18px] accent-accent" />
              <span>
                <span className="font-medium">Publish paid banners automatically</span>
                <span className="block text-[13px] text-muted">
                  They go live at once with a ready-made design. Untick to check each one and publish it yourself; its paid time starts then.
                </span>
              </span>
            </label>
          </fieldset>
          <div className="flex items-center gap-4">
            <PrimaryButton type="submit" busy={busy}>
              Save settings
            </PrimaryButton>
            {saved && <span role="status" className="text-sm text-[#166534]">Saved</span>}
          </div>
        </form>
      )}
    </div>
  );
}
