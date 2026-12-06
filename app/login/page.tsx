import { Suspense } from "react";
import Link from "next/link";

import AuthShell from "../components/auth-shell";
import LoginForm from "./login-form";

type LoginSearchParams = Promise<{ message?: string | string[] }>;

async function LoginFormWithMessage({ searchParams }: { searchParams: LoginSearchParams }) {
  const params = await searchParams;
  const message = Array.isArray(params.message) ? params.message[0] : params.message;

  return <LoginForm initialMessage={message} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  return (
    <AuthShell
      photo="/photos/sign-in-pouch.jpg"
      photoAlt="Hands slipping a blister pack of tablets into a blue pouch on a yellow background"
      focus="50% 40%"
      tint="#d9c6fb"
      caption="Your refill plan, messages and pickup status, in one place."
      titleId="login-title"
      title="Welcome back."
      lede="Sign in to see your refill plan, messages and pickup status."
      footer={<>New to RefillRx? <Link href="/sign-up">Create an account</Link></>}
    >
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithMessage searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
