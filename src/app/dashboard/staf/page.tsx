"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Folder, Calendar, Plus } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

export default function StafDashboardPage() {
  const router = useRouter();
  const { data: projects = [], isLoading } = api.project.getAll.useQuery();

  // Calculate stats by status
  const stats = useMemo(() => {
    return {
      draft: projects.filter(p => p.status === "DRAFT").length,
      menunggu: projects.filter(p => p.status === "MENUNGGU_APPROVAL").length,
      aktif: projects.filter(p => p.status === "PROYEK_AKTIF").length,
      selesai: projects.filter(p => p.status === "PROYEK_SELESAI").length,
    };
  }, [projects]);

  // Get recent 5 projects
  const recentProjects = useMemo(() => {
    return projects.slice(0, 5);
  }, [projects]);

  const getStatusBadge = (status: string) => {
    const config = {
      DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
      MENUNGGU_APPROVAL: { label: "Menunggu Approval", className: "bg-amber-100 text-amber-700" },
      PROYEK_AKTIF: { label: "Aktif", className: "bg-green-100 text-green-700" },
      PROYEK_SELESAI: { label: "Selesai", className: "bg-blue-100 text-blue-700" },
    };
    return config[status as keyof typeof config] || config.DRAFT;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-slate-600">Kelola proyek dan RAB Anda</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <div className="rounded-lg border bg-white p-6 hover:shadow-md transition-shadow">
          <h3 className="text-sm font-medium text-slate-600">Draft</h3>
          <p className="mt-2 text-3xl font-bold text-slate-600">
            {isLoading ? "-" : stats.draft}
          </p>
          <p className="text-xs text-slate-500 mt-1">Belum disubmit</p>
        </div>
        <div className="rounded-lg border bg-white p-6 hover:shadow-md transition-shadow">
          <h3 className="text-sm font-medium text-slate-600">Menunggu</h3>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {isLoading ? "-" : stats.menunggu}
          </p>
          <p className="text-xs text-slate-500 mt-1">Perlu approval atasan</p>
        </div>
        <div className="rounded-lg border bg-white p-6 hover:shadow-md transition-shadow">
          <h3 className="text-sm font-medium text-slate-600">Aktif</h3>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {isLoading ? "-" : stats.aktif}
          </p>
          <p className="text-xs text-slate-500 mt-1">Sedang berjalan</p>
        </div>
        <div className="rounded-lg border bg-white p-6 hover:shadow-md transition-shadow">
          <h3 className="text-sm font-medium text-slate-600">Selesai</h3>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {isLoading ? "-" : stats.selesai}
          </p>
          <p className="text-xs text-slate-500 mt-1">Proyek selesai</p>
        </div>
      </div>

      {/* Recent Projects */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Proyek Terbaru</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/staf/projects")}
          >
            Lihat Semua
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-lg border bg-white p-6 animate-pulse">
                <div className="h-32 bg-slate-200 rounded mb-4" />
                <div className="h-6 bg-slate-200 rounded mb-2" />
                <div className="h-4 bg-slate-200 rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : recentProjects.length === 0 ? (
          <div className="rounded-lg border bg-white p-12 text-center">
            <Folder className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Belum ada proyek</h3>
            <p className="text-slate-600 mb-4">
              Mulai buat proyek pertama Anda
            </p>
            <Button onClick={() => router.push("/dashboard/staf/projects")}>
              <Plus className="mr-2 h-4 w-4" />
              Kelola Proyek
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentProjects.map((project) => {
              const statusBadge = getStatusBadge(project.status);
              return (
                <div
                  key={project.id}
                  onClick={() => router.push(`/dashboard/staf/projects/${project.id}`)}
                  className="rounded-lg border bg-white overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                >
                  {/* Cover Photo */}
                  <div className="h-32 bg-gradient-to-br from-blue-500 to-blue-600 relative overflow-hidden">
                    {project.cover_photo_url ? (
                      <img
                        src={project.cover_photo_url}
                        alt={project.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Folder className="h-12 w-12 text-white opacity-50" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-3">
                    {/* Title and Badge */}
                    <div>
                      <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-blue-600 transition-colors">
                        {project.name}
                      </h3>
                      <Badge className={`mt-2 ${statusBadge.className}`}>
                        {statusBadge.label}
                      </Badge>
                    </div>

                    {/* Location */}
                    {project.location && (
                      <p className="text-sm text-slate-600 line-clamp-1">
                        📍 {project.location}
                      </p>
                    )}

                    {/* Total RAB */}
                    <div className="pt-2 border-t">
                      <p className="text-xs text-slate-500">Total RAB</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatCurrency(project.total_rab_value)}
                      </p>
                    </div>

                    {/* Last Updated */}
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {format(new Date(project.updated_at), "dd MMM yyyy", { locale: localeId })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}