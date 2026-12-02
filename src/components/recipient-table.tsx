"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatYen, todayISO } from "@/lib/format";
import { issueInvoicesAction } from "@/server/actions";

export interface RecipientListRow {
  id: string;
  name: string;
  buildingName: string;
  managementCompany: string;
  amount: number | null;
  status: "active" | "suspended";
  reasons: string[];
}

export function RecipientTable({ rows }: { rows: RecipientListRow[] }) {
  const router = useRouter();
  const [issuedOn, setIssuedOn] = useState(todayISO());
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const readyIds = useMemo(
    () => rows.filter((row) => row.status === "active" && row.reasons.length === 0).map((row) => row.id),
    [rows],
  );

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function issue() {
    setPending(true);
    setMessage("");
    const result = await issueInvoicesAction(selected, issuedOn);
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
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Link href="/recipients/new" className="rounded-md bg-[var(--seal)] px-4 py-2 text-sm text-white">
          新規登録
        </Link>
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
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm"
          onClick={() => setSelected(readyIds)}
        >
          発行できる請求先を選択
        </button>
        <button
          type="button"
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm"
          onClick={() => setSelected(rows.map((row) => row.id))}
        >
          すべて選択
        </button>
        <button
          type="button"
          disabled={pending || selected.length === 0}
          onClick={issue}
          className="rounded-md bg-[var(--seal)] px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "発行中" : "正式発行してPDFを表示"}
        </button>
      </div>
      <p className="mb-2 text-sm text-[var(--muted)]">
        {rows.length} 件 / 選択 {selected.length} 件
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-[#f7f1e7] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2" />
              <th className="px-3 py-2 font-medium">請求先</th>
              <th className="px-3 py-2 font-medium">物件</th>
              <th className="px-3 py-2 font-medium">金額</th>
              <th className="px-3 py-2 font-medium">状態</th>
              <th className="px-3 py-2 font-medium">正式発行</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const inactive = row.status !== "active";
              return (
              <tr
                key={row.id}
                className={`border-t border-[var(--line)] ${inactive ? "bg-[#f3f1ed] text-[#9a928a]" : ""}`}
              >
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(row.id)}
                    onChange={() => toggle(row.id)}
                    aria-label={`${row.name || "請求先"}を選択`}
                  />
                </td>
                <td className="px-3 py-3">
                  <Link href={`/recipients/${row.id}`} className="font-medium text-inherit underline-offset-2 hover:underline">
                    {row.name || "（名称未設定）"}
                  </Link>
                  {row.managementCompany ? (
                    <p className={`text-xs ${inactive ? "text-[#b0a89f]" : "text-[var(--muted)]"}`}>{row.managementCompany}</p>
                  ) : null}
                </td>
                <td className="px-3 py-3">{row.buildingName}</td>
                <td className="px-3 py-3">{formatYen(row.amount)}</td>
                <td className="px-3 py-3">{row.status === "active" ? "請求対象" : "停止"}</td>
                <td className="px-3 py-3 text-xs">
                  {row.reasons.length ? row.reasons.join(" / ") : "発行できます"}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {message ? <pre className="mt-3 whitespace-pre-wrap text-sm text-[var(--seal)]">{message}</pre> : null}
    </div>
  );
}
