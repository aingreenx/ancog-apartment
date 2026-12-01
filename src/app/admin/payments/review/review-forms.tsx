"use client";

import { useActionState, useId, useState } from "react";
import { inputClass } from "@/components/form";
import { buttonStyles } from "@/components/ui/button";
import { formatPeso } from "@/lib/money";
import { previewPayment, type ApplyMode, type UnpaidBill } from "@/lib/billing/payment-preview";
import { confirmPayment, rejectPayment, type ReviewState } from "./actions";

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** "Oct 14 electricity" for rent/electricity/deposit; the description for anything else. */
function billLabel(b: UnpaidBill) {
  return ["rent", "electricity", "deposit", "advance"].includes(b.type)
    ? `${shortDate(b.dueDate)} ${b.type}`
    : b.description;
}

export function ReviewForms({
  paymentId,
  amount,
  tenantName,
  bills,
  chosenBillId,
}: {
  paymentId: string;
  amount: number;
  /** First name, used in the choices ("Bert's unpaid bills"). */
  tenantName: string;
  /** Unpaid bills, oldest first, with what is still owed. */
  bills: UnpaidBill[];
  /** The bill the tenant said this payment is for, if any. */
  chosenBillId: string | null;
}) {
  const [confirmState, confirm, confirming] = useActionState<ReviewState, FormData>(
    confirmPayment,
    { status: "idle" },
  );
  const [rejectState, reject, rejecting] = useActionState<ReviewState, FormData>(rejectPayment, {
    status: "idle",
  });
  const [rejectOpen, setRejectOpen] = useState(false);
  const [mode, setMode] = useState<ApplyMode>(bills.length > 0 ? "oldest" : "credit");
  const [picked, setPicked] = useState<string[]>(
    chosenBillId && bills.some((b) => b.id === chosenBillId) ? [chosenBillId] : [],
  );
  const id = useId();
  const error =
    (confirmState.status === "error" && confirmState.error) ||
    (rejectState.status === "error" && rejectState.error);

  const preview = previewPayment(amount, bills, mode, picked);
  const balance = bills.reduce((s, b) => s + b.owed, 0);
  const possessive = `${tenantName}'s`;

  const choices: { value: ApplyMode; label: string; help: string; disabled?: boolean }[] = [
    {
      value: "oldest",
      label: `${possessive} unpaid bills, oldest first`,
      help: "Pays the oldest unpaid bills first.",
      disabled: bills.length === 0,
    },
    {
      value: "pick",
      label: "Bills I choose",
      help: "Pick the bills; the payment goes to the checked ones, in order.",
      disabled: bills.length === 0,
    },
    {
      value: "credit",
      label: "Keep as credit for later",
      help: "For paying ahead; no bill is marked paid yet.",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <form action={confirm} className="flex flex-col gap-4">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="mode" value={mode} />
        {mode === "pick" &&
          bills
            .filter((b) => picked.includes(b.id))
            .map((b) => <input key={b.id} type="hidden" name="charges" value={b.id} />)}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-extrabold">Use this {formatPeso(amount)} for:</legend>
          {choices.map((c) => (
            <div key={c.value}>
              <label
                className={`flex min-h-tap cursor-pointer items-start gap-3 rounded-control border-[1.5px] px-3 py-2.5 ${
                  mode === c.value
                    ? "border-zinc-900/85 bg-butter/50 dark:border-zinc-500 dark:bg-zinc-800"
                    : "border-zinc-900/20 hover:bg-butter/25 dark:border-zinc-700"
                } ${c.disabled ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name={`apply-${id}`}
                  value={c.value}
                  checked={mode === c.value}
                  disabled={c.disabled}
                  onChange={() => setMode(c.value)}
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <span>
                  <span className="block font-bold">{c.label}</span>
                  <span className="block text-sm text-zinc-600 dark:text-zinc-400">{c.help}</span>
                </span>
              </label>

              {c.value === "pick" && mode === "pick" && (
                <ul
                  className="mt-2 ml-7 flex flex-col gap-1"
                  aria-label={`${possessive} unpaid bills`}
                >
                  {bills.map((b) => (
                    <li key={b.id}>
                      <label className="flex min-h-tap cursor-pointer items-center gap-3 rounded-control px-2 hover:bg-butter/30 dark:hover:bg-zinc-800">
                        <input
                          type="checkbox"
                          checked={picked.includes(b.id)}
                          onChange={(e) =>
                            setPicked((prev) =>
                              e.target.checked ? [...prev, b.id] : prev.filter((x) => x !== b.id),
                            )
                          }
                          className="h-4 w-4 shrink-0"
                        />
                        <span className="flex-1">
                          {billLabel(b)}
                          {b.id === chosenBillId && (
                            <span className="ml-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                              {tenantName} paid for this
                            </span>
                          )}
                        </span>
                        <span className="font-semibold tabular-nums">{formatPeso(b.owed)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </fieldset>

        <div
          aria-live="polite"
          className="rounded-control bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-800"
        >
          <p className="mb-1 font-bold">What will happen</p>
          {!preview.ok ? (
            <p className="text-red-700 dark:text-red-400">{preview.error}</p>
          ) : preview.lines.length === 0 ? (
            <p>
              {formatPeso(preview.credit)} kept as credit. {possessive} balance stays{" "}
              {formatPeso(balance)} until it&apos;s used.
            </p>
          ) : (
            <ul className="flex flex-col gap-0.5 tabular-nums">
              {preview.lines.map((l) => (
                <li key={l.bill.id}>
                  {billLabel(l.bill)} {formatPeso(l.bill.owed)} →{" "}
                  {l.left === 0 ? (
                    <strong>paid</strong>
                  ) : (
                    <>
                      <strong>{formatPeso(l.pay)} paid</strong>, {formatPeso(l.left)} left
                    </>
                  )}
                </li>
              ))}
              {preview.credit > 0 && (
                <li>{formatPeso(preview.credit)} left over → kept as credit</li>
              )}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={confirming || !preview.ok}
            className={buttonStyles({ size: "sm" })}
          >
            {confirming ? "Confirming…" : "Confirm (received in GCash)"}
          </button>
          {!rejectOpen && (
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Reject
            </button>
          )}
        </div>
      </form>

      {rejectOpen && (
        <form action={reject} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="paymentId" value={paymentId} />
          <input
            name="reason"
            required
            autoFocus
            placeholder="Why? The tenant will see this."
            aria-label="Reason for rejecting"
            className={`${inputClass} max-w-sm`}
          />
          <button
            type="submit"
            disabled={rejecting}
            className={buttonStyles({ variant: "danger", size: "sm" })}
          >
            {rejecting ? "Rejecting…" : "Reject payment"}
          </button>
          <button
            type="button"
            onClick={() => setRejectOpen(false)}
            className={buttonStyles({ variant: "ghost", size: "sm" })}
          >
            Cancel
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
