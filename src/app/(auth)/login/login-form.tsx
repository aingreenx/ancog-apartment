"use client";

import { startTransition, useActionState, useState } from "react";
import { signIn, type FormState } from "@/lib/auth/actions";
import { buttonClass, inputClass } from "@/components/form";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  const [showPassword, setShowPassword] = useState(false);

  // Submit through onSubmit so React doesn't clear the form after a failed sign-in:
  // the username stays, and only the password needs typing again.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(() => action(form));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="flex flex-col gap-1">
        <label htmlFor="login" className="text-sm font-bold">
          Username or email
        </label>
        <input
          id="login"
          name="login"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="room3-name-1234"
          aria-describedby="login-help"
          className={inputClass}
        />
        <p id="login-help" className="text-sm text-zinc-600 dark:text-zinc-400">
          Your username looks like room3-name-1234. It&apos;s on the paper the owner gave you.
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-bold">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${inputClass} pr-20`}
          />
          {/* Its name is "Show"/"Hide" (not "… password") so only the field is "Password". */}
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            aria-controls="password"
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex min-w-tap items-center justify-center rounded-r-control px-3 text-sm font-bold text-zinc-700 underline decoration-zinc-900/30 underline-offset-4 hover:decoration-zinc-900 dark:text-zinc-300"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
