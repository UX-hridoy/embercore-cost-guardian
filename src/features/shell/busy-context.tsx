"use client";

/**
 * Lets a page tell the shell's `<main>` that it is loading, so `main`
 * carries `aria-busy` while skeletons show (Figma 01.3, Development note).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const SetBusyContext = createContext<(busy: boolean) => void>(() => {});

/** Holds the busy flag for the shell's `<main>`. */
export function useBusyState() {
  return useState(false);
}

export function BusyProvider({
  setBusy,
  children,
}: {
  setBusy: (busy: boolean) => void;
  children: ReactNode;
}) {
  return <SetBusyContext.Provider value={setBusy}>{children}</SetBusyContext.Provider>;
}

/** Marks the page's `<main>` busy while `busy` is true. */
export function useReportBusy(busy: boolean) {
  const setBusy = useContext(SetBusyContext);
  useEffect(() => {
    setBusy(busy);
    return () => setBusy(false);
  }, [busy, setBusy]);
}
