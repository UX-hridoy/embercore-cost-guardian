import type { Metadata } from "next";

import { Dashboard } from "@/features/dashboard/dashboard";

export const metadata: Metadata = { title: "Cost Guardian · Embercore" };

/** The Cost Guardian dashboard (Figma 01.1). */
export default function CostGuardianPage() {
  return <Dashboard />;
}
