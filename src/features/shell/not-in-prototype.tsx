import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { StateMessage } from "@/components/guardian/state-message/state-message";

/**
 * What a sidebar page outside Cost Guardian shows: it exists in the
 * product, but not in this prototype.
 */
export function NotInPrototype({ page }: { page: string }) {
  return (
    <div className="p-6">
      <div className="flex flex-col items-center py-24">
        <StateMessage
          level={2}
          title={`${page} is not part of this prototype`}
          detail="This prototype covers Cost Guardian: the dashboard, its findings, Guardrails and Activity."
          className="w-120"
        />
      </div>
    </div>
  );
}

/** The same message in skeleton form, while the page's name is read from the address. */
export function NotInPrototypeSkeleton() {
  return (
    <div className="p-6">
      <div className="flex flex-col items-center gap-4.5 py-38">
        <Skeleton shape="circle" className="size-10" />
        <Skeleton shape="block" className="h-6 w-80" />
        <Skeleton className="w-96" />
      </div>
    </div>
  );
}
