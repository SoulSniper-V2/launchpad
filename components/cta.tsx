import { CopyButton } from "@/components/button-maker";
import { RunButton } from "@/components/hero";
import { DitherSea } from "@/components/sea";

// The page ends on open water, the wake of the last launch still on it.
export function Cta({ origin, demoRepo }: { origin: string; demoRepo: string }) {
  const snippet = `[![Run on boat](${origin}/badge.svg)](${origin}/run?repo=owner/repo)`;
  return (
    <section className="relative isolate overflow-hidden bg-[#183768] text-white">
      <DitherSea
        src="/sea/calm.jpg"
        focus={[0.5, 1]}
        still={["/sea/calm-still.png", "/sea/calm-still-dark.png"]}
        interactive
        className="-z-10"
      />
      <div className="mx-auto grid min-h-[38rem] max-w-6xl items-center px-6 py-24 md:grid-cols-2 md:py-32">
        <div data-calm className="min-w-0 md:pt-16">
          <h2 className="font-display text-[clamp(2.4rem,4.6vw,3.75rem)] leading-[1.02] tracking-[-0.02em] text-balance">
            Ship the button with your next README edit.
          </h2>
          <div className="mt-9 flex max-w-[30rem] items-center gap-2 rounded-full bg-[rgb(6_14_48/0.55)] p-1.5 pl-5 ring-1 ring-white/15 backdrop-blur-md ring-inset">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-white/85">{snippet}</code>
            <CopyButton text={snippet} className="rounded-full border-transparent bg-white text-[oklch(0.3_0.12_266)] hover:bg-white/90" />
          </div>
          <RunButton href={`/run?repo=${demoRepo}`} className="mt-5" />
        </div>
      </div>
    </section>
  );
}
