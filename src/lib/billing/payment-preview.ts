// What confirming a payment will do, before it's done. Uses the same allocation as the
// server (allocatePayment), so the preview and the result always match.

import { allocatePayment } from "./balances";
import type { Centavos } from "./electricity";

export type ApplyMode = "oldest" | "pick" | "credit";

export interface UnpaidBill {
  id: string;
  type: string;
  description: string;
  dueDate: string;
  /** What is still owed on it. */
  owed: Centavos;
}

export interface PreviewLine {
  bill: UnpaidBill;
  pay: Centavos;
  /** Still owed after this payment. */
  left: Centavos;
}

export type PaymentPreview =
  { ok: true; lines: PreviewLine[]; credit: Centavos } | { ok: false; error: string };

/**
 * oldest: unpaid bills, oldest first. pick: only the checked bills, in the order given.
 * credit: nothing paid yet, all kept as credit. Any amount left over becomes credit.
 */
export function previewPayment(
  amount: Centavos,
  bills: UnpaidBill[],
  mode: ApplyMode,
  picked: string[] = [],
): PaymentPreview {
  if (mode === "credit") return { ok: true, lines: [], credit: amount };
  if (mode === "pick" && picked.length === 0) {
    return { ok: false, error: "Check at least one bill." };
  }
  const charges = bills.map((b) => ({ id: b.id, dueDate: b.dueDate, amount: b.owed }));
  const plan = allocatePayment(
    amount,
    charges,
    [],
    mode === "pick" ? { pick: bills.filter((b) => picked.includes(b.id)).map((b) => b.id) } : {},
  );
  const byId = new Map(bills.map((b) => [b.id, b]));
  return {
    ok: true,
    lines: plan.allocations.map((a) => {
      const bill = byId.get(a.chargeId)!;
      return { bill, pay: a.amount, left: bill.owed - a.amount };
    }),
    credit: plan.credit,
  };
}
