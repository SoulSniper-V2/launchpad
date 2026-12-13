"use client";

import { useRef } from "react";

import { CopyButton } from "@/components/button-maker";
import { useNarrow } from "@/components/hero";
import { Sail } from "@/components/logo";
import { Wake } from "@/components/wake";

// The page ends where it started: on the water, with the button as the boat.
export function Cta({
  origin,
  demoRepo,
}: {
  origin: string;
  demoRepo: string;
}) {
  const narrow = useNarrow();
  const boat = useRef<HTMLAnchorElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const snippet = `[![Run on boat](${origin}/badge.svg)](${origin}/run?repo=owner/repo)`;
  return (
    <section className="relative isolate overflow-hidden bg-sea text-sea-ink">
      <Wake
        boat={boat}
        clear={text}
        heading={narrow ? 2.1 : Math.PI - 0.12}
        reach={narrow ? 1.4 : 0.8}
        ambient={0.3}
        edge={0.08}
        pad={16}
        palette={["--sea", "--sea-mid", "--sea-foam"]}
        className="-z-10"
      />
      <div className="mx-auto max-w-6xl px-6 pt-24 pb-40 md:pt-28 md:pb-32">
        <div className="max-w-[30rem]">
          <div ref={text}>
            <h2 className="text-[clamp(2.2rem,4.4vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.03em]">
              Ship the button with your next README edit.
            </h2>
            <div className="mt-8 flex items-center gap-2 rounded-xl bg-sea-ink/10 p-1.5 pl-4 ring-1 ring-sea-ink/20 ring-inset">
              <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-sea-ink/90">
                {snippet}
              </code>
              <CopyButton
                text={snippet}
                className="border-transparent bg-sea-ink text-sea hover:bg-sea-ink/90"
              />
            </div>
          </div>
          <a
            ref={boat}
            href={`/run?repo=${demoRepo}`}
            className="mt-6 inline-flex h-13 items-center gap-3 rounded-[10px] bg-sea-ink pr-6 pl-5 text-[17px] font-medium text-sea shadow-[0_14px_34px_-14px_rgb(5_10_40/0.7)] transition-[translate,scale] duration-200 ease-out outline-offset-4 hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none"
          >
            <Sail size={12} />
            Run on boat
          </a>
        </div>
      </div>
    </section>
  );
}
