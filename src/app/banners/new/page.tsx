"use client";

import { useEffect, useState } from "react";
import BannerForm, { emptyBanner, type Booking } from "@/components/BannerForm";
import Shell from "@/components/Shell";
import { ErrorText } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function NewBannerPage() {
  return (
    <Shell adminOnly>
      <h1 className="mb-6 text-[32px] font-bold tracking-[-0.02em]">Add hero section</h1>
      <Creator />
    </Shell>
  );
}

type Waiting = { id: string; days: number; status: string; seller: string; product: { title: string } | null };

// A new banner of the store's own, or (with ?booking=<id>) the design for one a vendor paid for.
function Creator() {
  const { token } = useAuth();
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("booking");
    if (!id) {
      const timer = setTimeout(() => setBooking(null), 0);
      return () => clearTimeout(timer);
    }
    api<{ promotions: Waiting[] }>("/admin/promotions", { token })
      .then((r) => {
        const found = r.promotions.find((p) => p.id === id && p.status === "waiting");
        if (!found?.product) throw new Error("This banner is not waiting for a design");
        setBooking({ id, days: found.days, title: `${found.product.title} (${found.seller})` });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the booking"));
  }, [token]);

  if (booking === undefined) return error ? <ErrorText message={error} /> : <p className="text-muted">Loading…</p>;
  const initial = booking ? { ...emptyBanner, title: booking.title.slice(0, 80) } : emptyBanner;
  return <BannerForm booking={booking ?? undefined} initial={initial} />;
}
