import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fireEvent, within } from "storybook/test";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";

import { SpendChart, type SpendChartDay } from "./spend-chart";

/**
 * Stories mirror the Figma Spend Chart (State: Over pace, On track, No
 * budget) and add the cases only real data has.
 *
 * Sample data: November 2026 for the project llm-research, today the 24th.
 * The amounts are read off the Figma drawing: each bar's height against
 * the pace line, times the daily pace printed on the screens ($10,000 ÷ 30
 * = $333.33 for "over pace", $25,000 ÷ 30 = $833.33 for "on track").
 *
 * The formatting below stands in for the data layer; the component itself
 * never formats a date or an amount.
 */
const TODAY = 24;
/** The pace line in Figma is 84.5px above the baseline. */
const PACE_HEIGHT = 84.5;

/** Bar heights in Figma, "State=Over pace": days 1 to 30. */
const overPaceHeights = [
  72, 82, 66, 60, 78, 88, 76, 80, 94, 86, 70, 84, 102, 96, 90, 106, 110, 98, 94, 114, 120, 126, 132,
  146, 141.5, 135.5, 141.5, 131.5, 137.5, 141.5,
];
/** Bar heights in Figma, "State=On track": days 1 to 30. */
const onTrackHeights = [
  36, 41, 33, 30, 39, 44, 38, 40, 47, 43, 35, 42, 51, 48, 45, 53, 55, 49, 47, 57, 60, 63, 66, 73,
  71, 68, 71, 66, 69, 71,
];

const formatWhen = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});
const formatMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function day(number: number, amount: number | null, pace?: number): SpendChartDay {
  const kind = number < TODAY ? "past" : number === TODAY ? "today" : "forecast";
  const money = amount === null ? "No reading" : formatMoney.format(amount);
  return {
    kind,
    amount,
    when: formatWhen.format(Date.UTC(2026, 10, number)),
    valueText: kind === "forecast" && amount !== null ? `Around ${money}` : money,
    detail:
      amount === null || pace === undefined
        ? undefined
        : kind === "forecast"
          ? "Forecast at the current rate"
          : `${(amount / pace).toFixed(1)}× the daily pace`,
  };
}

/** Turns Figma bar heights into days of spend against a daily pace. */
function fromHeights(heights: readonly number[], pace: number, withPace = true) {
  return heights.map((height, index) =>
    day(
      index + 1,
      Math.round((height / PACE_HEIGHT) * pace * 100) / 100,
      withPace ? pace : undefined,
    ),
  );
}

const overPaceDays = fromHeights(overPaceHeights, 333.33);
const onTrackDays = fromHeights(onTrackHeights, 833.33);
const axis = [
  { day: 1, label: "01" },
  { day: 8, label: "08" },
  { day: 15, label: "15" },
  { day: 22, label: "22" },
  { day: 24, label: "24" },
  { day: 30, label: "30" },
];

