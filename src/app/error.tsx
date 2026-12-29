"use client";

import { useEffect } from "react";

// Shown in place of a page that crashed. The rest of the site keeps working.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="font-display text-[28px] font-bold tracking-tight">Something went wrong</h1>
      <p className="text-[15px] text-[#45474B]">Please try again. If it keeps happening, contact Square Market.</p>
      {error.digest && <p className="text-[13px] text-muted">Reference: {error.digest}</p>}
      <button type="button" onClick={() => retry()} className="min-h-11 cursor-pointer rounded-sm bg-accent px-6 font-semibold text-foreground hover:opacity-90">
        Try again
      </button>
    </main>
  );
}
