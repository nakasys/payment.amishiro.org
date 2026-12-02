import type {
  BankAccount,
  ContactInfo,
  InvoiceSnapshot,
  InvoiceViewModel,
  IssuerInfo,
  LabelCard,
  Recipient,
  Settings,
} from "@/lib/types";
import {
  addressIncludesPostalCode,
  addressWithPostalCode,
  formatPostalCode,
  postalCodeInAddress,
  splitAddressLines,
} from "@/lib/format";

export function yearAmountFor(recipient: Recipient, fiscalYear: number) {
  return recipient.yearAmounts.find((year) => year.fiscalYear === fiscalYear) ?? null;
}

export function resolvePeriod(recipient: Recipient, settings: Settings): { periodStart: string; periodEnd: string } {
  const year = yearAmountFor(recipient, settings.fiscalYear);
  return {
    periodStart: year?.periodStart || settings.periodStart,
    periodEnd: year?.periodEnd || settings.periodEnd,
  };
}

export function resolveBank(_recipient: Recipient, settings: Settings): BankAccount {
  return settings.bank;
}

export function resolveIssuer(_recipient: Recipient, settings: Settings): IssuerInfo {
  return {
    organizationName: settings.organizationName,
    chairmanName: settings.chairmanName,
    treasurerName: settings.treasurerName,
    postalCode: settings.postalCode,
    address: settings.address,
  };
}

export function resolveContact(_recipient: Recipient, settings: Settings): ContactInfo {
  return {
    name: settings.contactName,
    phone: settings.phone,
  };
}

export function formatInvoiceNumber(settings: Settings, sequence: number): string {
  const match = settings.fiscalYearLabel.match(/令和\s*(\d+)/);
  const prefix = match ? `R${match[1]}` : `FY${settings.fiscalYear}`;
  return `${prefix}-${String(sequence).padStart(4, "0")}`;
}

export function blockingReasons(recipient: Recipient, settings: Settings): string[] {
  const reasons: string[] = [];
  if (recipient.status !== "active") reasons.push("請求対象外です");
  const year = yearAmountFor(recipient, settings.fiscalYear);
  if (year && year.amountYen != null && year.lines.length > 0) {
    const sum = year.lines.reduce((total, line) => total + line.amountYen, 0);
    if (sum !== year.amountYen) reasons.push("明細の合計と請求金額が一致しません");
  }
  if (!recipient.name.trim() && !recipient.addressee.trim()) reasons.push("請求先名が未入力です");
  if (
    recipient.address.trim() &&
    !formatPostalCode(recipient.postalCode) &&
    !addressIncludesPostalCode(recipient.address) &&
    !/手渡し|持参/.test(recipient.address)
  ) {
    reasons.push("郵便番号が未確定です");
  }
  const bank = resolveBank(recipient, settings);
  if (!bank.bankName || !bank.branchName || !bank.accountType || !bank.accountNumber) {
    reasons.push("振込先（銀行・支店・種別・口座番号）が未確定です");
  }
  const issuer = resolveIssuer(recipient, settings);
  const contact = resolveContact(recipient, settings);
  if (!issuer.organizationName || !issuer.chairmanName || !issuer.treasurerName) {
    reasons.push("発行者情報が未設定です");
  }
  if (!contact.name || !contact.phone) reasons.push("問い合わせ先が未設定です");
  return reasons;
}

function sameParty(left: string, right: string) {
  return left.replace(/[\s\u3000]/g, "") === right.replace(/[\s\u3000]/g, "");
}

export function invoiceHeading(snapshot: Pick<InvoiceSnapshot, "recipientName" | "addressee" | "honorific">): {
  name: string;
  addressee: string;
} {
  const recipientName = snapshot.recipientName.trim();
  const addressee = (snapshot.addressee || recipientName).trim();
  const honorific = snapshot.honorific.trim();
  const withHonorific = (value: string) =>
    value && honorific && !value.endsWith(honorific) ? `${value}　${honorific}` : value;

  if (!recipientName || sameParty(recipientName, addressee)) {
    return { name: withHonorific(recipientName || addressee), addressee: "" };
  }
  return { name: recipientName, addressee: withHonorific(addressee) };
}

