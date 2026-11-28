import * as React from "react";
import { Link, Redirect } from "wouter";
import { useLogin, useMe, useSetupOwner, useSetupStatus } from "../queries/auth";
import { ErrorText, Spinner, Skeleton } from "../components/ui/kit";
import { getToken } from "../lib/session";

// Sign-in follows the approved FreetownPOS sign-in design: dark two-panel layout,
// "SELL. COUNT. KNOW." headline, product tiles, username and 4-digit PIN, OPEN TILL.
const TILES = ["tile-1", "tile-2", "tile-3", "tile-4", "tile-5", "tile-6", "tile-7", "tile-8"];

const fieldClass =
  "h-12 w-full rounded-md border border-[#222831] bg-[#0B0D12] px-4 text-[15px] text-[#F3F5F9] " +
  "placeholder:text-[#5B6370] outline-none transition-colors focus:border-[#c6f432]";
const labelClass = "text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9AA3AF]";
const buttonClass =
  "mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#c6f432] text-[14px] " +
  "font-bold uppercase tracking-[0.08em] text-black transition-opacity hover:opacity-90 disabled:opacity-40";

export default function LoginPage() {
  const me = useMe();
  const status = useSetupStatus();

  // Signed in already: go straight to the till.
  if (getToken() && me.data) return <Redirect to="/sales" />;

  return (
    <Frame>
      {status.isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : status.data?.needsSetup ? (
        <SetupForm />
      ) : (
        <SignInForm />
      )}
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#05070B] text-[#F3F5F9] lg:grid-cols-[1.2fr_1fr]">
      <aside className="flex flex-col justify-between gap-10 p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold uppercase tracking-[0.32em] text-[#c6f432]">FreetownPOS</span>
          <Link to="/" className="text-[12px] text-[#9AA3AF] underline underline-offset-4 hover:text-[#F3F5F9]">About</Link>
        </div>
        <div className="flex flex-col gap-6">
          <h1 className="text-[56px] font-black leading-[0.95] tracking-[-0.02em] lg:text-[72px]">
            SELL.<br />COUNT.<br /><span className="text-[#c6f432]">KNOW.</span>
          </h1>
          <p className="max-w-[420px] text-[15px] leading-relaxed text-[#A7AEB8]">
            Point of sale and stock control built for Sierra Leonean shops. Works offline, in Leones.
          </p>
        </div>
        <div className="grid max-w-[480px] grid-cols-4 gap-2" aria-hidden="true">
          {TILES.map((t) => (
            <img key={t} src={`/images/login/${t}.png`} alt="" className="aspect-square w-full rounded-md object-cover" />
          ))}
        </div>
      </aside>
      <main className="fp-reveal flex items-center justify-center bg-[#0B0D12] px-6 py-12 lg:border-l lg:border-[#161a21]">
        <div className="w-full max-w-[360px]">{children}</div>
      </main>
    </div>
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
    </>
  );
}

function SetupForm() {
  const setup = useSetupOwner();
  const [fullName, setFullName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const busy = setup.isPending;
  const pinOk = /^\d{4}$/.test(pin);
  const mismatch = confirm.length > 0 && confirm !== pin;
  const valid = fullName.trim().length >= 2 && username.trim().length >= 3 && pinOk && pin === confirm;

  return (
    <>
      <h2 className="text-[30px] font-black uppercase tracking-[-0.01em]">Set up</h2>
      <p className="mt-1 text-[14px] text-[#9AA3AF]">Create the owner account. This is the first run, so no default PIN is set.</p>
      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !valid) return;
          setup.mutate({ fullName: fullName.trim(), username: username.trim(), pin });
        }}
      >
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Owner full name</span>
          <input aria-label="Full name" className={fieldClass} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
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
          <span className="text-[12px] text-[#7D8592]">At least 3 characters. Letters and numbers.</span>
        </label>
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
            autoComplete="new-password"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Confirm PIN</span>
          <input
            aria-label="Confirm PIN"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            className={fieldClass}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </label>
        {mismatch && <p className="text-[13px] text-[#FF7B7B]">The PINs do not match.</p>}
        <ErrorText error={setup.error} />
        <button type="submit" className={buttonClass} disabled={busy || !valid}>
          {busy ? (
            <>
              <Spinner /> Creating
            </>
          ) : (
            "Create owner and open till"
          )}
        </button>
      </form>
    </>
  );
}
