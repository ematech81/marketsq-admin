"use client";

import { useEffect, useState } from "react";
import Shell from "@/components/Shell";
import Pager from "@/components/Pager";
import { ErrorText } from "@/components/form";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Entry = { id: string; at: string; who: string; action: string; path: string; details?: string; ip?: string };

const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const cell = "px-4 py-3 align-top first:pl-6 last:pr-6";

export default function ActivityPage() {
  return (
    <Shell adminOnly>
      <Activity />
    </Shell>
  );
}

function Activity() {
  const { token } = useAuth();
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ entries: Entry[]; pages: number }>(`/admin/activity?page=${page}`, { token })
      .then((r) => {
        setRows(r.entries);
        setPages(r.pages);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the activity log"));
  }, [token, page]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold tracking-[-0.02em]">Activity log</h1>
        <p className="text-sm text-[#45474B]">Admin sign-ins and changes, newest first. If something here was not you, change your password at once.</p>
      </div>
      <ErrorText message={error} />
      <section className="overflow-x-auto rounded-sm border border-line bg-white">
        {rows === null ? (
          !error && <p className="px-6 py-5 text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="px-6 py-5 text-sm text-[#45474B]">Nothing yet.</p>
        ) : (
          <table className="w-full min-w-180 border-collapse text-sm">
            <thead>
              <tr className="bg-[#F3F4F5] text-left">
                <th className={cell}>When</th>
                <th className={cell}>What</th>
                <th className={cell}>Who</th>
                <th className={cell}>From</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className={`${cell} whitespace-nowrap`}>{when(e.at)}</td>
                  <td className={cell}>
                    <span className="font-semibold">{e.action}</span>
                    {e.details && <span className="block max-w-xl text-[13px] break-all text-muted">{e.details}</span>}
                    <span className="block text-[12px] break-all text-muted">{e.path}</span>
                  </td>
                  <td className={cell}>{e.who}</td>
                  <td className={`${cell} text-muted`}>{e.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <Pager page={page} pages={pages} onPage={setPage} />
    </div>
  );
}
