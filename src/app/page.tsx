import { redirect } from "next/navigation";

import { COST_GUARDIAN_PATH } from "@/features/shell/nav-items";

/**
 * The app opens on the Cost Guardian dashboard. The redirect is static
 * (decided at build time), so it does not carry a query: open a state
 * with `/cost-guardian?scenario=…`.
 */
export default function Home() {
  redirect(COST_GUARDIAN_PATH);
}
