import Link from "next/link";

import AuthShell from "../components/auth-shell";
import SignUpForm from "./sign-up-form";

export default function SignUpPage() {
  return (
    <AuthShell
      photo="/photos/sign-up-lilac.jpg"
      photoAlt="A woman in a yellow top checking her phone against a lilac wall"
      focus="50% 30%"
      tint="#d9c6fb"
      caption="Register your refill plan once. Mani prepares each refill."
      titleId="signup-title"
      title="Keep the next refill within reach."
      lede="Create a patient account to register a plan and stay connected to Mani."
      footer={<>Already have an account? <Link href="/login">Sign in</Link></>}
    >
      <SignUpForm />
    </AuthShell>
  );
}
