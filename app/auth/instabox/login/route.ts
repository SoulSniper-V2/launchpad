import { NextResponse, type NextRequest } from "next/server";
import { appUrl } from "@/lib/config";
import { safeNext } from "@/lib/session";

export const dynamic = "force-dynamic";

// A short, shareable form of /auth/login?provider=instabox.
export function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const url = new URL("/auth/login", appUrl());
  url.searchParams.set("provider", "instabox");
  url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}
