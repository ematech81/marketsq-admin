"use client";

// The last resort, for a crash in the page frame itself. It replaces the whole page, so it brings its own styling.
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "96px 24px" }}>
        <title>Something went wrong</title>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button type="button" onClick={() => retry()} style={{ minHeight: 44, padding: "0 24px", fontSize: 16, cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
