import { Lock, Plus } from "lucide-react";

import { SettingRow } from "@/components/guardian/setting-row/setting-row";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import type { ProtectedRow } from "../model/protected";
import { SettingsCard } from "./settings-card";

type ProtectedCardProps = {
  rows: readonly ProtectedRow[];
  onRemove: (id: string) => void;
  onProtect: () => void;
};

/**
 * "Protected resources" (Figma 04.1): what Guardian never touches, each
 * with Remove, and "Protect a resource" under them. Removing and adding
 * change the draft; Save changes sends them.
 */
export function ProtectedCard({ rows, onRemove, onProtect }: ProtectedCardProps) {
  return (
    <SettingsCard icon={Lock} title="Protected resources" meta="Guardian never touches these">
      {rows.length ? (
        rows.map((row) => (
          <SettingRow
            key={row.id}
            control="button"
            title={row.name}
            description={row.description}
            actionLabel="Remove"
            onAction={() => onRemove(row.id)}
          />
        ))
      ) : (
        <SettingRow
          title="Nothing is protected"
          description="Guardian may propose actions on every resource, and acts only within the rules above."
        />
      )}
      <div className="flex pt-4 pb-3">
        <Button size="sm" onClick={onProtect}>
          <Icon icon={Plus} />
          Protect a resource
        </Button>
      </div>
    </SettingsCard>
  );
}
