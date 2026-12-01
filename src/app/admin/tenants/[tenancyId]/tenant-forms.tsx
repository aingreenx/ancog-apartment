"use client";

import { useActionState, useState } from "react";
import { generateTempPassword } from "@/lib/admin/move-in";
import { Field, buttonClass, inputClass, secondaryButtonClass } from "@/components/form";
import {
  addCharge,
  addOccupant,
  resetPassword,
  updateMeterSerial,
  updateProfile,
  type FormResult,
} from "./actions";

function Message({ state }: { state: FormResult }) {
  if (state.status === "error") {
    return (
      <p role="alert" className="text-sm text-red-700 dark:text-red-400">
        {state.error}
      </p>
    );
  }
  if (state.status === "done" && state.message) {
    return (
      <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
        {state.message}
      </p>
    );
  }
  return null;
}

export function ProfileForm(props: {
  tenancyId: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  phone1: string;
  phone2: string;
  address: string;
  startDate: string;
  dueDay: number;
}) {
  const [state, action, pending] = useActionState<FormResult, FormData>(updateProfile, {
    status: "idle",
  });
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="tenancyId" value={props.tenancyId} />
      <input type="hidden" name="tenantId" value={props.tenantId} />
      <Field label="First name" htmlFor="firstName">
        <input
          id="firstName"
          name="firstName"
          required
          defaultValue={props.firstName}
          className={inputClass}
        />
      </Field>
      <Field label="Last name" htmlFor="lastName">
        <input
          id="lastName"
          name="lastName"
          required
          defaultValue={props.lastName}
          className={inputClass}
        />
      </Field>
      <Field label="Phone 1" htmlFor="phone1">
        <input
          id="phone1"
          name="phone1"
          type="tel"
          required
          defaultValue={props.phone1}
          className={inputClass}
        />
      </Field>
      <Field label="Phone 2" htmlFor="phone2">
        <input
          id="phone2"
          name="phone2"
          type="tel"
          defaultValue={props.phone2}
          className={inputClass}
        />
      </Field>
      <Field label="Address" htmlFor="address" className="sm:col-span-2">
        <input id="address" name="address" defaultValue={props.address} className={inputClass} />
      </Field>
      <Field label="Move-in date" htmlFor="startDate">
        <input
          id="startDate"
          name="startDate"
          type="date"
          required
          defaultValue={props.startDate}
          className={inputClass}
        />
      </Field>
      <Field label="Due day" htmlFor="dueDay" hint="29–31 move to the last day of shorter months.">
        <input
          id="dueDay"
          name="dueDay"
          type="number"
          min={1}
          max={31}
          required
          defaultValue={props.dueDay}
          className={inputClass}
        />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save profile"}
        </button>
        <Message state={state} />
      </div>
    </form>
  );
}

export function OccupantForm({ tenancyId }: { tenancyId: string }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(addOccupant, {
    status: "idle",
  });
  return (
    <form
      action={action}
      key={state.status === "done" ? state.key : "f"}
      className="flex flex-wrap gap-2"
    >
      <input type="hidden" name="tenancyId" value={tenancyId} />
      <input
        name="name"
        required
        placeholder="Name"
        aria-label="Occupant name"
        className={`${inputClass} max-w-48`}
      />
      <input
        name="phone"
        type="tel"
        placeholder="Phone (optional)"
        aria-label="Occupant phone"
        className={`${inputClass} max-w-48`}
      />
      <button type="submit" disabled={pending} className={secondaryButtonClass}>
        Add occupant
      </button>
      <Message state={state} />
    </form>
  );
}

export function ChargeForm({ tenancyId, today }: { tenancyId: string; today: string }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(addCharge, {
    status: "idle",
  });
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem_9rem]">
      <input type="hidden" name="tenancyId" value={tenancyId} />
      <Field label="Description" htmlFor="description">
        <input
          id="description"
          name="description"
          required
          placeholder="e.g. Replacement key"
          className={inputClass}
        />
      </Field>
      <Field label="Amount (₱)" htmlFor="chargeAmount">
        <input
          id="chargeAmount"
          name="amount"
          inputMode="decimal"
          required
          className={inputClass}
        />
      </Field>
      <Field label="Due date" htmlFor="dueDate">
        <input
          id="dueDate"
          name="dueDate"
          type="date"
          required
          defaultValue={today}
          className={inputClass}
        />
      </Field>
      <Field label="Type" htmlFor="chargeType">
        <select id="chargeType" name="type" className={inputClass}>
          <option value="custom">Custom</option>
          <option value="deduction">Deduction</option>
        </select>
      </Field>
      <div className="flex items-center gap-3 sm:col-span-4">
        <button type="submit" disabled={pending} className={secondaryButtonClass}>
          {pending ? "Adding…" : "Add charge"}
        </button>
        <Message state={state} />
      </div>
    </form>
  );
}

