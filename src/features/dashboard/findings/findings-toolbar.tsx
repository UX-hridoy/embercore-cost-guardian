"use client";

import { ChevronDown, Columns3, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import { GUARDRAILS_PATH } from "../../shell/nav-items";

/** The two toolbar buttons at the right of the tabs. The columns menu comes with a later card. */
export function FindingsToolbarActions() {
  return (
    <>
      <Button variant="outline" size="sm">
        <Icon icon={Columns3} />
        Customize columns
        <Icon icon={ChevronDown} />
      </Button>
      <Button asChild variant="outline" size="sm">
        <Link href={GUARDRAILS_PATH}>
          <Icon icon={Plus} />
          Add guardrail
        </Link>
      </Button>
    </>
  );
}
