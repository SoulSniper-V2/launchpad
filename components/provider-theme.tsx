"use client";

import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

export type ProviderTheme = "instabox" | "boat";


const read = (): ProviderTheme =>
  document.documentElement.getAttribute("data-theme") === "boat" ? "boat" : "instabox";

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

export function useProviderTheme(): ProviderTheme {
  return useSyncExternalStore(subscribe, read, () => "instabox");
}

let settle = 0;
/** Switches the page to one provider's look; `remember` keeps it for next time. */
export function setProviderTheme(p: ProviderTheme, remember = true) {
  const html = document.documentElement;
  if (html.getAttribute("data-theme") !== p) {
    html.classList.add("theming");
    html.setAttribute("data-theme", p);
    window.clearTimeout(settle);
    settle = window.setTimeout(() => html.classList.remove("theming"), 320);
  }
  if (remember) {
    try {
      localStorage.setItem("provider", p);
    } catch {}
  }
}

const OPTIONS: { value: ProviderTheme; label: string }[] = [
  { value: "instabox", label: "instabox" },
  { value: "boat", label: "boat" },
];

/** Two-way switch between the providers. The whole page follows it. */
export function ProviderSwitch({ className, label = "Sandbox" }: { className?: string; label?: string }) {
  const theme = useProviderTheme();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("relative inline-grid grid-cols-2 rounded-[calc(var(--radius)+4px)] border bg-card/80 p-1 text-[14px] backdrop-blur-sm", className)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-[var(--radius)] bg-secondary shadow-[inset_0_0_0_1px_var(--border)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none",
          theme === "boat" && "translate-x-full",
        )}
      />
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={theme === o.value}
          onClick={() => setProviderTheme(o.value)}
          className={cn(
            "relative z-10 h-8 rounded-[var(--radius)] px-4 font-medium whitespace-nowrap transition-[color,scale] duration-200 ease-out active:scale-[0.97]",
            theme === o.value ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
