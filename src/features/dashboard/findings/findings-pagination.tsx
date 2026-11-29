"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { PAGE_SIZES, type Page, type PageSize } from "./paginate";

type FindingsPaginationProps = {
  page: Page<unknown>;
  size: PageSize;
  onSizeChange: (size: PageSize) => void;
  onPageChange: (page: number) => void;
};

/** Under the table: how many are shown, rows per page, and the page buttons. */
export function FindingsPagination({
  page,
  size,
  onSizeChange,
  onPageChange,
}: FindingsPaginationProps) {
  const sizeLabelId = useId();
  return (
    <div className="flex items-center gap-2">
      <p className="text-muted-foreground text-sm">{page.count}</p>
      <span className="min-w-0 flex-1" />
      <span id={sizeLabelId} className="text-sm">
        Rows per page
      </span>
      <Select
        value={String(size)}
        onValueChange={(value) => onSizeChange(Number(value) as PageSize)}
      >
        <SelectTrigger appearance="button" size="sm" aria-labelledby={sizeLabelId}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PAGE_SIZES.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-sm" aria-live="polite">
        Page {page.page} of {page.pageCount}
      </p>
      <Button
        variant="outline"
        size="icon"
        aria-label="Previous page"
        disabled={page.page <= 1}
        onClick={() => onPageChange(page.page - 1)}
      >
        <Icon icon={ChevronLeft} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Next page"
        disabled={page.page >= page.pageCount}
        onClick={() => onPageChange(page.page + 1)}
      >
        <Icon icon={ChevronRight} />
      </Button>
    </div>
  );
}
