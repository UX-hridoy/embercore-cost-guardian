import type { Metadata } from "next";

import { ActivityPage } from "@/features/activity/activity-page";

export const metadata: Metadata = { title: "Activity · Embercore" };

/** The Activity log (Figma 05.1, 05.2). */
export default function ActivityRoute() {
  return <ActivityPage />;
}
