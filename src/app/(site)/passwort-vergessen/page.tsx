import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "@/components/auth-forms";

export const metadata = { title: "Passwort vergessen", robots: { index: false } };
export default function Page() {
  return (
    <AuthShell title="Passwort vergessen?" sub="Wir schicken dir einen Link, mit dem du ein neues Passwort setzen kannst.">
      <ForgotForm />
    </AuthShell>
  );
}
