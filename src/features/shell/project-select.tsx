"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { CURRENT_PROJECT } from "./current-user";

/**
 * The project the page shows, in the page header. The demo has one
 * project, so the list holds one option; the control is real so a second
 * project needs no new UI. It looks like the header's outline buttons
 * (`appearance="button"`), as Figma draws it.
 */
export function ProjectSelect() {
  return (
    <Select value={CURRENT_PROJECT}>
      <SelectTrigger appearance="button" aria-label="Project">
        <SelectValue>Project: {CURRENT_PROJECT}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value={CURRENT_PROJECT}>{CURRENT_PROJECT}</SelectItem>
      </SelectContent>
    </Select>
  );
}
