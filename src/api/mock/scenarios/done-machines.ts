/**
 * The machines the Done findings refer to. They ran earlier this month
 * and are stopped now, so they cost nothing (contract section 9). Their
 * earlier spend is not in the budget's per-resource figures, which keep
 * the build log's four amounts.
 *
 * Prices follow the Monday fleet (A100 $1.55, L40S $1.19, H100 $2.99);
 * RTX 4090s are $0.44 an hour, which makes 01.9's "$41.80 / day" (4 GPUs)
 * and "$62.40 / day" (6 GPUs) exact, net of snapshot storage.
 */
import type { ResourceSpec } from "./fleet";
import { common, owner } from "./fleet";

/** One stopped machine. */
function machine(
  id: string,
  facts: Pick<
    ResourceSpec["facts"],
    "name" | "owner" | "gpuType" | "gpuCount" | "workloadType" | "pricePerGpuHour" | "startedAt"
  > & { tags?: string[] },
  vramTotalGb: number,
): ResourceSpec {
  return {
    ids: [id],
    clusterId: null,
    vramTotalGb,
    facts: {
      ...common,
      capacityType: "on-demand",
      jobState: "finished",
      tags: [],
      ...facts,
    },
  };
}

export const DONE_MACHINES = {
  evalRunner4: machine(
    "inst_d401",
    {
      name: "eval-runner-4",
      owner: owner.dev,
      gpuType: "RTX4090",
      gpuCount: 4,
      workloadType: "batch-job",
      pricePerGpuHour: 0.44,
      startedAt: "2025-11-21T09:00:00Z",
      tags: ["eval"],
    },
    24,
  ),
  batchEval2: machine(
    "inst_d402",
    {
      name: "batch-eval-2",
      owner: owner.dev,
      gpuType: "RTX4090",
      gpuCount: 6,
      workloadType: "batch-job",
      pricePerGpuHour: 0.44,
      startedAt: "2025-11-21T08:00:00Z",
      tags: ["eval"],
    },
    24,
  ),
  sweepRunner1: machine(
    "inst_d404",
    {
      name: "sweep-runner-1",
      owner: owner.priya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      workloadType: "batch-job",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-23T22:00:00Z",
      tags: ["sweep"],
    },
    80,
  ),
  notebookDev3: machine(
    "inst_d405",
    {
      name: "notebook-dev-3",
      owner: owner.maya,
      gpuType: "L40S",
      gpuCount: 1,
      workloadType: "notebook",
      pricePerGpuHour: 1.19,
      startedAt: "2025-11-21T10:00:00Z",
      tags: ["notebook"],
    },
    48,
  ),
  llamaEval2: machine(
    "inst_d406",
    {
      name: "llama-eval-2",
      owner: owner.priya,
      gpuType: "H100",
      gpuCount: 2,
      workloadType: "batch-job",
      pricePerGpuHour: 2.99,
      startedAt: "2025-11-19T20:00:00Z",
      tags: ["eval"],
    },
    80,
  ),
  notebookDev1: machine(
    "inst_d408",
    {
      name: "notebook-dev-1",
      owner: owner.maya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      workloadType: "notebook",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-17T09:00:00Z",
      tags: ["notebook"],
    },
    80,
  ),
  renderTest1: machine(
    "inst_d409",
    {
      name: "render-test-1",
      owner: owner.dev,
      gpuType: "L40S",
      gpuCount: 2,
      workloadType: "batch-job",
      pricePerGpuHour: 1.19,
      startedAt: "2025-11-18T20:00:00Z",
      tags: [],
    },
    48,
  ),
  dataPrep2: machine(
    "inst_d410",
    {
      name: "data-prep-2",
      owner: owner.priya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      workloadType: "batch-job",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-20T06:00:00Z",
      tags: [],
    },
    80,
  ),
  tokenizerJob: machine(
    "inst_d411",
    {
      name: "tokenizer-job",
      owner: owner.dev,
      gpuType: "L40S",
      gpuCount: 1,
      workloadType: "batch-job",
      pricePerGpuHour: 1.19,
      startedAt: "2025-11-21T02:00:00Z",
      tags: [],
    },
    48,
  ),
  sweepRunner3: machine(
    "inst_d412",
    {
      name: "sweep-runner-3",
      owner: owner.priya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      workloadType: "batch-job",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-18T12:00:00Z",
      tags: ["sweep"],
    },
    80,
  ),
  visionFt1: machine(
    "inst_d413",
    {
      name: "vision-ft-1",
      owner: owner.maya,
      gpuType: "H100",
      gpuCount: 2,
      workloadType: "training",
      pricePerGpuHour: 2.99,
      startedAt: "2025-11-12T08:00:00Z",
      tags: ["fine-tune"],
    },
    80,
  ),
  demoNotebook: machine(
    "inst_d414",
    {
      name: "demo-notebook",
      owner: owner.maya,
      gpuType: "RTX4090",
      gpuCount: 1,
      workloadType: "notebook",
      pricePerGpuHour: 0.44,
      startedAt: "2025-11-16T15:00:00Z",
      tags: ["notebook"],
    },
    24,
  ),
} satisfies Record<string, ResourceSpec>;

export type DoneMachineKey = keyof typeof DONE_MACHINES;
