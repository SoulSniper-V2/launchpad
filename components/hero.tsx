"use client";

import { ArrowDown } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import { LaunchWindow } from "@/components/launch-window";
import { Sail } from "@/components/logo";
import { Wake } from "@/components/wake";

export function useNarrow() {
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

const H1 = "Let anyone run your repo in one click.";

export function Hero({ demoRepo }: { demoRepo: string }) {
  const narrow = useNarrow();
  const boat = useRef<HTMLAnchorElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);

  return (
    <section
      data-sea
      className="relative isolate overflow-hidden bg-sea text-sea-ink"
    >
      {/* The button is a boat. It heads away from the app it just started,
          and its wake runs back to it. */}
      <Wake
        boat={boat}
        clear={text}
        clear2={screen}
        heading={narrow ? 2.05 : Math.PI + 0.22}
        reach={narrow ? 1.6 : 0.95}
        wavelength={narrow ? 15 : 19}
        ambient={0.2}
        edge={0.2}
        pad={18}
        palette={["--sea", "--sea-mid", "--sea-foam"]}
        interactive
        launch
        className="fade -z-10"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-16 px-6 pt-32 pb-20 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:pt-40 md:pb-32">
        <div className="max-w-[34rem]">
          <div ref={text}>
            <h1 className="text-[clamp(2.6rem,5.6vw,4.4rem)] leading-[1.0] font-medium tracking-[-0.035em]">
              {H1.split(" ").map((w, i) => (
                <Fragment key={i}>
                  <span
                    className="rise inline-block"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    {w}
                  </span>{" "}
                </Fragment>
              ))}
            </h1>
            <p className="rise mt-6 max-w-[30rem] text-[17px] leading-relaxed text-sea-ink/80 [--d:320ms]">
              Put the button in your README. Whoever clicks it signs in with
              boat, and your repo is cloned, started and served on a live URL,
              in a sandbox on their own account.
            </p>
            <p className="rise mt-4 max-w-[30rem] text-[15px] leading-relaxed text-sea-ink/70 [--d:360ms]">
              The button below runs a small demo app.{" "}
              <a
                href="#button"
                className="inline-flex items-center gap-1 font-medium text-sea-ink underline decoration-sea-ink/40 underline-offset-4 transition-[text-decoration-color] hover:decoration-sea-ink"
              >
                Get the button for your repo
                <ArrowDown className="size-3.5" />
              </a>
            </p>
          </div>
          <div className="rise mt-9 [--d:400ms]">
            <a
              ref={boat}
              href={`/run?repo=${demoRepo}`}
              className="inline-flex h-13 items-center gap-3 rounded-[10px] bg-sea-ink pr-6 pl-5 text-[17px] font-medium text-sea shadow-[0_14px_34px_-14px_rgb(5_10_40/0.7)] transition-[translate,scale] duration-200 ease-out outline-offset-4 hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none"
            >
              <Sail size={12} />
              Run on boat
            </a>
          </div>
        </div>

        <div ref={screen} className="sharpen min-w-0 [--d:300ms] [--rise:28px]">
          <LaunchWindow />
        </div>
      </div>
    </section>
  );
}
