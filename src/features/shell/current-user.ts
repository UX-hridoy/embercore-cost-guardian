/**
 * The signed-in person shown at the foot of the sidebar. The data contract
 * has no session or user function yet (reported in Phase 5a), so this is
 * the demo account of every Figma screen. Replace it with the session when
 * the backend has one.
 */
export const CURRENT_USER = {
  name: "Sam Morgan",
  initials: "SM",
  email: "sam@acme.ai",
} as const;

/** The project the dashboard shows, and its budget scope. */
export const CURRENT_PROJECT = "llm-research";
export const budgetScope = (project: string) => `project:${project}`;
