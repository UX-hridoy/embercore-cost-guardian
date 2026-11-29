"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useId } from "react";

import { FindingsPanel } from "../dashboard/findings/findings-panel";
import { emptyMessages, findingRows, type FindingsData } from "../dashboard/model/finding-rows";
import { TAB_DESCRIPTION, TAB_PARAM, tabFromParam, tabHref } from "./findings-tab";

/**
 * The findings page with its data (01.8 Watching, 01.9 Done): the heading,
 * a line that says what the tab holds, and the dashboard's findings table.
 * The tab lives in the address, so each tab can be linked and the back
 * button returns to the previous one.
 */
export function FindingsView({ data }: { data: FindingsData }) {
  const headingId = useId();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = tabFromParam(searchParams.get(TAB_PARAM));
  const stale = data.status.state === "stale";

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 p-6"
      data-focus-home="findings"
    >
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-title-lg text-foreground">
          Guardian findings
        </h2>
        <p className="text-muted-foreground text-sm">{TAB_DESCRIPTION[tab]}</p>
      </div>
      <FindingsPanel
        rows={findingRows(data)}
        tab={tab}
        onTabChange={(next) =>
          router.push(tabHref(new URLSearchParams(searchParams.toString()), next), {
            scroll: false,
          })
        }
        empty={emptyMessages(data)}
        reviewBlocked={stale}
      />
    </section>
  );
}
