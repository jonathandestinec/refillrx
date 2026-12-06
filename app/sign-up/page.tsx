import Link from "next/link";

import AuthShell from "../components/auth-shell";
import SignUpForm from "./sign-up-form";

export default function SignUpPage() {
  return (
    <AuthShell
      photo="/photos/sign-up.jpg"
      photoAlt="A young woman relaxing on a grey sofa, smiling"
      focus={{ desktop: "30% 40%", mobile: "22% 30%" }}
      eyebrow="Start your refill routine"
      titleId="signup-title"
      title="Keep the next refill within reach."
      lede="Create a patient account to register a plan and stay connected to Mani."
      footer={<>Already have an account? <Link href="/login">Sign in</Link></>}
    >
      <SignUpForm />
    </AuthShell>
  );
}