const randomInt = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max;

/**
 * "Reset password" opens an inline form: a suggested temporary password (editable),
 * New suggestion, Show/Hide, then "Set temporary password". After saving, the password
 * is shown once with a Copy button. Renders the button and the panel as two siblings so
 * a list can keep the buttons in one column and the panel full width below the row.
 */
export function ResetPasswordForm({
  profileId,
  username,
  buttonClassName = "",
  panelClassName = "",
}: {
  profileId: string;
  username: string;
  buttonClassName?: string;
  panelClassName?: string;
}) {
  const [state, action, pending] = useActionState<FormResult, FormData>(resetPassword, {
    status: "idle",
  });
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shownKey, setShownKey] = useState<number | undefined>(undefined);
  const panelId = `reset-${profileId}`;
  const fieldId = `reset-password-${profileId}`;
  const tooShort = password.length < 8;

  // A fresh result (not one already dismissed) is shown in place of the form.
  const result = state.status === "done" && state.key !== shownKey ? state : null;

  function openForm() {
    setPassword(generateTempPassword(randomInt));
    setShow(true);
    setCopied(false);
    setShownKey(state.status === "done" ? state.key : undefined);
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openForm}
        aria-expanded={open && !result}
        aria-controls={panelId}
        className={`${secondaryButtonClass} ${buttonClassName}`}
      >
        Reset password
      </button>

      {result && result.message ? (
        <div
          role="status"
          className={`flex flex-col gap-2 rounded-control bg-sage/60 px-4 py-3 text-sm dark:bg-emerald-950 ${panelClassName}`}
        >
          <p>
            New temporary password for <span className="font-mono">{username}</span>:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <strong className="font-mono text-lg">{result.message}</strong>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(result.message!).catch(() => null);
                setCopied(true);
              }}
              className={secondaryButtonClass}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-zinc-700 dark:text-zinc-300">They must change it when they sign in.</p>
        </div>
      ) : (
        open && (
          <form
            id={panelId}
            action={action}
            className={`flex flex-col gap-3 rounded-control bg-zinc-100 px-4 py-3 dark:bg-zinc-800 ${panelClassName}`}
          >
            <input type="hidden" name="profileId" value={profileId} />
            <div className="flex flex-col gap-1">
              <label htmlFor={fieldId} className="text-sm font-bold">
                Temporary password for <span className="font-mono">{username}</span>
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative w-full sm:max-w-[22rem]">
                  <input
                    id={fieldId}
                    name="password"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    minLength={8}
                    maxLength={72}
                    required
                    aria-describedby={`${fieldId}-rule`}
                    className={`${inputClass} pr-16 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-pressed={show}
                    aria-controls={fieldId}
                    className="absolute inset-y-0 right-0 flex min-w-tap items-center justify-center px-3 text-sm font-bold text-zinc-700 underline decoration-zinc-900/30 underline-offset-4 dark:text-zinc-300"
                  >
                    {show ? "Hide" : "Show"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPassword(generateTempPassword(randomInt))}
                  className={`${secondaryButtonClass} self-start sm:self-auto`}
                >
                  New suggestion
                </button>
              </div>
              <p
                id={`${fieldId}-rule`}
                className={`text-sm ${tooShort ? "font-semibold text-red-700 dark:text-red-400" : "text-zinc-600 dark:text-zinc-400"}`}
              >
                At least 8 characters.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={pending || tooShort} className={buttonClass}>
                {pending ? "Saving…" : "Set temporary password"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={`${secondaryButtonClass} border-transparent`}
              >
                Cancel
              </button>
            </div>
            {state.status === "error" && <Message state={state} />}
          </form>
        )
      )}
    </>
  );
}

export function MeterSerialForm({ roomId, serial }: { roomId: string; serial: string | null }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(updateMeterSerial, {
    status: "idle",
  });
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="roomId" value={roomId} />
      <Field label="Meter serial (optional)" htmlFor={`serial-${roomId}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            id={`serial-${roomId}`}
            name="meterSerial"
            defaultValue={serial ?? ""}
            maxLength={40}
            autoCapitalize="characters"
            placeholder="The number printed on the meter"
            className={`${inputClass} font-mono sm:max-w-[20rem]`}
          />
          <button
            type="submit"
            disabled={pending}
            className={`${secondaryButtonClass} self-start sm:self-auto`}
          >
            {pending ? "Saving…" : "Save serial"}
          </button>
        </div>
      </Field>
      <Message state={state} />
    </form>
  );
}
