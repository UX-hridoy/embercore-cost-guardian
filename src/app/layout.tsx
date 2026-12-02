import type { Metadata } from "next";
import { AppProviders } from "@/features/shared/providers";

import { documentClassName } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Embercore · Cost Guardian",
  description: "Find idle GPUs and keep cloud spend inside its budget.",
  /*
   * A prototype with made-up billing data: search engines must not list it.
   * Remove when this becomes the real product.
   */
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={documentClassName}>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
