import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NotInPrototype, NotInPrototypeSkeleton } from "@/features/shell/not-in-prototype";
import { OUTSIDE_PAGES, isOutsidePage } from "@/features/shell/nav-items";

export const metadata: Metadata = { title: "Not in this prototype · Embercore" };

/** Every sidebar page outside Cost Guardian has an address here, known at build time. */
export function generateStaticParams() {
  return Object.keys(OUTSIDE_PAGES).map((page) => ({ page }));
}

/**
 * Reads which page was asked for. `params` is URL data: it is awaited only
 * here, inside the `<Suspense>` below, so the route's shared shell (the
 * sidebar, the header and the placeholder) never depends on one address.
 */
async function OutsidePage({ params }: Pick<PageProps<"/not-in-prototype/[page]">, "params">) {
  const { page } = await params;
  if (!isOutsidePage(page)) notFound();
  return <NotInPrototype page={OUTSIDE_PAGES[page]} />;
}

/** A page of the product that this prototype does not include. */
export default function NotInPrototypePage({ params }: PageProps<"/not-in-prototype/[page]">) {
  return (
    <Suspense fallback={<NotInPrototypeSkeleton />}>
      <OutsidePage params={params} />
    </Suspense>
  );
}
