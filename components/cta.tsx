"use client";

import { useRef } from "react";

import { CopyButton } from "@/components/button-maker";
import { BoatButton } from "@/components/hero";
import { Wake } from "@/components/wake";

// The page ends the way it starts: the button out on the water, its wake behind it.
export function Cta({ origin, demoRepo }: { origin: string; demoRepo: string }) {
  const boat = useRef<HTMLAnchorElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const snippet = `[![Run on boat](${origin}/badge.svg)](${origin}/run?repo=owner/repo)`;
  return (
    <section className="relative isolate overflow-hidden border-t">
      <Wake boat={boat} clear={text} heading={0.1} reach={0.24} ambient={0.14} intensity={0.85} edge={0.2} pad={32} interactive className="-z-10" />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-24 md:grid-cols-[minmax(0,1fr)_auto] md:py-36">
        <div ref={text} className="min-w-0 max-w-[30rem]">
          <h2 className="text-[clamp(2rem,4vw,3rem)] leading-[1.04] font-medium tracking-[-0.035em]">
            Ship the button with your next README edit.
          </h2>
          <div className="mt-8 flex items-center gap-2 rounded-[12px] border bg-card p-1.5 pl-4 shadow-xs">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-muted-foreground">{snippet}</code>
            <CopyButton text={snippet} />
          </div>
        </div>
        <div className="flex justify-end">
          <BoatButton ref={boat} href={`/run?repo=${demoRepo}`} aria-label="Run on boat: try it with a small demo app" />
        </div>
      </div>
    </section>
  );
}
