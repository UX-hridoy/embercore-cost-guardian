import {
  ResourceList,
  ResourceListHeader,
  ResourceRow,
} from "@/components/guardian/resource-row/resource-row";

import type { ClusterRowView } from "../model/idle-figures";
import { ZoneListRows } from "./zone-list";

/** "Clusters": every running resource, idle ones first, then by cost per hour. */
export function ClusterList({ rows }: { rows: ClusterRowView[] }) {
  return (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ZoneListRows count={rows.length}>
        {rows.map((row) => (
          <ResourceRow
            key={row.id}
            visual="bars"
            title={row.title}
            subtitle={row.subtitle}
            share={row.share}
            cost={row.cost}
            utilization={row.utilization}
            tone={row.tone}
          />
        ))}
      </ZoneListRows>
    </ResourceList>
  );
}
