import { AppShell } from "@/features/shell/app-shell";

/** Every page of the app sits inside the shared frame: sidebar, panel and header. */
export default function ShellLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