export function buildSnapshot(
  recipient: Recipient,
  settings: Settings,
  issuedOn: string,
  invoiceNumber: string,
): InvoiceSnapshot {
  const year = yearAmountFor(recipient, settings.fiscalYear);
  const lines =
    year?.lines.filter((line) => line.amountYen > 0).map((line) => ({
      label: line.label,
      amountYen: line.amountYen,
    })) ?? [];
  const dueDate = null;
  return {
    invoiceNumber,
    issuedOn,
    recipientName: recipient.name,
    honorific: recipient.honorific,
    buildingName: recipient.buildingName,
    addressee: recipient.addressee || recipient.name,
    subject: settings.subject,
    ...resolvePeriod(recipient, settings),
    fiscalYearLabel: settings.fiscalYearLabel,
    lines:
      lines.length > 0
        ? lines
        : year?.amountYen
          ? [{ label: recipient.description || settings.subject, amountYen: year.amountYen }]
          : [],
    amountYen: year?.amountYen ?? null,
    bank: resolveBank(recipient, settings),
    dueDate,
    issuer: resolveIssuer(recipient, settings),
    contact: resolveContact(recipient, settings),
    description: recipient.description,
  };
}

export function buildPreviewModel(
  recipient: Recipient,
  settings: Settings,
  issuedOn: string,
): InvoiceViewModel {
  const reasons = blockingReasons(recipient, settings);
  return {
    preview: true,
    blocked: reasons.length > 0,
    reasons,
    snapshot: buildSnapshot(recipient, settings, issuedOn, "未採番"),
  };
}

export function invoiceLetter(): { lines: string[]; closing: string } {
  return {
    lines: [
      "拝啓　貴社益々ご清祥のこととお喜び申し上げます。",
      "さて、下記の通り本年度の町会費をご請求申し上げますので、宜しくお願いいたします。",
    ],
    closing: "敬具",
  };
}

export function bankLines(bank: BankAccount): string[] {
  const holder = [bank.accountHolder, bank.accountHolderKana].filter(Boolean).join("　");
  return [
    [bank.bankName, bank.branchName].filter(Boolean).join("　") || "銀行名未確定",
    [bank.accountType, bank.accountNumber].filter(Boolean).join("　") || "口座番号未確定",
    holder ? `口座名義　${holder}` : "",
  ].filter(Boolean);
}

export function buildLabelCard(recipient: Recipient): LabelCard {
  const address = addressWithPostalCode(recipient.address, recipient.postalCode);
  const missing: string[] = [];
  if (!formatPostalCode(recipient.postalCode) && !addressIncludesPostalCode(address)) {
    missing.push("郵便番号");
  }
  if (!address.trim()) missing.push("住所");
  if (!recipient.addressee && !recipient.name) missing.push("宛名");
  const addressee = recipient.addressee || recipient.name;
  const honorific =
    recipient.honorific && !addressee.endsWith(recipient.honorific) ? recipient.honorific : "";
  return {
    recipientId: recipient.id,
    postalCode: postalCodeInAddress(address) || formatPostalCode(recipient.postalCode) || recipient.postalCode,
    addressLines: splitAddressLines(address),
    addressee,
    honorific,
    department: recipient.department,
    missing,
  };
}

export const FLAG_LABELS: Record<string, string> = {
  unknown_amount: "金額不明",
  unknown_address: "住所不明",
  unknown_postal_code: "郵便番号不明",
  old_year: "旧年度",
  duplicate_candidate: "重複の可能性",
  needs_review: "要確認",
  withdrawn: "脱会",
};
