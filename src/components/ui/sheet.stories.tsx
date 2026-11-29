import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

/**
 * Stories fill the sheet shell with the text of the review panel (Figma
 * screen 02.1). Each one starts open; press Escape or the close button to
 * close it, and the button behind to open it again.
 */
const meta = {
  title: "Kit/Sheet",
  component: Sheet,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-200 items-start p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Sheet>;

export default meta;

type Story = StoryObj<typeof meta>;

const evidence = [
  "GPU use has been 0% for 24 hours.",
  "No process holds GPU memory.",
  "The last job finished on Sunday at 08:10.",
  "Nobody has opened a session since.",
] as const;

/** The review panel shell: header, a body and the footer with its actions. */
export const ReviewPanel: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Sheet {...args}>
      <SheetTrigger asChild>
        <Button>Review & fix</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>3 H100s look idle</SheetTitle>
          <SheetDescription>
            training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          <ul className="flex flex-col gap-3 px-6 pb-6 text-sm">
            {evidence.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </SheetBody>
        <SheetFooter>
          <p className="text-caption">
            Restartable. Files are kept; running programs are not. Undo is guaranteed for 10
            minutes. After that, restart when H100s are available.
          </p>
          <div className="flex gap-2">
            <Button>Snapshot & stop</Button>
            <SheetClose asChild>
              <Button variant="outline">Cancel</Button>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

/**
 * Focus starts on the close button (`initialFocus="close"`), as the review
 * panel asks (02.1): a reflex Enter closes the panel instead of running
 * "Snapshot & stop". Open it with the keyboard to see the focus ring.
 */
export const FocusStartsOnClose: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Sheet {...args}>
      <SheetTrigger asChild>
        <Button>Review & fix</Button>
      </SheetTrigger>
      <SheetContent initialFocus="close">
        <SheetHeader>
          <SheetTitle>3 H100s look idle</SheetTitle>
          <SheetDescription>
            training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          <ul className="flex flex-col gap-3 px-6 pb-6 text-sm">
            {evidence.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </SheetBody>
        <SheetFooter>
          <div className="flex gap-2">
            <Button>Snapshot & stop</Button>
            <SheetClose asChild>
              <Button variant="outline">Cancel</Button>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

/** A body taller than the panel: only the body scrolls; header and footer stay in view. */
export const LongContent: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Sheet {...args}>
      <SheetTrigger asChild>
        <Button>Review & fix</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>3 H100s look idle</SheetTitle>
          <SheetDescription>
            training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.
          </SheetDescription>
        </SheetHeader>
        <SheetBody tabIndex={0} role="region" aria-label="Evidence">
          <ul className="flex flex-col gap-3 px-6 pb-6 text-sm">
            {Array.from({ length: 12 }, (_, round) =>
              evidence.map((line) => <li key={`${round}-${line}`}>{line}</li>),
            )}
          </ul>
        </SheetBody>
        <SheetFooter>
          <div className="flex gap-2">
            <Button>Snapshot & stop</Button>
            <SheetClose asChild>
              <Button variant="outline">Cancel</Button>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

/**
 * A menu opened in the panel, as the review panel's More menu (06.1). The
 * menu is placed inside the panel, not at the end of the page, so screen
 * readers find it within the panel's dialog. It is not clipped by the
 * panel's corners; Escape closes the menu and returns focus to More.
 */
export const WithMenu: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Sheet {...args}>
      <SheetTrigger asChild>
        <Button>Review & fix</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>3 H100s look idle</SheetTitle>
          <SheetDescription>
            training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          <ul className="flex flex-col gap-3 px-6 pb-6 text-sm">
            {evidence.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </SheetBody>
        <SheetFooter>
          <div className="flex gap-2">
            <Button>Snapshot & stop</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">More</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" className="w-60">
                <DropdownMenuItem>Dismiss…</DropdownMenuItem>
                <DropdownMenuItem>Mark as protected</DropdownMenuItem>
                <DropdownMenuItem variant="destructive">Stop without snapshot…</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(await page.findByRole("button", { name: "More" }));
    const menu = await page.findByRole("menu");
    await expect(menu.closest('[data-slot="sheet-content"]')).not.toBeNull();
  },
};

/** Closed: click the button, or reach it with the Tab key and press Enter. */
export const Closed: Story = {
  args: { defaultOpen: false },
  render: ReviewPanel.render,
};
