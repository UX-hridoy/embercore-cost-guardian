"use client";

import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { Suspense, useId, useState } from "react";

import { currentScenario, listScenarios } from "@/api";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { startScenario } from "../shared/api-clock";
import { BrowserOnly } from "../shared/browser-only";
import { SCENARIO_PARAM, demoToolsEnabled } from "../shared/scenario";

/**
 * A developer tool, not part of the product design: a small button that
 * opens a list of the mock backend's scenarios. Choosing one restarts the
 * mock in that state, empties the query cache so every screen refetches,
 * and writes `?scenario=` into the address so the link opens that state.
 *
 * Shown only while developing, or in a build with
 * `NEXT_PUBLIC_DEMO_TOOLS=true`. It is fixed in empty space, so it never
 * moves the layout or covers designed content: from 1280px at the right
 * of the sidebar's account row; below that (no sidebar) as a 20px button
 * inside the page's 24px left margin.
 */
export function ScenarioSwitcher() {
  if (!demoToolsEnabled()) return null;
  return (
    <Suspense fallback={null}>
      <BrowserOnly>
        <ScenarioPicker />
      </BrowserOnly>
    </Suspense>
  );
}

function ScenarioPicker() {
  const scenarios = listScenarios();
  const queryClient = useQueryClient();
  const router = useRouter();
  const selectId = useId();
  const descriptionId = useId();
  const [scenarioId, setScenarioId] = useState(() => currentScenario());

  // A real backend has no scenarios: nothing to switch.
  if (scenarios.length === 0 || scenarioId === null) return null;
  const chosen = scenarios.find((scenario) => scenario.id === scenarioId);

  function choose(id: string) {
    startScenario(id);
    setScenarioId(id);
    void queryClient.resetQueries();
    const url = new URL(window.location.href);
    url.searchParams.set(SCENARIO_PARAM, id);
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  }

  return (
    <div className="fixed bottom-4 left-0.5 z-40 xl:bottom-4.5 xl:left-52">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="Demo scenario"
            className="size-5 rounded-md xl:size-8 xl:rounded-lg [&_svg]:size-3 xl:[&_svg]:size-4"
          >
            <Icon icon={FlaskConical} />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" className="flex flex-col gap-3">
          <Label htmlFor={selectId}>Demo scenario</Label>
          <Select value={scenarioId} onValueChange={choose}>
            <SelectTrigger id={selectId} aria-describedby={descriptionId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {scenarios.map((scenario) => (
                <SelectItem key={scenario.id} value={scenario.id}>
                  {scenario.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p id={descriptionId} className="text-muted-foreground text-xs">
            {chosen?.description}
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );
}
