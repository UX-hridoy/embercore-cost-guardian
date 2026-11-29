import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { StateMessage } from "@/components/guardian/state-message/state-message";
import { SheetBody, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SCROLL_BODY } from "./scroll-body";

/**
 * The panel while its finding loads: the shapes of the header, the strip
 * and a list, announced once as loading. The panel keeps a title for
 * screen readers.
 */
export function PanelSkeleton() {
  return (
    <>
      <SheetHeader>
        <SheetTitle className="sr-only">Loading the finding</SheetTitle>
        <SheetDescription className="sr-only">
          The finding’s details are on their way.
        </SheetDescription>
        <div className="flex items-center gap-3.5">
          <Skeleton shape="block" className="size-10" />
          <div className="flex flex-col gap-2">
            <Skeleton className="w-32" />
            <Skeleton className="h-6 w-56" />
          </div>
        </div>
        <Skeleton className="w-full" />
        <Skeleton className="h-7 w-80" />
      </SheetHeader>
      <SheetBody aria-busy="true" {...SCROLL_BODY}>
        <p role="status" className="sr-only">
          Loading the finding
        </p>
        <div className="flex flex-col gap-6 px-6 pb-6">
          <Skeleton shape="block" className="h-21.5 w-full" />
          <Skeleton shape="block" className="h-64 w-full" />
        </div>
      </SheetBody>
    </>
  );
}

type PanelMessageProps = {
  tone?: "neutral" | "danger";
  title: string;
  detail: string;
  action: { label: string; onClick: () => void; loading?: boolean };
};

/** A finding that cannot be shown: not found, an error, or a panel not built yet. */
export function PanelMessage({ tone = "neutral", title, detail, action }: PanelMessageProps) {
  return (
    <>
      <SheetHeader>
        {/* Names the panel for screen readers; the visible heading below is the page's heading. */}
        <SheetTitle asChild>
          <span className="sr-only">{title}</span>
        </SheetTitle>
        <SheetDescription className="sr-only">{detail}</SheetDescription>
      </SheetHeader>
      <SheetBody {...SCROLL_BODY}>
        <div
          role={tone === "danger" ? "alert" : undefined}
          className="flex flex-col items-center px-6 py-24"
        >
          <StateMessage tone={tone} level={2} title={title} detail={detail} action={action} />
        </div>
      </SheetBody>
    </>
  );
}
