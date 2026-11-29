"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Clock, Pause } from "lucide-react";
import { useState } from "react";

import { PageBanner } from "@/components/guardian/page-banner/page-banner";

import { queryKeys } from "../shared/queries/query-keys";
import { useUpdateGuardianSettings } from "../shared/queries/use-update-guardian-settings";
import type { PageBannerView } from "./model/page-state";

type DashboardBannerProps = {
  banner: PageBannerView;
  /** Given to the banner, so a disabled Review button can point at it as its reason. */
  id?: string;
  /**
   * Called once Guardian has resumed and the banner (with the focused
   * button) is gone, so the page can take the focus instead of losing it.
   */
  onResumed?: () => void;
};

/**
 * The page-wide line above Overview: stale data with Refresh (01.5), or
 * Guardian paused with Resume (01.6). It is not a live region: the
 * header's status already announces when Guardian's state changes, so the
 * banner is read in its place on the page.
 */
export function DashboardBanner({ banner, id, onResumed }: DashboardBannerProps) {
  const queryClient = useQueryClient();
  const resume = useUpdateGuardianSettings();
  const [refreshing, setRefreshing] = useState(false);

  if (banner.kind === "paused") {
    return (
      <PageBanner
        id={id}
        tone="info"
        icon={Pause}
        message={banner.message}
        announce="off"
        action={{
          label: banner.actionLabel,
          loading: resume.isPending,
          onClick: () => resume.mutate({ paused: false }, { onSuccess: onResumed }),
        }}
      />
    );
  }

  return (
    <PageBanner
      id={id}
      tone="warning"
      icon={Clock}
      message={banner.message}
      announce="off"
      action={{
        label: banner.actionLabel,
        loading: refreshing,
        onClick: () => {
          setRefreshing(true);
          void queryClient
            .refetchQueries({ queryKey: queryKeys.all })
            .finally(() => setRefreshing(false));
        },
      }}
    />
  );
}