const meta = {
  title: "Guardian/Spend Chart",
  component: SpendChart,
  args: {
    days: overPaceDays,
    periodDays: 30,
    pace: { amount: 333.33, label: "Budget pace · $333.33 / day" },
    forecastLabel: "Forecast",
    axis,
    label: "Daily spend of llm-research, November",
    summary:
      "$8,240 of the $10,000 budget is spent after 24 days. Most days since the 13th ran above the pace of $333.33 a day. At the current rate the budget runs out around Wednesday afternoon.",
  },
  // Each story sits in a box of the designed 504px unless it names another width.
  decorators: [
    (Story, { parameters }) => (
      <div className={typeof parameters.box === "string" ? parameters.box : "w-126"}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SpendChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. Point at a day, or Tab to the chart and use the arrow keys. */
export const Playground: Story = {};

/** Figma "State=Over pace": today is 1.7 times the pace, and the forecast stays there. */
export const OverPace: Story = {};

/** Figma "State=On track": every day is under the pace line. */
export const OnTrack: Story = {
  args: {
    days: onTrackDays,
    pace: { amount: 833.33, label: "Budget pace · $833.33 / day" },
    summary:
      "$11,300 of the $25,000 budget is spent after 24 days. Every day ran below the pace of $833.33 a day. The budget is not forecast to run out this month.",
  },
};

/** Figma "State=No budget": no pace line and no forecast; the rest of the month stays empty. */
export const NoBudget: Story = {
  args: {
    days: fromHeights(overPaceHeights.slice(0, TODAY), 333.33, false),
    pace: undefined,
    forecastLabel: undefined,
    summary: "$8,240 is spent after 24 days. No budget is set, so there is no forecast.",
  },
};

/** Board 06.2, "pointing at a day": the highlighted column and the dark tooltip to its right. */
export const PointingAtADay: Story = {
  decorators: [
    (Story) => (
      <Card className="px-6 py-12">
        <div className="w-126">
          <Story />
        </div>
      </Card>
    ),
  ],
  parameters: { box: "w-auto" },
  play: async ({ canvasElement }) => {
    const chart = within(canvasElement).getByRole("img");
    const box = chart.getBoundingClientRect();
    await fireEvent.pointerMove(chart, { clientX: box.left + 324, clientY: box.top + 60 });
  },
};

/**
 * Spend Card States board, "over budget, hard stop off": the screen draws
 * the same chart as "over pace"; only the card's words change.
 */
export const OverBudget: Story = {
  args: {
    summary:
      "$10,012.40 is spent, $12.40 over the $10,000 budget, after 24 days. Hard stop is off, so nothing was stopped.",
  },
};

/** Days far over the pace: the scale grows to hold them and the pace line moves down. Nothing is cut off. */
export const FarOverPace: Story = {
  args: {
    days: overPaceDays.map((entry, index) =>
      index >= 19 && entry.amount !== null ? day(index + 1, entry.amount * 2.4, 333.33) : entry,
    ),
    summary:
      "Since the 20th every day ran at three to four times the pace of $333.33 a day. At this rate the budget is gone in a few days.",
  },
};

/** No days yet: the empty plot, the pace line and the axis. */
export const NoDays: Story = {
  args: { days: [], summary: "No spend recorded yet this month." },
};

/** The first day of the month: one bar, today. */
export const OneDay: Story = {
  args: {
    days: [{ ...day(TODAY, 212.4, 333.33), kind: "today", when: "Sun 01 Nov" }],
    forecastLabel: undefined,
    axis: [
      { day: 1, label: "01" },
      { day: 30, label: "30" },
    ],
    summary: "$212.40 spent on the first day, below the pace of $333.33 a day.",
  },
};

/** Every day the same amount. */
export const AllEqual: Story = {
  args: {
    days: overPaceHeights.map((_, index) => day(index + 1, 333.33, 333.33)),
    summary: "Every day ran at the pace of $333.33.",
  },
};

/** Every day $0: each recorded day keeps a 2px mark, so it differs from a missing one. */
export const AllZero: Story = {
  args: {
    days: overPaceHeights.slice(0, TODAY).map((_, index) => day(index + 1, 0, 333.33)),
    forecastLabel: undefined,
    summary: "Nothing was spent in the first 24 days.",
  },
};

/** Days without a figure leave their slot empty. They can still be inspected. */
export const MissingDays: Story = {
  args: {
    days: overPaceDays.map((entry, index) =>
      index === 6 || index === 7 || index === 15 ? day(index + 1, null) : entry,
    ),
    summary:
      "$7,290 of the $10,000 budget is recorded after 24 days. 3 days have no figure: the 7th, 8th and 16th.",
  },
};

/** A forecast that stops on the 27th, when the budget runs out: the last days stay empty. */
export const ForecastEndsEarly: Story = {
  args: { days: overPaceDays.slice(0, 27) },
};

/** A forecast with more days than the month has: nothing is drawn past the 30th. */
export const ForecastPastThePeriod: Story = {
  args: {
    days: [...overPaceDays, day(31, 558.2, 333.33), day(32, 558.2, 333.33)],
  },
};

/** A pace far above every day: the line stays where Figma draws it and the bars are low. */
export const PaceFarAbove: Story = {
  args: {
    // Built with `day` again so the tooltip and the table say the new amounts.
    days: onTrackDays.map((entry, index) =>
      entry.amount === null ? entry : day(index + 1, entry.amount / 4, 833.33),
    ),
    pace: { amount: 833.33, label: "Budget pace · $833.33 / day" },
    summary:
      "About $2,800 of the $25,000 budget is spent after 24 days. Every day ran far below the pace of $833.33 a day.",
  },
};

/** A pace of 0 (a budget of $0) draws no line; there is nothing to pace against. */
export const PaceZero: Story = {
  args: {
    pace: { amount: 0, label: "Budget pace · $0.00 / day" },
    summary: "$8,240 is spent after 24 days against a budget of $0.",
  },
};

/** 240px wide: thin bars, and labels that stay inside. */
export const Narrow: Story = {
  parameters: { box: "w-60" },
};

/** 918px wide, as on the 1024px dashboard: the bars grow with their slots. */
export const Wide: Story = {
  parameters: { layout: "padded", box: "w-229.5" },
};

/** While the card loads, a Skeleton block of the chart's size stands in (screen 01.3). */
export const Loading: Story = {
  render: () => <Skeleton shape="block" className="h-47.5 w-full" />,
};
