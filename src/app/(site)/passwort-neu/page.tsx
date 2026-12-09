import { AuthShell } from "@/components/auth-shell";
import { NewPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Neues Passwort", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <AuthShell title="Neues Passwort festlegen">
      <NewPasswordForm token={token} />
    </AuthShell>
  );
}
