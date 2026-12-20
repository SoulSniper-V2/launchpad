import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";
import { Logo, Mark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PROVIDER_THEME_SCRIPT, THEME_SCRIPT } from "@/lib/theme-scripts";
import { appUrl } from "@/lib/config";
import { cn } from "@/lib/utils";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "Launchpad: a one-click run button for READMEs and pull requests", template: "%s · Launchpad" },
  description:
    "A one-click run button for READMEs and pull requests. Whoever clicks it gets your repo, or the exact commit of a PR, running live in a sandbox on their own instabox or boat account.",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "Launchpad",
    description: "Let anyone run your repo, or any pull request, in one click, in a sandbox on their own account.",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Launchpad", creator: "@be_arsh" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafb" },
    { media: "(prefers-color-scheme: dark)", color: "#161616" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={cn(sans.variable, mono.variable, "font-sans")}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${PROVIDER_THEME_SCRIPT}` }} />
      </head>
      <body className="flex min-h-svh flex-col">
        <header className="relative z-20">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Logo />
            <nav className="flex items-center gap-1 text-sm">
              <a className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block" href="/#how">
                How it works
              </a>
              <a className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block" href="/#prs">
                Pull requests
              </a>
              <a className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block" href="/#access">
                Permissions
              </a>
              <a className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground" href="https://github.com/SoulSniper-V2/launchpad">
                GitHub
              </a>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-foreground"><Mark size={18} /></span>
              <span>
                Made by <a className="text-foreground underline-offset-4 hover:underline" href="https://x.com/be_arsh">@be_arsh</a>. Runs on{" "}
                <a className="text-foreground underline-offset-4 hover:underline" href="https://instabox.sh">instabox</a> and{" "}
                <a className="text-foreground underline-offset-4 hover:underline" href="https://boat.dev">boat</a>; not made by either.
              </span>
            </div>
            <a className="underline-offset-4 hover:text-foreground hover:underline" href="https://github.com/SoulSniper-V2/launchpad">
              Source on GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
