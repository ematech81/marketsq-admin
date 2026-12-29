"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText, Field, PrimaryButton } from "@/components/form";
import { useAuth } from "@/lib/auth";
import BrandLogo from "@/components/BrandLogo";

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const code = form.get("code") ? String(form.get("code")) : undefined;
      if (await signIn(String(form.get("email")), String(form.get("password")), code)) router.replace("/");
      else setNeedsCode(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-sm px-6 py-20">
      <h1 className="mb-4">
        <BrandLogo className="h-12" />
      </h1>
      <p className="mb-8 text-muted">Sign in to manage your store</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorText message={error} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {needsCode && <Field label="Code from your authenticator app" name="code" inputMode="numeric" autoComplete="one-time-code" hint="Or one of your backup codes." required autoFocus />}
        <PrimaryButton type="submit" busy={busy} className="w-full">
          Sign in
        </PrimaryButton>
      </form>
    </main>
  );
}
