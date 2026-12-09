"use client";
import { createContext, useActionState, useContext, useEffect, useRef, startTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string>; redirect?: string } | null;
type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const Ctx = createContext<{ state: ActionState; pending: boolean }>({ state: null, pending: false });

/**
 * Formular für Server Actions mit Feldfehlern.
 * Eingaben bleiben bei Validierungsfehlern erhalten (kein automatisches Zurücksetzen).
 */
export function ActionForm({ action, children, className = "", encType }: { action: Action; children: React.ReactNode; className?: string; encType?: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.redirect) router.push(state.redirect);
    else if (state?.ok) router.refresh();
    if (state?.errors && ref.current) {
      const first = Object.keys(state.errors)[0];
      const el = ref.current.querySelector<HTMLElement>(`[name="${first}"]`);
      el?.focus();
    }
  }, [state, router]);
  return (
    <Ctx.Provider value={{ state, pending }}>
      <form
        ref={ref}
        className={className}
        encType={encType}
        noValidate={false}
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return; // Doppelte Übermittlung verhindern
          const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => formAction(fd));
        }}
      >
        <FormMessage />
        {children}
      </form>
    </Ctx.Provider>
  );
}

function FormMessage() {
  const { state } = useContext(Ctx);
  if (!state) return null;
  if (state.ok && state.message)
    return <p className="mb-4 rounded-xl bg-good-bg p-3 text-sm font-medium text-good" role="status">{state.message}</p>;
  if (!state.ok && (state.message || state.errors))
    return (
      <div className="mb-4 rounded-xl bg-danger-bg p-3 text-sm text-danger" role="alert">
        <p className="font-semibold">{state.message ?? "Bitte prüfe die markierten Angaben."}</p>
      </div>
    );
  return null;
}

export function FieldError({ name }: { name: string }) {
  const { state } = useContext(Ctx);
  const m = state?.errors?.[name];
  return m ? <p className="mt-1 text-sm text-danger" role="alert">{m}</p> : null;
}

export function SubmitButton({ children, className = "btn btn-primary", name, value }: { children: React.ReactNode; className?: string; name?: string; value?: string }) {
  const { pending } = useContext(Ctx);
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending} name={name} value={value}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
