import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";

import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { PortalContainerProvider } from "./portal-container";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

/** A page `main` that receives the floating content of everything inside it, as the app shell does. */
function InMain({ children }: { children: ReactNode }) {
  const [main, setMain] = useState<HTMLElement | null>(null);

  return (
    <main ref={setMain}>
      <PortalContainerProvider container={main}>{children}</PortalContainerProvider>
    </main>
  );
}

function Menu({ open }: { open?: boolean }) {
  return (
    <DropdownMenu open={open} modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost">More</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Dismiss…</DropdownMenuItem>
        <DropdownMenuItem>Mark as protected</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe("PortalContainerProvider", () => {
  it("leaves floating content at the end of the page when there is no provider", () => {
    const { container } = render(<Menu open />);

    const menu = screen.getByRole("menu");
    expect(container).not.toContainElement(menu);
    expect(document.body).toContainElement(menu);
  });

  it.each([
    {
      name: "menu",
      role: "menu",
      floating: <Menu open />,
    },
    {
      name: "popover",
      role: "dialog",
      floating: (
        <Popover open>
          <PopoverTrigger asChild>
            <Button variant="ghost">Notifications</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Notifications">Nothing new</PopoverContent>
        </Popover>
      ),
    },
    {
      name: "select list",
      role: "listbox",
      floating: (
        <Select open value="5">
          <SelectTrigger aria-label="Stale data">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">5 minutes</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      name: "tooltip",
      role: "tooltip",
      floating: (
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger asChild>
              <Button variant="ghost">training-cluster-2</Button>
            </TooltipTrigger>
            <TooltipContent>training-cluster-2 in us-east-1</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ),
    },
  ])("places a $name in the element it names", ({ role, floating }) => {
    const { container } = render(<InMain>{floating}</InMain>);

    const main = container.querySelector("main");
    expect(main).toContainElement(screen.getByRole(role));
  });

  it("keeps a menu opened in a Sheet inside the panel, and Escape returns focus to its trigger", async () => {
    const user = userEvent.setup();
    render(
      <InMain>
        <Sheet defaultOpen>
          <SheetContent>
            <SheetTitle>3 H100s look idle</SheetTitle>
            <SheetDescription>training-cluster-2 has done nothing since Sunday.</SheetDescription>
            <Menu />
          </SheetContent>
        </Sheet>
      </InMain>,
    );

    const panel = screen.getByRole("dialog", { name: "3 H100s look idle" });
    const trigger = within(panel).getByRole("button", { name: "More" });
    await user.click(trigger);

    const menu = screen.getByRole("menu");
    expect(panel).toContainElement(menu);
    expect(document.querySelector("main > [data-radix-popper-content-wrapper]")).toBeNull();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "3 H100s look idle" })).toBeInTheDocument();
  });

  it("sends a menu opened in a Dialog to the end of the page, not into the element behind it", () => {
    render(
      <InMain>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Dismiss this finding</DialogTitle>
            <DialogDescription>Guardian will stop suggesting it.</DialogDescription>
            <Menu open />
          </DialogContent>
        </Dialog>
      </InMain>,
    );

    const menu = screen.getByRole("menu");
    expect(screen.getByRole("dialog", { name: "Dismiss this finding" })).not.toContainElement(menu);
    expect(document.body).toContainElement(menu);
  });
});
