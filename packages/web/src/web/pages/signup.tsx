import * as React from "react";
import { Link, Redirect } from "wouter";
import { useMe, useSignUp } from "../queries/auth";
import { ErrorText, Spinner } from "../components/ui/kit";
import { getToken } from "../lib/session";
import { AuthFrame, buttonClass, fieldClass, labelClass } from "../components/auth-frame";

// Anyone can open a shop. The signer becomes the owner of a shop with its own database.
export default function SignUpPage() {
  const me = useMe();
  if (getToken() && me.data) return <Redirect to="/sales" />;

  return (
    <AuthFrame>
      <SignUpForm />
    </AuthFrame>
  );
}

function SignUpForm() {
  const signUp = useSignUp();
  const [shopName, setShopName] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [password, setPassword] = React.useState("");
  const busy = signUp.isPending;
  const pinOk = /^\d{4}$/.test(pin);
  const mismatch = confirm.length > 0 && confirm !== pin;
  const passwordOk = password.length === 0 || password.length >= 6;
  const valid =
    shopName.trim().length >= 2 &&
    fullName.trim().length >= 2 &&
    username.trim().length >= 3 &&
    pinOk &&
    pin === confirm &&
    passwordOk;

  return (
    <>
      <h2 className="text-[30px] font-black uppercase tracking-[-0.01em]">Open a shop</h2>
      <p className="mt-1 text-[14px] text-[#9AA3AF]">You become the owner. Your shop gets its own separate database.</p>
      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !valid) return;
          signUp.mutate({
            shopName: shopName.trim(),
            fullName: fullName.trim(),
            username: username.trim(),
            pin,
            ...(password ? { password } : {}),
          });
        }}
      >
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Shop name</span>
          <input aria-label="Shop name" placeholder="e.g. Kroo Bay Provisions" className={fieldClass} value={shopName} onChange={(e) => setShopName(e.target.value)} />
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Your full name</span>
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
          <span className="text-[12px] text-[#7D8592]">At least 3 characters. Unique across all shops.</span>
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
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Password (optional)</span>
          <input
            aria-label="Password"
            type="password"
            className={fieldClass}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="text-[12px] text-[#7D8592]">Leave blank to sign in with your PIN only. If set, at least 6 characters.</span>
        </label>
        {!passwordOk && <p className="text-[13px] text-[#FF7B7B]">The password must be at least 6 characters.</p>}
        <ErrorText error={signUp.error} />
        <button type="submit" className={buttonClass} disabled={busy || !valid}>
          {busy ? (
            <>
              <Spinner /> Creating shop
            </>
          ) : (
            "Create shop and open till"
          )}
        </button>
      </form>
      <p className="mt-8 text-[13px] text-[#9AA3AF]">
        Already have a shop?{" "}
        <Link to="/login" className="font-semibold text-[#c6f432] underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
