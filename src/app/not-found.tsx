import Link from "next/link";

export const metadata = { title: "Page not found | Square Market" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="font-display text-[28px] font-bold tracking-tight">We cannot find that page</h1>
      <p className="text-[15px] text-[#45474B]">The link may be old, or the address has a typing mistake.</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded-sm bg-accent px-6 font-semibold text-foreground hover:opacity-90">
        Go to the home page
      </Link>
    </main>
  );
}
