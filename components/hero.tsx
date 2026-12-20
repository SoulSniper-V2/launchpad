"use client";

import { ArrowDown } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import { Mark } from "@/components/logo";
import { ProviderSwitch } from "@/components/provider-theme";
import { Wake } from "@/components/wake";
import { cn } from "@/lib/utils";

const H1 = "Let anyone run your repo in one click.";

/**
 * The README button itself, at page size. It says whichever provider the
 * page is set to; both labels are rendered and CSS picks one, so there's no
 * flash before hydration.
 */
export function RunButton({
  size = "md",
  className,
  ...props
}: React.ComponentProps<"a"> & { size?: "md" | "lg" }) {
  return (
    <a
      className={cn(
        "inline-flex shrink-0 items-center rounded-[calc(var(--radius)+4px)] bg-primary font-semibold tracking-[-0.01em] whitespace-nowrap text-primary-foreground outline-offset-4 transition-[translate,scale,filter] duration-200 ease-out hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.97] motion-reduce:transition-none",
        "shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_14px_32px_-14px_color-mix(in_oklch,var(--primary)_75%,transparent)]",
        size === "lg" ? "h-14 gap-3 px-6 text-[20px] md:h-16 md:px-7 md:text-[23px]" : "h-11 gap-2.5 px-5 text-[15px]",
        className,
      )}
      {...props}
    >
      <Mark size={size === "lg" ? 26 : 18} />
      <span>
        Run on <span className="boat:hidden">instabox</span>
        <span className="instabox:hidden">boat</span>
      </span>
    </a>
  );
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

export function Hero({ demoRepo }: { demoRepo: string }) {
  const narrow = useNarrow();
  const boat = useRef<HTMLAnchorElement>(null);
  const text = useRef<HTMLDivElement>(null);

  return (
    <section className="relative isolate overflow-hidden">
      {/* On a phone the boat heads steeply up so its wake fans into the water below. */}
      <Wake
        boat={boat}
        clear={text}
        heading={narrow ? 0.55 : 0.3}
        reach={narrow ? 1.2 : 0.62}
        wavelength={narrow ? 15 : 19}
        ambient={0.2}
        interactive
        launch
        className="fade -z-10"
      />
      <div className="mx-auto grid max-w-6xl gap-y-16 px-6 pt-16 pb-72 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:pt-24 md:pb-[23rem]">
        <div ref={text} className="max-w-[36rem]">
          <h1 className="text-[clamp(2.75rem,7vw,4.75rem)] leading-[0.98] font-medium tracking-[-0.04em]">
            {H1.split(" ").map((w, i) => (
              <Fragment key={i}>
                <span className="rise inline-block" style={{ "--i": i } as React.CSSProperties}>
                  {w}
                </span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="rise mt-7 max-w-[32rem] text-[17px] leading-relaxed text-muted-foreground [--d:320ms]">
            Put the button in your README. Whoever clicks it signs in with instabox or boat, and your repo is cloned,
            started and served on a live URL, in a sandbox on their own account.
          </p>
          <div className="rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 [--d:400ms]">
            <a
              href="#button"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-foreground px-5 text-[15px] font-medium whitespace-nowrap text-background transition-[scale,opacity] duration-150 ease-out hover:opacity-90 active:scale-[0.97]"
            >
              Get the button
              <ArrowDown className="size-4" strokeWidth={1.75} />
            </a>
            <span className="text-[15px] text-muted-foreground">Free for you, and free for them on instabox.</span>
          </div>
        </div>

        <div className="sharpen flex flex-col items-end justify-end gap-4 [--d:520ms] [--rise:16px] md:pb-1">
          <ProviderSwitch label="Which sandbox the button uses" />
          <RunButton ref={boat} href={`/run?repo=${demoRepo}`} size="lg" aria-label="Try it with a small demo app" />
        </div>
      </div>
    </section>
  );
}
