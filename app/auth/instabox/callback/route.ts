import type { NextRequest } from "next/server";
import { handleCallback } from "@/lib/auth-callback";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  return handleCallback(req, "instabox");
}
