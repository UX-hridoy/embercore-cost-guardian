import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { TruncatedText } from "./truncated-text";

const LONG_NAME = "llm-research-finetune-llama-70b-instruct-europe-west-4";

/**
 * jsdom lays nothing out, so every element measures 0 wide and no text is
 * ever "cut off". This makes each element report a content width of 300px
 * in a 120px box, as a long name in a narrow column would.
 */
function pretendTextIsCutOff() {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(120);
}

describe("TruncatedText", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders its text on one line that can be cut off", () => {
    render(<TruncatedText text="training-cluster-2" />);

    const text = screen.getByText("training-cluster-2");
    expect(text.tagName).toBe("SPAN");
    expect(text).toHaveClass("block", "truncate");
  });

  it("is plain text when it fits: no Tab stop, no tooltip, no cut-off mark", async () => {
    const user = userEvent.setup();
    render(<TruncatedText text="training-cluster-2" />);

    const text = screen.getByText("training-cluster-2");
    expect(text).not.toHaveAttribute("tabindex");
    expect(text).not.toHaveAttribute("data-cut-off");

    await user.hover(text);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows the full text in a tooltip on hover when it is cut off", async () => {
    pretendTextIsCutOff();
    const user = userEvent.setup();
    render(<TruncatedText text={LONG_NAME} />);

    const text = screen.getByText(LONG_NAME);
    expect(text).toHaveAttribute("data-cut-off");

    await user.hover(text);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(LONG_NAME);
  });

  it("can be reached with Tab when cut off, shows a focus ring, and closes on Escape", async () => {
    pretendTextIsCutOff();
    const user = userEvent.setup();
    render(<TruncatedText text={LONG_NAME} />);

    await user.tab();
    const text = screen.getByText(LONG_NAME, { selector: "[data-slot=truncated-text]" });
    expect(text).toHaveFocus();
    expect(text).toHaveClass("focus-visible:ring-focus");
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("puts the behavior on a link with asChild, without a second Tab stop", async () => {
    pretendTextIsCutOff();
    const user = userEvent.setup();
    render(
      <TruncatedText text={LONG_NAME} asChild>
        <a href="#cluster">{LONG_NAME}</a>
      </TruncatedText>,
    );

    const link = screen.getByRole("link", { name: LONG_NAME });
    expect(link).toHaveAttribute("data-slot", "truncated-text");
    expect(link).toHaveClass("truncate");
    expect(link).not.toHaveAttribute("tabindex");

    await user.tab();
    expect(link).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(LONG_NAME);
  });

  it("lets a caller add a class name", () => {
    render(<TruncatedText text="$8.97/hr" className="text-right" />);

    expect(screen.getByText("$8.97/hr")).toHaveClass("text-right");
  });
});
