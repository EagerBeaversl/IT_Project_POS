import * as React from "react";
import { Link } from "wouter";

// Shared dark two-panel frame for the sign-in and sign-up pages (approved FreetownPOS sign-in design).
const TILES = ["tile-1", "tile-2", "tile-3", "tile-4", "tile-5", "tile-6", "tile-7", "tile-8"];

export const fieldClass =
  "h-12 w-full rounded-md border border-[#222831] bg-[#0B0D12] px-4 text-[15px] text-[#F3F5F9] " +
  "placeholder:text-[#5B6370] outline-none transition-colors focus:border-[#c6f432]";
export const labelClass = "text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9AA3AF]";
export const buttonClass =
  "mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#c6f432] text-[14px] " +
  "font-bold uppercase tracking-[0.08em] text-black transition-opacity hover:opacity-90 disabled:opacity-40";

export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-black text-[#F3F5F9] lg:grid-cols-[1.2fr_1fr]">
      <aside className="flex flex-col justify-between gap-10 bg-black p-8 lg:p-12">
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
