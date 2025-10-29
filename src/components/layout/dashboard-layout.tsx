import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "~/server/auth";
import { Sidebar } from "./sidebar";
import { UserMenu } from "./user-menu";
import { DashboardContentWrapper } from "./dashboard-content";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: "Atasan" | "Staf";
}

export async function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.role.name !== role) {
    redirect(role === "Atasan" ? "/dashboard/staf" : "/dashboard/atasan");
  }

  return (
    <DashboardContentWrapper>
      <div className="flex h-screen overflow-hidden">
        <Sidebar role={role} />
        <div className="flex flex-1 flex-col overflow-hidden">
          <header className="border-b bg-white px-6 py-3">
            <div className="flex items-center justify-end">
              <UserMenu />
            </div>
          </header>
          <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
            {children}
          </main>
        </div>
      </div>
    </DashboardContentWrapper>
  );
}