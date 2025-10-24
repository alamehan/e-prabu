import { getServerSession } from "next-auth";
import { authOptions } from "~/server/auth";
import { redirect } from "next/navigation";

export default async function AtasanDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Dashboard Atasan</h1>
      <p className="mt-2 text-slate-600">Welcome, {session.user.name}</p>
      <p className="text-sm text-slate-500">Role: {session.user.role.name}</p>
    </div>
  );
}