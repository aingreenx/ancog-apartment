"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { voidPayment, type VoidState } from "./actions";

/** "Void" opens a dialog asking why. Payments are never deleted, only voided. */
export function VoidPayment({ paymentId }: { paymentId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VoidState, FormData>(voidPayment, {
    status: "idle",
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-9 text-xs text-red-700 underline underline-offset-4 dark:text-red-400"
      >
        Void
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Void this payment?"
        description="Its receipt is marked VOID and the bills it paid become unpaid again. The payment stays in the records."
      >
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="paymentId" value={paymentId} />
          <Field
            label="Reason"
            htmlFor={`void-reason-${paymentId}`}
            error={state.status === "error" ? state.error : undefined}
          >
            <Input
              id={`void-reason-${paymentId}`}
              name="reason"
              required
              autoFocus
              placeholder="e.g. Recorded twice"
              aria-label="Reason for voiding"
            />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Voiding…" : "Void payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
