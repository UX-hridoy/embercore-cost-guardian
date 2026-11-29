import type { Metadata } from "next";

import { GuardrailsPage } from "@/features/guardrails/guardrails-page";

export const metadata: Metadata = { title: "Guardrails · Embercore" };

/** The Guardrails settings page (Figma 04.1 to 04.3). */
export default function GuardrailsRoute() {
  return <GuardrailsPage />;
}
