"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { blockingReasons } from "@/lib/invoice-rules";
import { deleteRecipientAction, saveRecipientAction } from "@/server/actions";
import type { Recipient, Settings, YearAmount } from "@/lib/types";

export function RecipientForm({ recipient, settings, isNew }: { recipient: Recipient; settings: Settings; isNew?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(recipient);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const reasons = blockingReasons(value, settings);
  const currentYear = value.yearAmounts.find((year) => year.fiscalYear === settings.fiscalYear);

  function patch(partial: Partial<Recipient>) {
    setValue((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const result = await saveRecipientAction(value);
    setPending(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setMessage("保存しました");
    router.replace(`/recipients/${result.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <section className="grid gap-3 rounded-xl border border-[var(--line)] bg-white p-4 md:grid-cols-2">
        <Field label="請求先名">
          <input className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.name} onChange={(event) => patch({ name: event.target.value })} />
        </Field>
        <Field label="管理会社">
          <input className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.managementCompany} onChange={(event) => patch({ managementCompany: event.target.value })} />
        </Field>
        <Field label="対象物件">
          <input className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.buildingName} onChange={(event) => patch({ buildingName: event.target.value })} />
        </Field>
        <Field label="宛名">
          <input className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.addressee} onChange={(event) => patch({ addressee: event.target.value })} />
        </Field>
        <Field label="敬称">
          <select className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.honorific} onChange={(event) => patch({ honorific: event.target.value as Recipient["honorific"] })}>
            <option value="御中">御中</option>
            <option value="様">様</option>
            <option value="">なし</option>
          </select>
        </Field>
        <Field label="担当部署">
          <input className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.department} onChange={(event) => patch({ department: event.target.value })} />
        </Field>
        <Field label="請求対象">
          <select className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.status} onChange={(event) => patch({ status: event.target.value as Recipient["status"] })}>
            <option value="active">請求対象</option>
            <option value="suspended">停止</option>
          </select>
        </Field>
        <Field label="請求金額">
          <input
            className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2"
            inputMode="numeric"
            placeholder="空欄は未確定"
            value={currentYear?.amountYen ?? ""}
            onChange={(event) => setCurrentAmount(event.target.value)}
          />
        </Field>
        <Field label="対象期間の開始">
          <input
            type="date"
            className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2"
            value={currentYear?.periodStart ?? ""}
            onChange={(event) => patchYear({ periodStart: event.target.value || null })}
          />
        </Field>
        <Field label="対象期間の終了">
          <input
            type="date"
            className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2"
            value={currentYear?.periodEnd ?? ""}
            onChange={(event) => patchYear({ periodEnd: event.target.value || null })}
          />
        </Field>
        <p className="text-xs text-[var(--muted)] md:col-span-2">
          空欄のときは基本設定の{formatDate(settings.periodStart)}〜{formatDate(settings.periodEnd)}を請求書に出します。
        </p>
        <Field label="送付先住所" className="md:col-span-2">
          <textarea className="min-h-20 w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.address} onChange={(event) => patch({ address: event.target.value })} />
        </Field>
        <Field label="摘要" className="md:col-span-2">
          <textarea className="min-h-20 w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.description} onChange={(event) => patch({ description: event.target.value })} />
        </Field>
        <Field label="備考" className="md:col-span-2">
          <textarea className="min-h-24 w-full rounded-md border border-[var(--line)] bg-white px-3 py-2" value={value.notes} onChange={(event) => patch({ notes: event.target.value })} />
        </Field>
      </section>

      {reasons.length ? (
        <ul className="list-disc pl-5 text-sm text-[var(--seal)]">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[#2f6b45]">この内容なら正式発行できます。</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-md bg-[var(--seal)] px-4 py-2 text-white disabled:opacity-60">
          {pending ? "保存中" : "保存する"}
        </button>
        {!isNew ? (
          <button
            type="button"
            className="text-sm text-[var(--seal)] underline"
            onClick={async () => {
              const label = value.name.trim() || value.addressee.trim() || "この請求先";
              if (!window.confirm(`${label}を削除します。削除すると元に戻せません。`)) return;
              const result = await deleteRecipientAction(value.id);
              if (result && !result.ok) {
                setMessage(result.error);
                return;
              }
              router.push("/recipients");
              router.refresh();
            }}
          >
            削除する
          </button>
        ) : null}
        {message ? (
          <p className={`text-sm ${message === "保存しました" ? "text-[#2f6b45]" : "text-[var(--seal)]"}`}>{message}</p>
        ) : null}
      </div>
    </form>
  );

  function patchYear(partial: Partial<YearAmount>) {
    const nextYear: YearAmount = {
      fiscalYear: settings.fiscalYear,
      label: settings.fiscalYearLabel,
      amountYen: currentYear?.amountYen ?? null,
      description: currentYear?.description ?? "",
      lines: currentYear?.lines ?? [],
      dueDate: null,
      dueText: null,
      periodStart: currentYear?.periodStart ?? null,
      periodEnd: currentYear?.periodEnd ?? null,
      sourceSheet: currentYear?.sourceSheet ?? "",
      ...partial,
    };
    const yearAmounts = currentYear
      ? value.yearAmounts.map((year) => (year.fiscalYear === settings.fiscalYear ? { ...year, ...nextYear } : year))
      : [...value.yearAmounts, nextYear];
    patch({ yearAmounts });
  }

  function setCurrentAmount(raw: string) {
    patchYear({ amountYen: raw === "" ? null : Number(raw) });
  }
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block text-[var(--muted)]">{label}</span>
      {children}
    </label>
  );
}

