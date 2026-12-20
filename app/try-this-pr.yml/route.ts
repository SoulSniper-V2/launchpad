import { appUrl } from "@/lib/config";
import { prWorkflow } from "@/lib/pr-workflow";

// curl -fsSL --create-dirs -o .github/workflows/try-this-pr.yml <origin>/try-this-pr.yml
export function GET() {
  return new Response(prWorkflow(appUrl()), {
    headers: { "content-type": "text/yaml; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
