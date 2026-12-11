import type { Metadata } from "next";
import { AuthForm } from "../_components/auth-form";

export const metadata: Metadata = { title: "Iniciar Sesión" };

export default function AuthPage() {
  return <AuthForm />;
}
