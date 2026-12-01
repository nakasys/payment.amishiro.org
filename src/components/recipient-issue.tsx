"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { todayISO } from "@/lib/format";
import { issueInvoicesAction } from "@/server/actions";

export function RecipientIssue({
  recipientId,
  reasons,
}: {
  recipientId: string;
  reasons: string[];
}) {
  const router = useRouter();
  const [issuedOn, setIssuedOn] = useState(todayISO());
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const blocked = reasons.length > 0;

  async function issue() {
    setPending(true);
    setMessage("");
    const result = await issueInvoicesAction([recipientId], issuedOn);
    setPending(false);
    if (!result.ok) {
      if ("blocked" in result && result.blocked) {
        setMessage(result.blocked.map((item) => `${item.name}: ${item.reasons.join("、")}`).join("\n"));
      } else if ("error" in result) setMessage(result.error);
      return;
    }
    router.push(`/invoices/preview?invoices=${result.invoiceIds.join(",")}`);
    router.refresh();
  }

  return (
    <section className="rounded-xl border border-[var(--line)] bg-white p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-[var(--muted)]">発行日</span>
          <input
            type="date"
            value={issuedOn}
            onChange={(event) => setIssuedOn(event.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <button
          type="button"
          disabled={pending || blocked}
          onClick={issue}
          className="rounded-md bg-[var(--seal)] px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "発行中" : "請求書を発行"}
        </button>
      </div>
      {blocked ? (
        <ul className="mt-3 list-disc pl-5 text-sm text-[var(--seal)]">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
      {message ? <pre className="mt-3 whitespace-pre-wrap text-sm text-[var(--seal)]">{message}</pre> : null}
    </section>
  );
}
