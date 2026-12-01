import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle, Panel } from "@/components/shell";
import { RecipientForm } from "@/components/recipient-form";
import { formatYen } from "@/lib/format";
import { yearAmountFor } from "@/lib/invoice-rules";
import { getRepository } from "@/lib/store";

export default async function RecipientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await (await getRepository()).getState();
  const recipient = state.recipients.find((item) => item.id === id);
  if (!recipient) notFound();
  const year = yearAmountFor(recipient, state.settings.fiscalYear);
  return (
    <div className="space-y-6">
      <PageTitle title={recipient.name || "請求先"} description={recipient.sourceSheet ? `元シート: ${recipient.sourceSheet.replace(/^[\d.\-]+/, "").trim() || recipient.sourceSheet}` : "手入力"} />
      <Panel>
        <p className="text-sm">
          {state.settings.fiscalYearLabel}の請求 {formatYen(year?.amountYen ?? null)}
        </p>
        <Link href={`/invoices/preview?ids=${recipient.id}`} className="mt-2 inline-block text-sm underline">
          請求書プレビュー
        </Link>
      </Panel>
      <RecipientForm recipient={recipient} settings={state.settings} />
      <Panel>
        <h2 className="mb-2 font-semibold">元Excelのセル</h2>
        <details>
          <summary className="cursor-pointer text-sm">保持しているセルを表示</summary>
          <pre className="mt-3 max-h-80 overflow-auto text-xs leading-5">
            {Object.entries(recipient.sourceRaw)
              .map(([key, cell]) => `${key}\t${cell}`)
              .join("\n") || "元データはありません"}
          </pre>
        </details>
      </Panel>
    </div>
  );
}
