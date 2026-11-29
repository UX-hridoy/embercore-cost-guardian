import { z } from "zod";

/** A demo scenario of the mock backend: one full, consistent state. */
export const scenarioSchema = z.object({
  /** kebab-case: "monday-morning". */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1).max(80),
  /** One line: what the scenario shows. */
  description: z.string().min(1).max(240),
});

export const scenarioListSchema = z.array(scenarioSchema);

export type Scenario = z.infer<typeof scenarioSchema>;
