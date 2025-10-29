import { DashboardLayout } from "~/components/layout/dashboard-layout";

export default function AtasanLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout role="Atasan">{children}</DashboardLayout>;
}