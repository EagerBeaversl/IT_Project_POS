import * as React from "react";
import { Link, Redirect } from "wouter";
import { useLogin, useMe } from "../queries/auth";
import { ErrorText, Spinner } from "../components/ui/kit";
import { getToken } from "../lib/session";
import { AuthFrame, buttonClass, fieldClass, labelClass } from "../components/auth-frame";

export default function LoginPage() {
  const me = useMe();

  // Signed in already: go straight to the till.
  if (getToken() && me.data) return <Redirect to="/sales" />;

  return (
    <AuthFrame>
      <SignInForm />
    </AuthFrame>
  );
}

function SignInForm() {
  const login = useLogin();
  const [username, setUsername] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [usePassword, setUsePassword] = React.useState(false);
  const busy = login.isPending;
  const ready = usePassword ? Boolean(username && password) : Boolean(username && /^\d{4}$/.test(pin));

  return (
    <>
      <h2 className="text-[30px] font-black uppercase tracking-[-0.01em]">Sign in</h2>
      <p className="mt-1 text-[14px] text-[#9AA3AF]">FreetownPOS Provisions</p>
      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !ready) return;
          login.mutate(usePassword ? { username: username.trim(), password } : { username: username.trim(), pin });
        }}
      >
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Username</span>
          <input
            aria-label="Username"
            placeholder="e.g. owner"
            className={fieldClass}
            autoComplete="username"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        {usePassword ? (
          <label className="flex flex-col gap-2">
            <span className={labelClass}>Password</span>
            <input
              aria-label="Password"
              type="password"
              className={fieldClass}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        ) : (
          <label className="flex flex-col gap-2">
            <span className={labelClass}>PIN</span>
            <input
              aria-label="PIN"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              placeholder="4 digits"
              className={fieldClass}
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </label>
        )}
        <ErrorText error={login.error} />
        <button type="submit" className={buttonClass} disabled={busy || !ready}>
          {busy ? (
            <>
              <Spinner /> Opening
            </>
          ) : (
            "Open till"
          )}
        </button>
        <button
          type="button"
          className="text-[13px] text-[#9AA3AF] underline underline-offset-4 hover:text-[#F3F5F9]"
          onClick={() => setUsePassword((v) => !v)}
        >
          {usePassword ? "Use PIN instead" : "Use password instead"}
        </button>
      </form>
      <p className="mt-8 text-[13px] leading-relaxed text-[#7D8592]">
        Forgot your PIN? The owner can set a new one on the Staff page.
      </p>
      <p className="mt-4 text-[13px] text-[#9AA3AF]">
        New shop?{" "}
        <Link to="/signup" className="font-semibold text-[#c6f432] underline underline-offset-4">
          Create a shop account
        </Link>
      </p>
    </>
  );
}
