import {
  ResourceList,
  ResourceListHeader,
  ResourceRow,
} from "@/components/guardian/resource-row/resource-row";

import type { SpendRowView } from "../model/spend-figures";
import { ZoneListRows } from "./zone-list";

/** "Driving spend": this month's spend per resource, largest first. */
export function SpendList({ rows }: { rows: SpendRowView[] }) {
  return (
    <ResourceList label="What is driving spend">
      <ResourceListHeader visual="meter" name="Driving spend" picture="Share" cost="Month" />
      <ZoneListRows count={rows.length}>
        {rows.map((row) => (
          <ResourceRow
            key={row.id}
            visual="meter"
            title={row.title}
            subtitle={row.subtitle}
            share={row.share}
            percent={row.percent}
            cost={row.cost}
          />
        ))}
      </ZoneListRows>
    </ResourceList>
  );
}
