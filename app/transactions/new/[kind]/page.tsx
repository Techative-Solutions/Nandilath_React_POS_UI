// import { notFound } from "next/navigation";
// import TransactionPage from "@/components/transactions/transaction-page";
// import type { TransactionKind } from "@/types/pos";

// const entryKinds: Exclude<TransactionKind, "inventory-count">[] = [
//   "invoice",
//   "cash-bill",
//   "incoming-payment",
//   "ar-credit-note",
//   "sales-quotation",
//   "sales-order",
//   "grpo",
//   "goods-return",
//   "ap-invoice",
//   "ap-credit-note",
//   "stock-transfer",
//   "goods-receipt",
//   "damage-stock",
//   "deposit",
//   "sales-return",
// ];

// function isEntryKind(value: string): value is Exclude<TransactionKind, "inventory-count"> {
//   return entryKinds.some((kind) => kind === value);
// }

// export default async function NewTransactionPage({
//   params,
// }: {
//   params: Promise<{ kind: string }>;
// }) {
//   const { kind } = await params;
//   if (!isEntryKind(kind)) notFound();
//   return <TransactionPage kind={kind} mode="create" />;
// }


import { notFound } from "next/navigation";
import TransactionPage from "@/components/transactions/transaction-page";
import type { TransactionKind } from "@/types/pos";

const entryKinds: Exclude<TransactionKind, "inventory-count">[] = [
  "invoice",
  "cash-bill",
  "incoming-payment",
  "ar-credit-note",
  "sales-quotation",
  "sales-order",
  "grpo",
  "goods-return",
  "ap-invoice",
  "ap-credit-note",
  "stock-transfer",
  "goods-receipt",
  "damage-stock",
  "deposit",
  "sales-return",
];

type EntryKind = Exclude<TransactionKind, "inventory-count">;

// Generate all valid transaction routes at build time.
export function generateStaticParams() {
  return entryKinds.map((kind) => ({
    kind,
  }));
}


function isEntryKind(value: string): value is EntryKind {
  return entryKinds.some((kind) => kind === value);
}

export default async function NewTransactionPage({
  params,
}: {
  params: Promise<{ kind: string }>;
}) {
  const { kind } = await params;

  if (!isEntryKind(kind)) {
    notFound();
  }

  return <TransactionPage key={kind} kind={kind} mode="create" />;
}
