import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { RealtimeProvider } from "@/components/RealtimeProvider";
import { SidebarProvider } from "@/components/SidebarContext";
import { MobileMenuToggle } from "@/components/MobileMenuToggle";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-background text-foreground">
        <RealtimeProvider />
        {/* Sidebar */}
        <Sidebar user={session.user} />

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-14 border-b border-border/50 bg-card/80 backdrop-blur-md flex items-center justify-between px-4 md:px-8 sticky top-0 z-10">
            <div className="flex items-center">
              <MobileMenuToggle />
              <p className="text-xs font-medium tracking-wider uppercase text-muted-foreground">
                {session.user.role === "rootadmin" ? "Root Administration" : "Coordinator Dashboard"}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-2 h-2 rounded-full bg-zk-green-400 animate-pulse shrink-0" />
              <span className="text-xs text-muted-foreground hidden sm:inline">System Online</span>
            </div>
          </header>
          <div className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

