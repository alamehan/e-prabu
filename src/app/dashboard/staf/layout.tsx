import { DashboardLayout } from "~/components/layout/dashboard-layout";

export default function StafLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout role="Staf">{children}</DashboardLayout>;
}