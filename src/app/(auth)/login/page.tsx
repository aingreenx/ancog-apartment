import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/dal";
import { homeFor } from "@/lib/auth/login-id";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

async function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const user = await getSessionUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : homeFor(user.role));

  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <>
      <div>
        <h1 className="text-3xl">Sign in</h1>
        <p className="mt-1 text-zinc-700 dark:text-zinc-300">
          For tenants and the owner. See your bills, payments and receipts.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Login searchParams={props.searchParams} />
      </Suspense>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Forgot your password? Ask the owner to give you a new one.
      </p>
    </>
  );
}
