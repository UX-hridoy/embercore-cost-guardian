import { Suspense } from "react";

import { BrowserOnly } from "../shared/browser-only";
import { GuardrailsContent } from "./guardrails-content";
import { GuardrailsSkeleton } from "./guardrails-skeleton";

/**
 * The Guardrails page (Figma 04.1 to 04.3). Its data lives in the browser
 * tab, so the page's first HTML is the loading skeleton.
 */
export function GuardrailsPage() {
  return (
    <Suspense fallback={<GuardrailsSkeleton />}>
      <BrowserOnly>
        <GuardrailsContent />
      </BrowserOnly>
    </Suspense>
  );
}
