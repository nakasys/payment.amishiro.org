import { redirect } from "next/navigation";
import { PdfPreview } from "@/components/print-pdf-button";
import { PageTitle } from "@/components/shell";
import { getRepository } from "@/lib/store";

export default async function IssuedInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ invoices?: string; ids?: string }>;
}) {
  const params = await searchParams;
  if (!params.invoices) redirect("/recipients");
  const ids = params.invoices.split(",").filter(Boolean);
  if (ids.length === 0) redirect("/recipients");

  const state = await (await getRepository()).getState();
  const models = state.invoices
    .filter((invoice) => ids.includes(invoice.id))
    .map((invoice) => ({ preview: false, blocked: false, reasons: [], snapshot: invoice.snapshot }));
  if (models.length === 0) redirect("/recipients");

  const pdfHref = `/api/pdf/invoices?invoices=${ids.join(",")}`;
  return (
    <div>
      <PageTitle
        className="no-print"
        title="請求書"
        description="発行した請求書のPDFです。この画面から印刷できます。"
      />
      <PdfPreview href={pdfHref} title="請求書" />
    </div>
  );
}
