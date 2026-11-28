import type { Preview } from "@storybook/nextjs-vite";
import { Geist, Geist_Mono } from "next/font/google";

// The same global styles and tokens the app uses, so a component looks
// identical here and on a real page.
import "../src/app/globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Put the font variables on <html>, exactly as src/app/layout.tsx does.
// Tooltips, dialogs and menus render at the end of <body>, outside any
// story wrapper, so the variables must sit above everything to reach them.
if (typeof document !== "undefined") {
  document.documentElement.classList.add(geistSans.variable, geistMono.variable, "antialiased");
}

const preview: Preview = {
  parameters: {
    layout: "centered",
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // An accessibility violation in any story fails the story tests.
      test: "error",
    },
  },
  decorators: [
    (Story) => (
      <div className="font-sans">
        <Story />
      </div>
    ),
  ],
};

export default preview;
