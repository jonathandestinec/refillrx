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
      photo="/photos/sign-in.jpg"
      photoAlt="An older woman in a beaded collar sitting on a sofa at home"
      focus={{ desktop: "60% 30%", mobile: "78% 20%" }}
      eyebrow="RefillRx account"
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
