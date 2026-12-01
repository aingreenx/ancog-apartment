"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { sendPendingPushes } from "@/lib/notifications/push";
import { requireUser } from "@/lib/auth/dal";
import { getUnpaidCharges } from "@/lib/admin/payments";
import { allocatePayment } from "@/lib/billing/balances";
import { receiptNoForPayment, storeReceiptPdf } from "@/lib/receipts/store";
import { createClient } from "@/lib/supabase/server";

export type ReviewState =
  { status: "idle" } | { status: "error"; error: string } | { status: "done" };

export async function confirmPayment(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  await requireUser("admin");
  const paymentId = String(form.get("paymentId") ?? "");
  const mode = String(form.get("mode") ?? "oldest"); // oldest | pick | credit
  const picked = form.getAll("charges").map(String);

  const supabase = await createClient();
  const { data: payment } = await supabase
    .from("payments")
    .select("id, tenancy_id, amount_centavos, for_charge_id, status")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment || payment.status !== "pending_review") {
    return { status: "error", error: "This payment was already reviewed." };
  }

  // Allocate against what is owed right now.
  const unpaid = await getUnpaidCharges(payment.tenancy_id);
  const charges = unpaid.map((c) => ({ id: c.id, dueDate: c.dueDate, amount: c.owed }));
  let plan: ReturnType<typeof allocatePayment>;
  if (mode === "credit") {
    plan = { allocations: [], credit: payment.amount_centavos };
  } else if (mode === "pick") {
    // Only this tenant's unpaid bills, in list order (oldest first), like the preview.
    const pick = charges.filter((c) => picked.includes(c.id)).map((c) => c.id);
    if (pick.length === 0 || pick.length !== new Set(picked).size) {
      return {
        status: "error",
        error: "Check at least one of the tenant's unpaid bills (the list may have changed).",
      };
    }
    plan = allocatePayment(payment.amount_centavos, charges, [], { pick });
  } else {
    plan = allocatePayment(payment.amount_centavos, charges, []);
  }

  const { error } = await supabase.rpc("confirm_payment", {
    p_payment_id: paymentId,
    p_allocations: plan.allocations.map((a) => ({
      charge_id: a.chargeId,
      amount_centavos: a.amount,
    })),
  });
  if (error) return { status: "error", error: "Couldn't confirm. Please try again." };

  const receiptNo = await receiptNoForPayment(supabase, paymentId);
  if (receiptNo) await storeReceiptPdf(supabase, receiptNo).catch(() => null);
  after(() => sendPendingPushes().catch(() => null));
  refresh();
  return { status: "done" };
}

export async function rejectPayment(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  await requireUser("admin");
  const reason = String(form.get("reason") ?? "").trim();
  if (!reason) return { status: "error", error: "Tell the tenant why." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_payment", {
    p_payment_id: String(form.get("paymentId") ?? ""),
    p_reason: reason,
  });
  if (error) return { status: "error", error: "Couldn't reject. It may already be reviewed." };
  after(() => sendPendingPushes().catch(() => null));
  refresh();
  return { status: "done" };
}
