import { PageTitle } from "@/components/shell";
import { RecipientTable, type RecipientListRow } from "@/components/recipient-table";
import { blockingReasons, yearAmountFor } from "@/lib/invoice-rules";
import { getRepository } from "@/lib/store";

function compareByRecipientName(a: RecipientListRow, b: RecipientListRow) {
  const nameA = a.name.trim() || "（名称未設定）";
  const nameB = b.name.trim() || "（名称未設定）";
  return nameA.localeCompare(nameB, "ja", { numeric: true });
}

export default async function RecipientsPage() {
  const state = await (await getRepository()).getState();
  const rows: RecipientListRow[] = state.recipients
    .map((recipient) => {
      return {
        id: recipient.id,
        name: recipient.name || recipient.addressee,
        buildingName: recipient.buildingName,
        managementCompany: recipient.managementCompany,
        amount: yearAmountFor(recipient, state.settings.fiscalYear)?.amountYen ?? null,
        status: recipient.status,
        reasons: blockingReasons(recipient, state.settings),
      };
    })
    .sort(compareByRecipientName);
  return (
    <div>
      <PageTitle title="請求先" description="選択して請求書を発行できます。金額が空欄でも発行できます。" />
      <RecipientTable rows={rows} />
    </div>
  );
}
