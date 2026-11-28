import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Link, Redirect } from "wouter";
import { useLogin, useMe, useSetupOwner, useSetupStatus } from "../queries/auth";
import { Button, Field, inputClass, ErrorText, Spinner, Skeleton } from "../components/ui/kit";
import { ThemeToggleCompact } from "../components/theme-toggle";
import { getToken } from "../lib/session";

export default function LoginPage() {
  const me = useMe();
  const status = useSetupStatus();

  // Signed in already: go straight to the till.
  if (getToken() && me.data) return <Redirect to="/sales" />;

  return (
    <Shell>
      {status.isLoading ? (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : status.data?.needsSetup ? (
        <SetupForm />
      ) : (
        <SignInForm />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex items-center justify-between p-5">
        <Link to="/" className="text-sm font-bold underline underline-offset-4">About FreetownPOS</Link>
        <ThemeToggleCompact />
      </div>
      <div className="fp-reveal flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 grid size-11 place-items-center rounded-xl bg-accent text-base font-bold text-accent-foreground">F</div>
            <h1 className="text-[22px] font-bold tracking-[-0.02em]">FreetownPOS</h1>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function SignInForm() {
  const login = useLogin();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const busy = login.isPending;

  return (
    <>
      <p className="mb-5 text-center text-sm text-muted-foreground">Sign in with your account.</p>
      <form
        className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !username || !password) return;
          login.mutate({ username, password });
        }}
      >
        <Field label="Username">
          <input aria-label="Username" className={inputClass} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label="Password">
          <input
            aria-label="Password"
            className={inputClass}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ErrorText error={login.error} />
        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy || !username || !password}>
          {busy ? (
            <>
              <Spinner /> Signing in
            </>
          ) : (
            <>
              Sign in <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </>
  );
}

function SetupForm() {
  const setup = useSetupOwner();
  const [fullName, setFullName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const busy = setup.isPending;
  const mismatch = confirm.length > 0 && confirm !== password;
  const valid = fullName.trim().length >= 2 && username.trim().length >= 3 && password.length >= 8 && password === confirm;

  return (
    <>
      <p className="mb-5 text-center text-sm text-muted-foreground">
        Create the owner account. You will use it to add cashiers and products.
      </p>
      <form
        className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !valid) return;
          setup.mutate({ fullName: fullName.trim(), username: username.trim(), password });
        }}
      >
        <Field label="Full name">
          <input aria-label="Full name" className={inputClass} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Username" hint="At least 3 characters. Letters and numbers.">
          <input aria-label="Username" className={inputClass} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input
            aria-label="Password"
            className={inputClass}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Confirm password">
          <input
            aria-label="Confirm password"
            className={inputClass}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        {mismatch && <p className="text-[13px] text-danger">The passwords do not match.</p>}
        <ErrorText error={setup.error} />
        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy || !valid}>
          {busy ? (
            <>
              <Spinner /> Creating account
            </>
          ) : (
            <>
              Create owner account <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </>
  );
}
