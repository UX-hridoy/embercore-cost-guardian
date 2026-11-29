import { StatCard } from "@/components/guardian/stat-card/stat-card";

import type { StatFigure } from "../model/stat-figures";

/** The four Overview cards: four across from 1280px, two by two below (Figma 01.12). */
export function StatCards({ figures }: { figures: StatFigure[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {figures.map(({ id, ...figure }) => (
        <StatCard key={id} {...figure} />
      ))}
    </div>
  );
}
