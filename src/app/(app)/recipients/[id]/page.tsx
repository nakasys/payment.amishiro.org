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
      <PageTitle title={recipient.name || "請求先"} description={recipient.buildingName || undefined} />
      <Panel>
        <p className="text-sm">
          {state.settings.fiscalYearLabel}の請求額 {formatYen(year?.amountYen ?? null)}
        </p>
        <Link href={`/invoices/preview?ids=${recipient.id}`} className="mt-2 inline-block text-sm underline">
          請求書プレビュー
        </Link>
      </Panel>
      <RecipientForm recipient={recipient} settings={state.settings} />
    </div>
  );
}
