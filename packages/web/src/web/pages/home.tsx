import { ArrowRight, Boxes, ClipboardList, ReceiptText, Store, Monitor } from "lucide-react";
import { Link } from "wouter";
import { getToken } from "../lib/session";
import { ThemeToggleCompact } from "../components/theme-toggle";

const features = [
  { title: "Ring up a sale", problem: "A sale written by hand can be hard to trace later.", solution: "Scan or search for items, take payment and print a receipt.", Icon: ReceiptText },
  { title: "Know what to reorder", problem: "An empty shelf doesn’t tell you what’s already on order.", solution: "Compare stock on hand with open orders before deciding what to buy.", Icon: Boxes },
  { title: "Close the till", problem: "The cash in the drawer may not match the day’s sales.", solution: "Record till expenses, count cash and check the difference.", Icon: ClipboardList },
];
const steps = [
  ["Set up the shop", "Create a shop account (it becomes the owner account with its own database). Add your business details in Settings and create individual staff accounts."],
  ["Add your products", "Enter prices, opening quantities and barcodes. On a local training install, load the fictional practice shop instead."],
  ["Make your first sale", "Search or scan, add items to the cart, choose payment and save. Check the receipt and the updated stock balance."],
];

export default function HomePage() {
  const target = getToken() ? "/sales" : "/login";
  return <div className="min-h-screen bg-background">
    <header className="border-b border-border-soft"><nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Link to="/" className="flex items-center gap-3 text-base font-extrabold"><span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">F</span>FreetownPOS</Link>
      <div className="flex items-center gap-4"><a href="#quick-start" className="hidden text-sm font-semibold hover:underline md:block">Quick start</a><ThemeToggleCompact /><Link to={target} className="rounded-md border border-border px-3 py-2 text-sm font-bold">Open POS</Link></div>
    </nav></header>
    <main className="mx-auto max-w-7xl px-5 sm:px-8">
      <section className="fp-reveal grid gap-10 border-b border-border-soft py-14 sm:py-20 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16">
        <div><p className="mb-6 inline-flex items-center gap-2 border border-border-soft px-3 py-2 text-xs font-bold uppercase tracking-widest"><Store className="size-4" /> For small shops in Freetown</p>
          <h1 className="max-w-3xl text-5xl font-extrabold tracking-[-0.055em] sm:text-7xl">Run your till. <span className="block text-muted-foreground">Know your stock.</span></h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">FreetownPOS brings checkout, stock, customer credit and daily cash-up together. Use it on your counter computer without internet after local installation.</p>
          <div className="mt-8 flex flex-wrap items-center gap-5"><Link to={target} className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-bold text-accent-foreground">Open the POS <ArrowRight className="size-4" /></Link><a className="font-bold underline underline-offset-4" href="#quick-start">See how to start</a></div>
        </div>
        <div className="border border-border bg-surface p-5 sm:p-7" aria-label="Illustrated example of a sale">
          <div className="flex items-center justify-between border-b border-border-soft pb-4"><div className="flex items-center gap-2 text-sm font-bold"><Monitor className="size-4" /> At the counter</div><span className="bg-accent px-2 py-1 text-xs font-bold text-accent-foreground">EXAMPLE ONLY</span></div>
          <div className="space-y-3 py-5 tabular-nums"><p className="flex justify-between gap-3"><span>Rice 1 kg × 2</span><strong>Le 38</strong></p><p className="flex justify-between gap-3"><span>Palm oil 500 ml × 1</span><strong>Le 21</strong></p></div>
          <div className="flex items-center justify-between border-t border-border-soft py-4"><span className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">Sale total</span><strong className="text-3xl">Le 59</strong></div>
          <div className="flex gap-2 border border-border-soft px-3 py-3 text-sm"><Boxes className="size-5 shrink-0" /><span>When the sale is saved, stock is updated and a receipt is available.</span></div>
        </div>
      </section>
      <section className="border-b border-border-soft py-12 sm:py-16"><p className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">The everyday workflow</p><h2 className="mt-2 text-3xl sm:text-4xl">From the shelf to the till</h2>
        <div className="mt-7 grid gap-px border border-border-soft bg-border-soft md:grid-cols-3">{features.map(({ title, problem, solution, Icon }) => <article key={title} className="bg-surface p-5 sm:p-7"><Icon className="mb-4 size-6"/><h3 className="text-xl">{title}</h3><p className="mt-2 text-muted-foreground">{problem}</p><p className="mt-3 font-medium">{solution}</p></article>)}</div>
      </section>
      <section id="quick-start" className="scroll-mt-6 py-12 sm:py-16"><p className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">Quick start</p><h2 className="mt-2 text-3xl sm:text-4xl">Your first sale in three steps</h2>
        <ol className="mt-6 divide-y divide-border-soft border-y border-border-soft">{steps.map(([name, detail], i) => <li key={name} className="grid grid-cols-[2.2rem_1fr] items-start gap-4 py-4"><span className="grid size-8 place-items-center rounded-md bg-accent font-bold text-accent-foreground">{i + 1}</span><div><h3 className="text-lg">{name}</h3><p className="text-muted-foreground">{detail}</p></div></li>)}</ol>
        <p className="mt-6 max-w-2xl text-sm text-muted-foreground">The offline installation and hosted edition have separate databases. They don’t sync automatically. Staff should use the sign-in details provided by the shop owner.</p>
      </section>
    </main>
    <footer className="border-t border-border-soft px-5 py-6"><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 text-sm text-muted-foreground"><span>FreetownPOS · COMP318 project</span><Link to={target} className="font-bold text-foreground">Open POS</Link></div></footer>
  </div>;
}
