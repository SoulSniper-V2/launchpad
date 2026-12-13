import Image from "next/image";
import { Fragment } from "react";

import { LaunchWindow } from "@/components/launch-window";
import { Sail } from "@/components/logo";
import wake from "@/public/sea/wake.jpg";

const H1 = "Let anyone run your repo in one click.";

export function RunButton({ href, className }: { href: string; className?: string }) {
  return (
    <a
      href={href}
      className={`inline-flex h-12 items-center gap-3 rounded-full bg-white pr-6 pl-5 text-[16px] font-medium text-[oklch(0.3_0.12_266)] shadow-[0_18px_40px_-16px_rgb(2_8_40/0.8)] transition-[translate,scale,background-color] duration-200 ease-out outline-offset-4 hover:-translate-y-0.5 hover:bg-[oklch(0.97_0.01_266)] active:scale-[0.97] motion-reduce:transition-none ${className ?? ""}`}
    >
      <Sail size={11} />
      Run on boat
    </a>
  );
}

export function Hero({ demoRepo }: { demoRepo: string }) {
  return (
    <section data-sea className="relative isolate bg-[#183768] text-white">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Image
          src={wake}
          alt=""
          priority
          placeholder="blur"
          sizes="100vw"
          className="fade size-full object-cover object-[80%_30%] md:object-[70%_40%]"
        />
        {/* Only enough shade at the top for the nav and headline to read. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(8_16_52/0.5),rgb(8_16_52/0.15)_45%,rgb(8_16_52/0.35))] md:bg-[linear-gradient(180deg,rgb(8_16_52/0.4),rgb(8_16_52/0)_30%),linear-gradient(90deg,rgb(8_16_52/0.6),rgb(8_16_52/0.25)_42%,rgb(8_16_52/0)_62%)]" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-14 px-6 pt-32 pb-20 md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] md:pt-40 md:pb-24">
        <div>
          <h1 className="font-display max-w-[12ch] text-[clamp(2.9rem,5.8vw,5rem)] leading-[0.98] tracking-[-0.025em] text-balance">
            {H1.split(" ").map((w, i) => (
              <Fragment key={i}>
                <span className="rise inline-block" style={{ "--i": i } as React.CSSProperties}>
                  {w}
                </span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="rise mt-7 max-w-[29rem] text-[18px] leading-relaxed text-white/90 [--d:320ms]">
            Put the button in your README. Whoever clicks it signs in with boat, and your repo is cloned, started and
            served on a live URL, in a sandbox on their own account.
          </p>
          <div className="rise mt-9 flex items-center gap-6 [--d:400ms]">
            <RunButton href={`/run?repo=${demoRepo}`} />
            <a
              href="#button"
              className="text-[15px] font-medium text-white/90 underline decoration-white/40 underline-offset-[5px] transition-[text-decoration-color] duration-150 hover:decoration-white"
            >
              Get the button
            </a>
          </div>
        </div>

        {/* The app it started rides in the boat's wake. */}
        <div className="sharpen min-w-0 [--d:300ms] [--rise:32px] md:pt-[13.5rem]">
          <LaunchWindow />
        </div>
      </div>
    </section>
  );
}
