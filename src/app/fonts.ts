import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * The classes every document's `<html>` carries: the two font variables
 * and smooth text. Shared by the root layout and `global-error.tsx`, which
 * draws its own document when the root layout itself fails.
 */
export const documentClassName = `${geistSans.variable} ${geistMono.variable} h-full antialiased`;
