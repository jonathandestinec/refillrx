import { Suspense } from "react";
import Link from "next/link";

import AuthShell from "../components/auth-shell";
import ForgotPasswordForm from "./forgot-password-form";

type SearchParams = Promise<{ message?: string | string[] }>;

async function FormWithMessage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const message = Array.isArray(params.message) ? params.message[0] : params.message;
  return <ForgotPasswordForm initialMessage={message} />;
}

export default function ForgotPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthShell
      photo="/photos/sign-in-pouch.jpg"
      photoAlt="Hands slipping a blister pack of tablets into a blue pouch on a yellow background"
      focus="50% 40%"
      tint="#d9c6fb"
      caption="Your refill plan, messages and pickup status, in one place."
      titleId="forgot-title"
      title="Reset your password."
      lede="Enter the email you signed up with. We’ll send a link to choose a new password."
      footer={<>Remembered it? <Link href="/login">Sign in</Link></>}
    >
      <Suspense fallback={<ForgotPasswordForm />}>
        <FormWithMessage searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
