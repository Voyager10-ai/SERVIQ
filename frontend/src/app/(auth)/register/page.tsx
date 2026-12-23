import { RegisterForm } from "@/components/auth/register-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register — ServIQ",
  description: "Create your ServIQ account and start managing your restaurant.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
