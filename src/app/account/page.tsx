"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useState } from "react";
import Shell from "@/components/Shell";
import { ErrorText, Field, PrimaryButton } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const card = "flex flex-col gap-4 rounded-sm border border-line bg-white p-6";
const h2 = "font-display text-xl font-semibold";

export default function AccountPage() {
  return (
    <Shell>
      <div className="flex max-w-xl flex-col gap-6">
        <h1 className="text-[32px] font-bold tracking-[-0.02em]">Account security</h1>
        <TwoStep />
        <Password />
      </div>
    </Shell>
  );
}

function useAction() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run };
}

function TwoStep() {
  const { user, token, replaceToken } = useAuth();
  const { error, busy, run } = useAction();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [backup, setBackup] = useState<string[] | null>(null);

  const submit = (fn: (f: FormData) => Promise<void>) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(() => fn(form));
  };

  if (backup) {
    return (
      <section className={card}>
        <h2 className={h2}>Save your backup codes</h2>
        <p className="text-sm">Two-step sign-in is on. If you lose your phone, each of these codes signs you in once. They are shown only now: print them or keep them somewhere safe.</p>
        <ul className="grid grid-cols-2 gap-1 rounded-sm bg-background p-4 font-mono text-base">
          {backup.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <PrimaryButton type="button" onClick={() => setBackup(null)}>
          I have saved them
        </PrimaryButton>
      </section>
    );
  }

  return (
    <section className={card}>
      <h2 className={h2}>Two-step sign-in: {user?.twoFactor ? "on" : "off"}</h2>
      <p className="text-sm text-[#45474B]">Signing in asks for a code from an app on your phone as well as your password, so a stolen password is not enough.</p>
      <ErrorText message={error} />

      {user?.twoFactor ? (
        <form
          key="off"
          className="flex flex-col gap-4"
          onSubmit={submit(async (f) => {
            const res = await api<{ token: string }>("/auth/2fa/disable", { method: "POST", token, body: { password: String(f.get("password")), code: String(f.get("code")) } });
            await replaceToken(res.token);
          })}
        >
          <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
          <Field label="Code from your app, or a backup code" name="code" autoComplete="one-time-code" required />
          <PrimaryButton type="submit" busy={busy}>
            Turn off
          </PrimaryButton>
        </form>
      ) : !setup ? (
        <form
          key="start"
          className="flex flex-col gap-4"
          onSubmit={submit(async (f) => {
            const res = await api<{ secret: string; url: string }>("/auth/2fa/setup", { method: "POST", token, body: { password: String(f.get("password")) } });
            setSetup({ secret: res.secret, qr: await QRCode.toDataURL(res.url, { margin: 1, width: 220 }) });
          })}
        >
          <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
          <PrimaryButton type="submit" busy={busy}>
            Set up
          </PrimaryButton>
        </form>
      ) : (
        <form
          key="confirm"
          className="flex flex-col gap-4"
          onSubmit={submit(async (f) => {
            const res = await api<{ token: string; backupCodes: string[] }>("/auth/2fa/enable", { method: "POST", token, body: { code: String(f.get("code")) } });
            setSetup(null);
            setBackup(res.backupCodes);
            await replaceToken(res.token);
          })}
        >
          <ol className="list-decimal pl-5 text-sm">
            <li>Install Google Authenticator, Microsoft Authenticator or a similar app.</li>
            <li>In the app, add an account and scan this picture.</li>
            <li>Type the 6-digit code the app shows.</li>
          </ol>
          <Image src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} unoptimized />
          <p className="text-[13px] break-all text-muted">
            Cannot scan? Type this key into the app: <span className="font-mono">{setup.secret}</span>
          </p>
          <Field label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
          <PrimaryButton type="submit" busy={busy}>
            Turn on
          </PrimaryButton>
        </form>
      )}
    </section>
  );
}

function Password() {
  const { token, replaceToken } = useAuth();
  const { error, busy, run } = useAction();
  const [done, setDone] = useState(false);

  return (
    <form
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        setDone(false);
        run(async () => {
          const newPassword = String(f.get("newPassword"));
          if (newPassword !== String(f.get("confirm"))) throw new Error("The two new passwords do not match.");
          const res = await api<{ token: string }>("/auth/password", { method: "POST", token, body: { currentPassword: String(f.get("currentPassword")), newPassword } });
          await replaceToken(res.token);
          form.reset();
          setDone(true);
        });
      }}
    >
      <h2 className={h2}>Change password</h2>
      <ErrorText message={error} />
      {done && (
        <p role="status" className="text-sm text-[#14532D]">
          Password changed. Your other devices have been signed out.
        </p>
      )}
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />
      <Field label="New password" name="newPassword" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters." required />
      <Field label="Type it again" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      <PrimaryButton type="submit" busy={busy}>
        Change password
      </PrimaryButton>
    </form>
  );
}
