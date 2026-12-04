import { Navbar } from "@/components/layout/Navbar";

// Static shell for signed-in pages. No auth check here — layouts don't re-run
// on client navigation, so each page verifies with requireUser() instead.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-background">
      <Navbar variant="app" />
      <main className="mx-auto w-full max-w-360 flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
