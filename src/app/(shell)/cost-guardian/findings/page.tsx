import type { Metadata } from "next";

import { FindingsPage } from "@/features/findings/findings-page";

export const metadata: Metadata = { title: "Guardian findings · Embercore" };

/** The findings page (Figma 01.8, 01.9): every finding, a tab per status in the address. */
export default function CostGuardianFindingsPage() {
  return <FindingsPage />;
}
