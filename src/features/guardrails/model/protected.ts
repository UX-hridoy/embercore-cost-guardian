/**
 * "Protected resources" (Figma 04.1) and "Protect a resource" (board
 * 06.1): the resources Guardian never touches, with what they are and who
 * protected them, and the running resources that can be added.
 */
import type { Insight, Instance, ResourceReadings } from "@/api";

import {
  activityWord,
  groupResources,
  idleFindingFor,
  latestGpuUse,
  type FleetResource,
} from "../../dashboard/model/fleet";
import { formatDuration, formatFirstName, formatGpuModel } from "../../shared/format";

export type ProtectedRow = { id: string; name: string; description: string };

export type ProtectOption = {
  id: string;
  name: string;
  /** "1 × A100 · steady", or "Already protected". */
  description: string;
  /** Already protected (in the draft): shown checked and disabled. */
  protected: boolean;
};

/** "4 × L40S": the resource's GPUs. */
const gpus = (resource: FleetResource) =>
  `${resource.gpuCount} × ${formatGpuModel(resource.gpuType)}`;

const isServing = (resource: FleetResource) =>
  resource.instances.some((instance) => instance.workloadType === "serving");

/** A resource's name by its id, for the change list; the id itself when unknown. */
export function resourceName(instances: readonly Instance[], id: string): string {
  return groupResources(instances).find((resource) => resource.id === id)?.name ?? id;
}

/**
 * The protected list, as the draft has it. A saved one says who protected
 * it ("protected by Sam"); one added in the draft says it is not saved yet.
 */
export function protectedRows(
  instances: readonly Instance[],
  draftIds: readonly string[],
  savedIds: readonly string[],
): ProtectedRow[] {
  const resources = groupResources(instances);
  return draftIds.flatMap((id) => {
    const resource = resources.find((entry) => entry.id === id);
    if (!resource) return [];
    const by = resource.instances.find((instance) => instance.protectedBy)?.protectedBy;
    const who = !savedIds.includes(id)
      ? "protected when you save"
      : by
        ? `protected by ${formatFirstName(by)}`
        : null;
    const parts = [gpus(resource), isServing(resource) ? "serving endpoint" : null, who];
    return [{ id, name: resource.name, description: parts.filter(Boolean).join(" · ") }];
  });
}

/** What a running resource is doing, in a word or two: "idle 24 h", "training", "steady". */
function doing(
  resource: FleetResource,
  insights: readonly Insight[],
  readings: ReadonlyMap<string, ResourceReadings>,
  now: number,
): string {
  const idle = idleFindingFor(resource, insights);
  if (idle?.idleSince) return `idle ${formatDuration(now - Date.parse(idle.idleSince))}`;
  if (isServing(resource)) return "serving endpoint";
  if (resource.instances.some((instance) => instance.workloadType === "training")) {
    return "training";
  }
  return activityWord(latestGpuUse(readings.get(resource.id)));
}

/**
 * The choices of "Protect a resource": every running resource, those not
 * yet protected first, by name, then the protected ones, checked and
 * disabled, as 06.1 draws them.
 */
export function protectOptions(
  instances: readonly Instance[],
  insights: readonly Insight[],
  readings: ReadonlyMap<string, ResourceReadings>,
  draftIds: readonly string[],
  now: number,
): ProtectOption[] {
  const running = groupResources(instances.filter((instance) => instance.status === "running"));
  return running
    .map((resource) => {
      const isProtected = draftIds.includes(resource.id);
      return {
        id: resource.id,
        name: resource.name,
        protected: isProtected,
        description: isProtected
          ? "Already protected"
          : `${gpus(resource)} · ${doing(resource, insights, readings, now)}`,
      };
    })
    .sort((a, b) => Number(a.protected) - Number(b.protected) || a.name.localeCompare(b.name));
}

/** Keeps the options whose name contains the search text, ignoring case. */
export function searchOptions(options: readonly ProtectOption[], text: string): ProtectOption[] {
  const query = text.trim().toLowerCase();
  return query
    ? options.filter((option) => option.name.toLowerCase().includes(query))
    : [...options];
}
