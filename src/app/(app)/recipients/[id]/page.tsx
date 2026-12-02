import { notFound } from "next/navigation";
import { PageTitle } from "@/components/shell";
import { RecipientForm } from "@/components/recipient-form";
import { RecipientIssue } from "@/components/recipient-issue";
import { blockingReasons } from "@/lib/invoice-rules";
import { getRepository } from "@/lib/store";

export default async function RecipientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await (await getRepository()).getState();
  const found = state.recipients.find((item) => item.id === id);
  if (!found) notFound();
  const recipient = {
    ...found,
    notes: found.notes
      .split("\n")
      .filter((line) => line !== "同一の物件名が複数シートにあります。前期・後期、または二重請求の可能性があります。")
      .join("\n"),
  };
  const reasons = blockingReasons(recipient, state.settings);
  return (
    <div className="space-y-6">
      <PageTitle title={recipient.name || "請求先"} description={recipient.buildingName || undefined} />
      <RecipientIssue recipientId={recipient.id} reasons={reasons} />
      <RecipientForm recipient={recipient} settings={state.settings} />
    </div>
  );
}
